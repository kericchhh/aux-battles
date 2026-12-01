package server

import (
	"errors"
	"net/http"

	"github.com/jackc/pgx/v5/pgtype"
	"github.com/kericchhh/aux-battles/internal/battle"
	"github.com/kericchhh/aux-battles/internal/dbgen"
)

func (s *server) battleActor(w http.ResponseWriter, r *http.Request) (pgtype.UUID, bool) {
	user, ok := r.Context().Value(authenticatedUserKey{}).(dbgen.GetValidSessionRow)
	if !ok || !user.ID.Valid {
		s.loggerFor(r.Context()).Error("battle handler has no authenticated identity")
		writeJSONError(w, http.StatusInternalServerError, "could not authenticate request")
		return pgtype.UUID{}, false
	}
	return user.ID, true
}

func (s *server) createBattle(w http.ResponseWriter, r *http.Request) {
	userID, ok := s.battleActor(w, r)
	if !ok {
		return
	}
	input := struct {
		Rounds       int32  `json:"rounds"`
		GuessSeconds *int32 `json:"guessSeconds"`
	}{Rounds: 5}
	if !readJSON(w, r, &input) {
		return
	}
	var guessSeconds int32
	if input.GuessSeconds != nil {
		guessSeconds = *input.GuessSeconds
		if guessSeconds == 0 {
			writeJSONError(w, http.StatusBadRequest, "guessSeconds must be 15, 30 or null")
			return
		}
	}
	id, err := s.battles.Create(r.Context(), userID, input.Rounds, guessSeconds)
	if err != nil {
		s.writeBattleError(w, r, err)
		return
	}
	s.writeJSON(w, r, http.StatusCreated, struct {
		ID string `json:"id"`
	}{ID: id.String()})
}

func (s *server) joinBattle(w http.ResponseWriter, r *http.Request) {
	userID, ok := s.battleActor(w, r)
	if !ok {
		return
	}
	var input struct {
		InviteCode string `json:"inviteCode"`
	}
	if !readJSON(w, r, &input) {
		return
	}
	id, err := s.battles.Join(r.Context(), userID, input.InviteCode)
	if err != nil {
		s.writeBattleError(w, r, err)
		return
	}
	s.writeJSON(w, r, http.StatusOK, struct {
		ID string `json:"id"`
	}{ID: id.String()})
}

func (s *server) listBattles(w http.ResponseWriter, r *http.Request) {
	userID, ok := s.battleActor(w, r)
	if !ok {
		return
	}
	battles, err := s.battles.List(r.Context(), userID)
	if err != nil {
		s.writeBattleError(w, r, err)
		return
	}
	s.writeJSON(w, r, http.StatusOK, battles)
}

func (s *server) getBattle(w http.ResponseWriter, r *http.Request) {
	userID, ok := s.battleActor(w, r)
	if !ok {
		return
	}
	id, ok := pathUUID(w, r, "battleId", "battle")
	if !ok {
		return
	}
	view, err := s.battles.Get(r.Context(), userID, id)
	if err != nil {
		s.writeBattleError(w, r, err)
		return
	}
	s.writeJSON(w, r, http.StatusOK, view)
}

func (s *server) forfeitBattle(w http.ResponseWriter, r *http.Request) {
	userID, ok := s.battleActor(w, r)
	if !ok {
		return
	}
	id, ok := pathUUID(w, r, "battleId", "battle")
	if !ok {
		return
	}
	view, err := s.battles.Forfeit(r.Context(), userID, id)
	if err != nil {
		s.writeBattleError(w, r, err)
		return
	}
	s.writeJSON(w, r, http.StatusOK, view)
}

func (s *server) getStats(w http.ResponseWriter, r *http.Request) {
	userID, ok := s.battleActor(w, r)
	if !ok {
		return
	}
	stats, err := s.battles.Stats(r.Context(), userID)
	if err != nil {
		s.writeBattleError(w, r, err)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	s.writeJSON(w, r, http.StatusOK, stats)
}

var battleErrorStatuses = map[battle.ErrorKind]int{
	battle.InvalidInput: http.StatusBadRequest,
	battle.NotFound:     http.StatusNotFound,
	battle.Conflict:     http.StatusConflict,
	battle.Unavailable:  http.StatusServiceUnavailable,
}

func (s *server) writeBattleError(w http.ResponseWriter, r *http.Request, err error) {
	var failure *battle.Error
	if errors.As(err, &failure) {
		if status, ok := battleErrorStatuses[failure.Kind]; ok {
			if errors.Unwrap(failure) != nil {
				s.loggerFor(r.Context()).Error("battle operation failed", "error", err)
			}
			writeJSONError(w, status, failure.Message)
			return
		}
	}
	s.loggerFor(r.Context()).Error("battle operation failed", "error", err)
	writeJSONError(w, http.StatusInternalServerError, "could not complete battle operation")
}
