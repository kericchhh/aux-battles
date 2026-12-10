package server

import (
	"context"
	"errors"
	"net/http"
	"strings"

	"github.com/jackc/pgx/v5/pgtype"
	"github.com/kericchhh/aux-battles/internal/battle"
	"github.com/kericchhh/aux-battles/internal/dbgen"
)

func (s *server) battleActor(w http.ResponseWriter, r *http.Request) (pgtype.UUID, bool) {
	user, ok := r.Context().Value(authenticatedUserKey{}).(dbgen.GetValidSessionRow)
	if !ok || !user.ID.Valid {
		s.writeServerError(w, r, "could not authenticate request", "battle handler has no authenticated identity")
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
	s.writeJSON(w, r, http.StatusCreated, battleRef{ID: id.String()})
}

type battleRef struct {
	ID string `json:"id"`
}

type battleRequest[In any] struct {
	ctx    context.Context
	userID pgtype.UUID
	id     pgtype.UUID
	in     In
}

type noBody = struct{}

func battleRoute[In, Out any](s *server, param string, call func(battleRequest[In]) (Out, error)) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		req, ok := readBattleRequest[In](s, w, r, param)
		if !ok {
			return
		}
		out, err := call(req)
		if err != nil {
			s.writeBattleError(w, r, err)
			return
		}
		s.writeJSON(w, r, http.StatusOK, out)
	}
}

func readBattleRequest[In any](s *server, w http.ResponseWriter, r *http.Request, param string) (battleRequest[In], bool) {
	req := battleRequest[In]{ctx: r.Context()}
	var ok bool
	if req.userID, ok = s.battleActor(w, r); !ok {
		return req, false
	}
	if param != "" {
		if req.id, ok = pathUUID(w, r, param, strings.TrimSuffix(param, "Id")); !ok {
			return req, false
		}
	}
	if _, empty := any(req.in).(noBody); !empty && !readJSON(w, r, &req.in) {
		return req, false
	}
	return req, true
}

type joinInput struct {
	InviteCode string `json:"inviteCode"`
}

type lineupInput struct {
	SongIDs []string `json:"songIds"`
}

type guessInput struct {
	Guess           string `json:"guess"`
	ExpectedAttempt int32  `json:"expectedAttempt"`
}

func (s *server) joinBattle() http.HandlerFunc {
	return battleRoute(s, "", func(q battleRequest[joinInput]) (battleRef, error) {
		id, err := s.battles.Join(q.ctx, q.userID, q.in.InviteCode)
		return battleRef{ID: id.String()}, err
	})
}

func (s *server) listBattles() http.HandlerFunc {
	return battleRoute(s, "", func(q battleRequest[noBody]) ([]battle.Summary, error) {
		return s.battles.List(q.ctx, q.userID)
	})
}

func (s *server) getBattle() http.HandlerFunc {
	return battleRoute(s, "battleId", func(q battleRequest[noBody]) (battle.View, error) {
		return s.battles.Get(q.ctx, q.userID, q.id)
	})
}

func (s *server) forfeitBattle() http.HandlerFunc {
	return battleRoute(s, "battleId", func(q battleRequest[noBody]) (battle.View, error) {
		return s.battles.Forfeit(q.ctx, q.userID, q.id)
	})
}

func (s *server) getStats() http.HandlerFunc {
	return battleRoute(s, "", func(q battleRequest[noBody]) (battle.Stats, error) {
		return s.battles.Stats(q.ctx, q.userID)
	})
}

func (s *server) submitLineup() http.HandlerFunc {
	return battleRoute(s, "battleId", func(q battleRequest[lineupInput]) (battle.LineupResult, error) {
		ids := make([]pgtype.UUID, len(q.in.SongIDs))
		for i, raw := range q.in.SongIDs {
			if err := ids[i].Scan(raw); err != nil || !ids[i].Valid {
				return battle.LineupResult{}, &battle.Error{Kind: battle.InvalidInput, Message: "invalid song ID"}
			}
		}
		return s.battles.SubmitLineup(q.ctx, q.userID, q.id, ids)
	})
}

func (s *server) submitGuess() http.HandlerFunc {
	return battleRoute(s, "roundId", func(q battleRequest[guessInput]) (battle.GuessResult, error) {
		return s.battles.SubmitGuess(q.ctx, q.userID, q.id, q.in.Guess, q.in.ExpectedAttempt)
	})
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
	s.writeServerError(w, r, "could not complete battle operation", "battle operation failed", "error", err)
}
