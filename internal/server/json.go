package server

import (
	"encoding/json/v2"
	"errors"
	"mime"
	"net/http"

	"github.com/jackc/pgx/v5/pgtype"
)

func readJSON(w http.ResponseWriter, r *http.Request, dst any) bool {
	mediaType, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if err != nil || mediaType != "application/json" {
		writeJSONError(w, http.StatusUnsupportedMediaType, "expected application/json")
		return false
	}

	body := http.MaxBytesReader(w, r.Body, 64<<10)
	if err := json.UnmarshalRead(body, dst, json.RejectUnknownMembers(true)); err != nil {
		var sizeErr *http.MaxBytesError
		if errors.As(err, &sizeErr) {
			writeJSONError(w, http.StatusRequestEntityTooLarge, "request body too large")
		} else {
			writeJSONError(w, http.StatusBadRequest, "invalid request body")
		}
		return false
	}
	return true
}

func writeJSONError(w http.ResponseWriter, status int, message string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.MarshalWrite(w, struct {
		Message string `json:"message"`
	}{Message: message})
}

func (s *server) writeServerError(w http.ResponseWriter, r *http.Request, message, logMessage string, args ...any) {
	s.loggerFor(r.Context()).Error(logMessage, args...)
	writeJSONError(w, http.StatusInternalServerError, message)
}

func (s *server) writeJSON(w http.ResponseWriter, r *http.Request, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.MarshalWrite(w, v); err != nil {
		s.loggerFor(r.Context()).Error("write response", "error", err)
	}
}

func pathUUID(w http.ResponseWriter, r *http.Request, name, label string) (pgtype.UUID, bool) {
	var id pgtype.UUID
	if err := id.Scan(r.PathValue(name)); err != nil || !id.Valid {
		writeJSONError(w, http.StatusBadRequest, "invalid "+label+" ID")
		return id, false
	}
	return id, true
}
