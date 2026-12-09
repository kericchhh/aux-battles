package server

import (
	"context"
	"errors"
	"fmt"
	"io/fs"
	"net/http"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/kericchhh/aux-battles/internal/dbgen"
	"github.com/kericchhh/aux-battles/internal/media"
)

var (
	errSongNotFound   = errors.New("song not found")
	errSongProcessing = errors.New("song is still processing, try again after it finishes")
	errSongInBattle   = errors.New("song is in an active battle, try again after it ends")
	errSongNotFailed  = errors.New("only failed songs can be retried")
	errUploadExpired  = errors.New("the original upload has expired, upload the song again")
)

var songStatuses = map[songStatus]bool{songProcessing: true, songReady: true, songFailed: true}

type adminSong struct {
	ID              string      `json:"id"`
	Title           string      `json:"title"`
	Artist          string      `json:"artist"`
	Genre           string      `json:"genre"`
	Status          songStatus  `json:"status"`
	ProcessingError pgtype.Text `json:"processingError"`
	Attempts        int32       `json:"attempts"`
	CreatedAt       time.Time   `json:"createdAt"`
}

type adminSongPage struct {
	Songs      []adminSong `json:"songs"`
	NextCursor *string     `json:"nextCursor"`
}

type songEdit struct {
	Title  string `json:"title"`
	Artist string `json:"artist"`
	Genre  string `json:"genre"`
}

func (s *server) listAdminSongs(w http.ResponseWriter, r *http.Request) {
	catalog, err := songListParams(r.URL.Query())
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, err.Error())
		return
	}
	params := dbgen.ListAdminSongsParams{Pattern: catalog.Pattern, BeforeCreatedAt: catalog.BeforeCreatedAt,
		BeforeID: catalog.BeforeID, MaxSongs: catalog.MaxSongs + 1}
	if status := r.URL.Query().Get("status"); status != "" {
		if !songStatuses[songStatus(status)] {
			writeJSONError(w, http.StatusBadRequest, "status must be PROCESSING, READY or FAILED")
			return
		}
		params.Status = pgtype.Text{String: status, Valid: true}
	}
	rows, err := s.queries.ListAdminSongs(r.Context(), params)
	if err != nil {
		s.loggerFor(r.Context()).Error("list admin songs failed", "error", err)
		writeJSONError(w, http.StatusInternalServerError, "database error")
		return
	}
	rows, next := songPageRows(rows, catalog.MaxSongs, func(row dbgen.ListAdminSongsRow) (time.Time, pgtype.UUID) { return row.CreatedAt.Time, row.ID })
	page := adminSongPage{Songs: make([]adminSong, 0, len(rows)), NextCursor: next}
	for _, row := range rows {
		page.Songs = append(page.Songs, newAdminSong(dbgen.GetAdminSongRow(row)))
	}
	s.writeJSON(w, r, http.StatusOK, page)
}

func (s *server) editSong(w http.ResponseWriter, r *http.Request) {
	id, ok := pathUUID(w, r, "id", "song")
	if !ok {
		return
	}
	var edit songEdit
	if !readJSON(w, r, &edit) {
		return
	}
	params := dbgen.UpdateSongParams{ID: id, Title: strings.TrimSpace(edit.Title),
		Artist: strings.TrimSpace(edit.Artist), Genre: strings.TrimSpace(edit.Genre)}
	if !validSongDetails(params.Title, params.Artist, params.Genre) {
		writeJSONError(w, http.StatusBadRequest, fmt.Sprintf("title and artist need 1 to %d characters, genre 1 to %d", maxSongTextRunes, maxSongGenreRunes))
		return
	}
	updated, err := s.queries.UpdateSong(r.Context(), params)
	if err == nil && updated == 0 {
		err = errSongNotFound
	}
	if s.writeSongError(w, r, id, err) {
		return
	}
	s.writeAdminSong(w, r, id, "song edited")
}

func (s *server) retrySong(w http.ResponseWriter, r *http.Request) {
	id, ok := pathUUID(w, r, "id", "song")
	if !ok || s.writeSongError(w, r, id, s.requeueSong(r.Context(), id)) {
		return
	}
	s.writeAdminSong(w, r, id, "song retried")
}

func (s *server) deleteSong(w http.ResponseWriter, r *http.Request) {
	id, ok := pathUUID(w, r, "id", "song")
	if !ok || s.writeSongError(w, r, id, s.removeSong(r.Context(), id)) {
		return
	}
	s.logAdminAction(r, "song deleted", id)
	w.WriteHeader(http.StatusNoContent)
}

func (s *server) requeueSong(ctx context.Context, id pgtype.UUID) error {
	return pgx.BeginFunc(ctx, s.pool, func(tx pgx.Tx) error {
		q := s.queries.WithTx(tx)
		song, err := q.LockSongForRetry(ctx, dbgen.LockSongForRetryParams{ID: id, RetentionSeconds: media.FailedInputRetention.Seconds()})
		if errors.Is(err, pgx.ErrNoRows) {
			return errSongNotFound
		}
		if err != nil {
			return err
		}
		if song.Status != "FAILED" {
			return errSongNotFailed
		}
		if !song.Retryable {
			return errUploadExpired
		}
		_, err = s.media.InputPath(song.InputPath.String)
		if errors.Is(err, fs.ErrNotExist) {
			return errUploadExpired
		}
		if err != nil {
			return err
		}
		if err := q.RequeueSongJob(ctx, id); err != nil {
			return err
		}
		return q.MarkSongProcessing(ctx, id)
	})
}

func (s *server) removeSong(ctx context.Context, id pgtype.UUID) error {
	return pgx.BeginFunc(ctx, s.pool, func(tx pgx.Tx) error {
		q := s.queries.WithTx(tx)
		status, err := q.LockSongStatus(ctx, id)
		if errors.Is(err, pgx.ErrNoRows) {
			return errSongNotFound
		}
		if err != nil {
			return err
		}
		if status == "PROCESSING" {
			return errSongProcessing
		}
		active, err := q.SongInActiveBattle(ctx, id)
		if err != nil {
			return err
		}
		if active {
			return errSongInBattle
		}
		if err := q.KeepDeletedHostSong(ctx, id); err != nil {
			return err
		}
		if err := q.KeepDeletedGuestSong(ctx, id); err != nil {
			return err
		}
		return q.DeleteSong(ctx, id)
	})
}

func (s *server) writeSongError(w http.ResponseWriter, r *http.Request, id pgtype.UUID, err error) bool {
	switch {
	case err == nil:
		return false
	case errors.Is(err, errSongNotFound):
		writeJSONError(w, http.StatusNotFound, err.Error())
	case errors.Is(err, errSongProcessing), errors.Is(err, errSongInBattle),
		errors.Is(err, errSongNotFailed), errors.Is(err, errUploadExpired):
		writeJSONError(w, http.StatusConflict, err.Error())
	default:
		s.loggerFor(r.Context()).Error("admin song action failed", "song_id", id.String(), "error", err)
		writeJSONError(w, http.StatusInternalServerError, "database error")
	}
	return true
}

func (s *server) writeAdminSong(w http.ResponseWriter, r *http.Request, id pgtype.UUID, action string) {
	song, err := s.queries.GetAdminSong(r.Context(), id)
	if err != nil {
		s.loggerFor(r.Context()).Error("read song failed", "song_id", id.String(), "error", err)
		writeJSONError(w, http.StatusInternalServerError, "database error")
		return
	}
	s.logAdminAction(r, action, id)
	s.writeJSON(w, r, http.StatusOK, newAdminSong(song))
}

func (s *server) logAdminAction(r *http.Request, action string, id pgtype.UUID) {
	user, _ := r.Context().Value(authenticatedUserKey{}).(dbgen.GetValidSessionRow)
	s.loggerFor(r.Context()).Info(action, "admin_id", user.ID.String(), "song_id", id.String())
}

func newAdminSong(row dbgen.GetAdminSongRow) adminSong {
	return adminSong{ID: row.ID.String(), Title: row.Title, Artist: row.Artist, Genre: row.Genre, Status: songStatus(row.Status),
		ProcessingError: row.ProcessingError, Attempts: row.Attempts, CreatedAt: row.CreatedAt.Time}
}
