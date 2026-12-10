package server

import (
	"context"
	"errors"
	"io"
	"net/http"
	"time"
)

const (
	streamKeepAlive    = 25 * time.Second
	streamWriteTimeout = 10 * time.Second
	maxStreamDuration  = 30 * time.Minute
)

func (s *server) battleEvents(w http.ResponseWriter, r *http.Request) {
	userID, ok := s.battleActor(w, r)
	if !ok {
		return
	}
	id, ok := pathUUID(w, r, "battleId", "battle")
	if !ok {
		return
	}
	if s.events == nil {
		writeJSONError(w, http.StatusServiceUnavailable, "live updates are unavailable")
		return
	}
	if _, err := s.battles.Get(r.Context(), userID, id); err != nil {
		s.writeBattleError(w, r, err)
		return
	}
	changes, unsubscribe := s.events.Subscribe(id.String())
	defer unsubscribe()
	send, ok := s.openEventStream(w, r)
	if ok && send("retry: 3000\nevent: changed\ndata: {}\n\n") {
		streamChanges(r.Context(), changes, send)
	}
}

func (s *server) openEventStream(w http.ResponseWriter, r *http.Request) (func(string) bool, bool) {
	controller := http.NewResponseController(w)
	if err := controller.SetReadDeadline(time.Time{}); err != nil && !errors.Is(err, http.ErrNotSupported) {
		s.writeServerError(w, r, "could not open live updates", "clear battle stream read deadline", "error", err)
		return nil, false
	}
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)
	send := func(message string) bool {
		if err := controller.SetWriteDeadline(time.Now().Add(streamWriteTimeout)); err != nil && !errors.Is(err, http.ErrNotSupported) {
			return false
		}
		if _, err := io.WriteString(w, message); err != nil {
			return false
		}
		return controller.Flush() == nil
	}
	return send, true
}

func streamChanges(ctx context.Context, changes <-chan struct{}, send func(string) bool) {
	keepAlive := time.NewTicker(streamKeepAlive)
	defer keepAlive.Stop()
	expire := time.NewTimer(maxStreamDuration)
	defer expire.Stop()
	for {
		message := ": keep-alive\n\n"
		select {
		case <-ctx.Done():
			return
		case <-expire.C:
			return
		case _, open := <-changes:
			if !open {
				return
			}
			message = "event: changed\ndata: {}\n\n"
		case <-keepAlive.C:
		}
		if !send(message) {
			return
		}
	}
}
