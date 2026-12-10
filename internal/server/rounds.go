package server

import (
	"net/http"
)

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
