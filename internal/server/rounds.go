package server

import (
	"net/http"
)

func (s *server) submitGuess(w http.ResponseWriter, r *http.Request) {
	userID, ok := s.battleActor(w, r)
	if !ok {
		return
	}
	roundID, ok := pathUUID(w, r, "roundId", "round")
	if !ok {
		return
	}
	var input struct {
		Guess           string `json:"guess"`
		ExpectedAttempt int32  `json:"expectedAttempt"`
	}
	if !readJSON(w, r, &input) {
		return
	}
	result, err := s.battles.SubmitGuess(r.Context(), userID, roundID, input.Guess, input.ExpectedAttempt)
	if err != nil {
		s.writeBattleError(w, r, err)
		return
	}
	s.writeJSON(w, r, http.StatusOK, result)
}

func (s *server) getRoundAudio(w http.ResponseWriter, r *http.Request) {
	userID, ok := s.battleActor(w, r)
	if !ok {
		return
	}
	roundID, ok := pathUUID(w, r, "roundId", "round")
	if !ok {
		return
	}
	file, info, err := s.battles.OpenRoundAudio(r.Context(), userID, roundID)
	if err != nil {
		s.writeBattleError(w, r, err)
		return
	}
	defer func() { _ = file.Close() }()
	s.serveAudio(w, r, "round.mp3", "private, no-store", file, info)
}
