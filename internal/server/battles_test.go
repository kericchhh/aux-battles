package server

import (
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"testing"
	"time"

	"github.com/kericchhh/aux-battles/internal/dbgen"
)

func TestBattleHandlerUsesMiddlewareIdentity(t *testing.T) {
	db := newAuthTestDB()
	id := addTestUser(db, "USER")
	cookie := addTestSession(db, time.Now().Add(time.Hour))
	s := &server{queries: dbgen.New(db), logger: slog.New(slog.NewTextHandler(io.Discard, nil))}
	handler := s.requireAuth(func(w http.ResponseWriter, r *http.Request) {
		db.getSessionErr = errors.New("a second session lookup must not occur")
		got, ok := s.battleActor(w, r)
		if !ok || got != id {
			t.Errorf("middleware identity=%v, %t", got, ok)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	})
	response := authTestRequest(handler, http.MethodGet, "/battles", "", cookie)
	if response.Code != http.StatusNoContent {
		t.Fatalf("identity response=%d %s", response.Code, response.Body.String())
	}
}

func TestListBattlesResponseShape(t *testing.T) {
	a := newAdminTest(t)
	if body := a.do(http.MethodGet, "/battles", "", a.host, http.StatusOK); body != "[]" {
		t.Fatalf("empty list = %q", body)
	}
	var created struct{ ID string }
	decode(t, a.do(http.MethodPost, "/battles", `{"rounds":3}`, a.host, http.StatusCreated), &created)
	response := authTestRequest(a.handler, http.MethodGet, "/battles", "", a.host)
	if response.Code != http.StatusOK || response.Header().Get("Content-Type") != "application/json" {
		t.Fatalf("list = %d %q", response.Code, response.Header().Get("Content-Type"))
	}
	var list []map[string]json.RawMessage
	decode(t, response.Body.String(), &list)
	if len(list) != 1 {
		t.Fatalf("list = %s", response.Body.String())
	}
	want := map[string]string{
		"id": `"` + created.ID + `"`, "status": `"PENDING"`, "rounds": "3", "currentRound": "1",
		"opponent": "null", "myScore": "0", "opponentScore": "0", "outcome": "null", "endReason": "null",
	}
	for key, value := range want {
		if string(list[0][key]) != value {
			t.Errorf("%s = %s, want %s", key, list[0][key], value)
		}
	}
	var code string
	if err := json.Unmarshal(list[0]["inviteCode"], &code); err != nil || len(code) != 6 {
		t.Errorf("inviteCode = %s", list[0]["inviteCode"])
	}
	if _, ok := list[0]["lastActivityAt"]; !ok || len(list[0]) != len(want)+2 {
		t.Errorf("fields = %s", response.Body.String())
	}
}

func TestBattleRequestsRejectedBeforeDatabaseAccess(t *testing.T) {
	db := newAuthTestDB()
	addTestUser(db, "USER")
	cookie := addTestSession(db, time.Now().Add(time.Hour))
	handler := authTestHandler(db, false)
	for _, tc := range []struct {
		method, path, body string
		want               int
	}{
		{http.MethodPost, "/battles", `{"rounds":3,"guessSeconds":0}`, http.StatusBadRequest},
		{http.MethodPost, "/battles", `{"rounds":3,"guessSeconds":20}`, http.StatusBadRequest},
		{http.MethodGet, "/battles/not-a-uuid/events", "", http.StatusBadRequest},
		{http.MethodGet, "/battles/00000000-0000-4000-8000-000000000001/events", "", http.StatusServiceUnavailable},
	} {
		if response := authTestRequest(handler, tc.method, tc.path, tc.body, cookie); response.Code != tc.want {
			t.Errorf("%s %s %s = %d %s, want %d", tc.method, tc.path, tc.body, response.Code, response.Body.String(), tc.want)
		}
	}
}
