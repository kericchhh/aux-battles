package server

import (
	"encoding/base64"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/kericchhh/aux-battles/internal/dbgen"
)

type songResponse struct {
	ID     string `json:"id"`
	Title  string `json:"title"`
	Artist string `json:"artist"`
}

const (
	defaultSongPage = 50
	maxSongPage     = 100
	maxSongQuery    = 100
)

var likeEscaper = strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`)

type songPage struct {
	Songs      []songResponse `json:"songs"`
	NextCursor *string        `json:"nextCursor"`
}

func (s *server) listSongs(w http.ResponseWriter, r *http.Request) {
	params, err := songListParams(r.URL.Query())
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, err.Error())
		return
	}
	limit := params.MaxSongs
	params.MaxSongs++
	rows, err := s.queries.ListSongs(r.Context(), params)
	if err != nil {
		s.writeServerError(w, r, "database error", "list songs failed", "error", err)
		return
	}

	rows, next := songPageRows(rows, limit, func(row dbgen.ListSongsRow) (time.Time, pgtype.UUID) { return row.CreatedAt.Time, row.ID })
	page := songPage{Songs: make([]songResponse, 0, len(rows)), NextCursor: next}
	for _, row := range rows {
		page.Songs = append(page.Songs, songResponse{ID: row.ID.String(), Title: row.Title, Artist: row.Artist})
	}

	s.writeJSON(w, r, http.StatusOK, page)
}

func songListParams(values url.Values) (dbgen.ListSongsParams, error) {
	params := dbgen.ListSongsParams{MaxSongs: defaultSongPage}
	var err error
	if params.Pattern, err = songSearchPattern(values.Get("q")); err != nil {
		return params, err
	}
	if raw := values.Get("limit"); raw != "" {
		if params.MaxSongs, err = songPageLimit(raw); err != nil {
			return params, err
		}
	}
	if raw := values.Get("cursor"); raw != "" {
		createdAt, id, err := decodeSongCursor(raw)
		if err != nil {
			return params, errors.New("invalid cursor")
		}
		params.BeforeCreatedAt = pgtype.Timestamptz{Time: createdAt, Valid: true}
		params.BeforeID = id
	}
	return params, nil
}

func songSearchPattern(raw string) (pgtype.Text, error) {
	q := strings.TrimSpace(raw)
	if q == "" {
		return pgtype.Text{}, nil
	}
	if !utf8.ValidString(q) || strings.ContainsRune(q, 0) {
		return pgtype.Text{}, errors.New("search contains invalid characters")
	}
	if utf8.RuneCountInString(q) > maxSongQuery {
		return pgtype.Text{}, fmt.Errorf("search must be at most %d characters", maxSongQuery)
	}
	return pgtype.Text{String: "%" + likeEscaper.Replace(q) + "%", Valid: true}, nil
}

func songPageLimit(raw string) (int32, error) {
	limit, err := strconv.Atoi(raw)
	if err != nil || limit < 1 || limit > maxSongPage {
		return 0, fmt.Errorf("limit must be between 1 and %d", maxSongPage)
	}
	return int32(limit), nil
}

func songPageRows[R any](rows []R, limit int32, key func(R) (time.Time, pgtype.UUID)) ([]R, *string) {
	if len(rows) <= int(limit) {
		return rows, nil
	}
	rows = rows[:limit]
	cursor := encodeSongCursor(key(rows[limit-1]))
	return rows, &cursor
}

func encodeSongCursor(createdAt time.Time, id pgtype.UUID) string {
	return base64.RawURLEncoding.EncodeToString([]byte(createdAt.UTC().Format(time.RFC3339Nano) + " " + id.String()))
}

func decodeSongCursor(raw string) (time.Time, pgtype.UUID, error) {
	var id pgtype.UUID
	decoded, err := base64.RawURLEncoding.DecodeString(raw)
	if err != nil {
		return time.Time{}, id, err
	}
	stamp, rawID, ok := strings.Cut(string(decoded), " ")
	if !ok {
		return time.Time{}, id, errors.New("malformed cursor")
	}
	createdAt, err := time.Parse(time.RFC3339Nano, stamp)
	if err != nil {
		return time.Time{}, id, err
	}
	if err := id.Scan(rawID); err != nil {
		return time.Time{}, id, err
	}
	return createdAt, id, nil
}

type songStatus string

const (
	songProcessing songStatus = "PROCESSING"
	songReady      songStatus = "READY"
	songFailed     songStatus = "FAILED"
)

type queuedSong struct {
	ID     string     `json:"id"`
	Status songStatus `json:"status"`
}

type songStatusResponse struct {
	ID              string      `json:"id"`
	Title           string      `json:"title"`
	Artist          string      `json:"artist"`
	Status          songStatus  `json:"status"`
	ProcessingError pgtype.Text `json:"processingError"`
}

func (s *server) getSongStatus(w http.ResponseWriter, r *http.Request) {
	id, ok := pathUUID(w, r, "id", "song")
	if !ok {
		return
	}
	song, err := s.queries.GetSongStatus(r.Context(), id)
	if errors.Is(err, pgx.ErrNoRows) {
		writeJSONError(w, http.StatusNotFound, "song not found")
		return
	}
	if err != nil {
		s.writeServerError(w, r, "database error", "get song status failed", "error", err)
		return
	}

	s.writeJSON(w, r, http.StatusOK, songStatusResponse{
		ID: song.ID, Title: song.Title, Artist: song.Artist, Status: songStatus(song.Status), ProcessingError: song.ProcessingError,
	})
}

type validatedSongUpload struct {
	Title, Artist, Genre string
	Path                 string
	DurationSeconds      int32
	ClipStartSeconds     float64
}

const transferDeadline = 5 * time.Minute

func extendDeadlines(w http.ResponseWriter, d time.Duration) error {
	deadline := time.Now().Add(d)
	controller := http.NewResponseController(w)
	if err := controller.SetReadDeadline(deadline); err != nil && !errors.Is(err, http.ErrNotSupported) {
		return err
	}
	if err := controller.SetWriteDeadline(deadline); err != nil && !errors.Is(err, http.ErrNotSupported) {
		return err
	}
	return nil
}

func (s *server) uploadSong(w http.ResponseWriter, r *http.Request) {
	if err := extendDeadlines(w, transferDeadline); err != nil {
		s.writeServerError(w, r, "could not upload song", "extend upload deadlines", "error", err)
		return
	}
	in, errorStatus, err := receiveSongUpload(s.media, w, r)
	if err != nil {
		if errorStatus == http.StatusInternalServerError {
			s.loggerFor(r.Context()).Error("receive song upload failed", "error", err)
			writeJSONError(w, errorStatus, "could not upload song")
			return
		}
		writeJSONError(w, errorStatus, err.Error())
		return
	}
	song, err := s.persistSongUpload(r.Context(), in)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "could not upload song")
		return
	}
	s.loggerFor(r.Context()).Info("song queued", "song_id", song.ID)

	s.writeJSON(w, r, http.StatusAccepted, queuedSong{ID: song.ID, Status: songStatus(song.Status)})
}
