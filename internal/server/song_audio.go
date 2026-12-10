package server

import (
	"errors"
	"net/http"
	"os"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/kericchhh/aux-battles/internal/dbgen"
)

func (s *server) getSongAudio(w http.ResponseWriter, r *http.Request) {
	id, ok := pathUUID(w, r, "id", "song")
	if !ok {
		return
	}

	song, err := s.queries.GetReadySongAudio(r.Context(), id)
	if errors.Is(err, pgx.ErrNoRows) {
		writeJSONError(w, http.StatusNotFound, "song not found")
		return
	}
	if err != nil {
		s.writeServerError(w, r, "audio unavailable", "get song audio", "error", err)
		return
	}

	part := r.PathValue("part")
	path, known := songPartPath(song, part)
	if !known {
		writeJSONError(w, http.StatusNotFound, "audio not found")
		return
	}
	if !path.Valid {
		s.writeServerError(w, r, "audio unavailable", "ready song has no audio path", "song_id", id.String(), "part", part)
		return
	}

	file, info, err := s.media.OpenAudio(path.String)
	if err != nil {
		s.writeServerError(w, r, "audio unavailable", "open song audio", "song_id", id.String(), "part", part, "error", err)
		return
	}
	defer func() { _ = file.Close() }()
	s.serveAudio(w, r, part+".mp3", "private", file, info)
}

func songPartPath(song dbgen.GetReadySongAudioRow, part string) (pgtype.Text, bool) {
	switch part {
	case "full":
		return song.FullSongPath, true
	case "drums":
		return song.DrumsPath, true
	case "bass":
		return song.BassPath, true
	case "melody":
		return song.MelodyPath, true
	case "vocals":
		return song.VocalsPath, true
	}
	return pgtype.Text{}, false
}

func (s *server) serveAudio(w http.ResponseWriter, r *http.Request, name, cacheControl string, file *os.File, info os.FileInfo) {
	if err := extendDeadlines(w, transferDeadline); err != nil {
		s.writeServerError(w, r, "audio unavailable", "extend audio deadlines", "error", err)
		return
	}
	w.Header().Set("Content-Type", "audio/mpeg")
	w.Header().Set("Cache-Control", cacheControl)
	http.ServeContent(w, r, name, info.ModTime(), file)
}
