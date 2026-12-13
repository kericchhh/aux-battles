package server

import (
	"encoding/json"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/kericchhh/aux-battles/internal/battle"
)

func TestBattleLobbyHTTPWithPostgres(t *testing.T) {
	a := newAdminTest(t)
	players := []*http.Cookie{a.host, a.guest}
	for _, body := range []string{`{"rounds":0}`, `{"rounds":8}`, `{"rounds":-1}`, `{"rounds":1.5}`, `{"rounds":null}`, `{"rounds":"7"}`, `{"rounds":7,"hostId":"spoofed"}`} {
		a.do(http.MethodPost, "/battles", body, a.host, http.StatusBadRequest)
	}
	var result struct {
		ID string `json:"id"`
	}
	decode(t, a.do(http.MethodPost, "/battles", `{}`, a.host, http.StatusCreated), &result)
	path := "/battles/" + result.ID
	get := authTestRequest(a.handler, http.MethodGet, path, "", a.host)
	if get.Code != http.StatusOK || get.Header().Get("Cache-Control") != "no-store" {
		t.Fatalf("get=%d %q", get.Code, get.Header().Get("Cache-Control"))
	}
	var view battle.View
	decode(t, get.Body.String(), &view)
	if view.Status != "PENDING" || view.Rounds != 5 {
		t.Fatalf("default lobby=%+v", view)
	}
	for _, field := range []string{`"opponent":null`, `"round":null`, `"completedRounds":[]`} {
		if !strings.Contains(get.Body.String(), field) {
			t.Fatalf("pending view lacks %s: %s", field, get.Body.String())
		}
	}
	a.do(http.MethodGet, path, "", a.admin, http.StatusNotFound)
	for _, tc := range []struct {
		cookie *http.Cookie
		body   string
		status int
	}{
		{a.host, `{"inviteCode":"` + view.InviteCode + `"}`, http.StatusConflict},
		{a.guest, `{"inviteCode":"bad"}`, http.StatusBadRequest},
		{a.guest, `{"inviteCode":"  ` + view.InviteCode + `  "}`, http.StatusOK},
		{a.admin, `{"inviteCode":"` + view.InviteCode + `"}`, http.StatusConflict},
	} {
		a.do(http.MethodPost, "/battles/join", tc.body, tc.cookie, tc.status)
	}
	for _, cookie := range players {
		body := a.do(http.MethodGet, path, "", cookie, http.StatusOK)
		decode(t, body, &view)
		if view.Status != "SELECTING" || !view.OpponentJoined {
			t.Fatalf("joined view=%+v", view)
		}
		var fields map[string]json.RawMessage
		decode(t, body, &fields)
		for _, field := range []string{"hostSongId", "guestSongId", "hostId", "guestId"} {
			if _, ok := fields[field]; ok {
				t.Fatalf("view exposes %s", field)
			}
		}
	}
	a.do(http.MethodGet, "/battles/not-a-uuid", "", a.host, http.StatusBadRequest)
	a.do(http.MethodGet, "/battles/00000000-0000-4000-8000-000000000000", "", a.host, http.StatusNotFound)
	lineupPath := path + "/lineup"
	for _, body := range []string{`{}`, `{"songIds":null}`, `{"songIds":[]}`, `{"songIds":["not-a-uuid"]}`, `{"songIds":["00000000-0000-4000-8000-000000000000"]}`, `{"songIds":[],"userId":"spoofed"}`} {
		a.do(http.MethodPut, lineupPath, body, a.host, http.StatusBadRequest)
	}
	ids := make([]string, view.Rounds)
	for i := range ids {
		ids[i] = a.readySong("Lineup song")
	}
	data := `{"songIds":["` + strings.Join(ids, `","`) + `"]}`
	a.do(http.MethodPut, lineupPath, data, a.admin, http.StatusNotFound)
	a.do(http.MethodPut, "/battles/not-a-uuid/lineup", data, a.host, http.StatusBadRequest)
	audioPath := filepath.Join(a.root, "songs", ids[0], "attempt-1", "full.mp3")
	if err := os.Remove(audioPath); err != nil {
		t.Fatal(err)
	}
	missingAudio := a.do(http.MethodPut, lineupPath, data, a.host, http.StatusConflict)
	if strings.Contains(missingAudio, a.root) || strings.Contains(missingAudio, ids[0]) {
		t.Fatalf("missing audio response=%s", missingAudio)
	}
	if err := os.WriteFile(audioPath, []byte("audio fixture"), 0600); err != nil {
		t.Fatal(err)
	}
	for i, cookie := range players {
		response := authTestRequest(a.handler, http.MethodPut, lineupPath, data, cookie)
		if response.Code != http.StatusOK || response.Header().Get("Cache-Control") != "no-store" {
			t.Fatalf("lineup=%d %q %s", response.Code, response.Header().Get("Cache-Control"), response.Body.String())
		}
		var result battle.LineupResult
		decode(t, response.Body.String(), &result)
		want := battle.LineupWaiting
		if i == 1 {
			want = battle.LineupStarted
		}
		if result.Status != want || result.BattleID != view.ID {
			t.Fatalf("lineup result=%+v", result)
		}
		a.do(http.MethodPut, lineupPath, data, cookie, http.StatusConflict)
	}
	started := a.do(http.MethodGet, path, "", a.host, http.StatusOK)
	decode(t, started, &view)
	if view.Status != "ONGOING" || view.Round == nil || view.Round.Status != "GUESSING" || !view.MyLineupLocked || !view.OpponentLineupLocked {
		t.Fatalf("started battle=%+v", view)
	}
	for _, id := range ids {
		if strings.Contains(started, id) {
			t.Fatal("battle view exposes a selected song ID")
		}
	}

	forfeitPath := path + "/forfeit"
	a.do(http.MethodPost, "/battles/not-a-uuid/forfeit", "", a.guest, http.StatusBadRequest)
	a.do(http.MethodPost, forfeitPath, "", a.admin, http.StatusNotFound)
	a.do(http.MethodPost, forfeitPath, "", nil, http.StatusUnauthorized)
	decode(t, a.do(http.MethodPost, forfeitPath, "", a.guest, http.StatusOK), &view)
	if view.Status != "FINISHED" || view.Outcome == nil || *view.Outcome != "LOSS" || view.EndReason == nil || *view.EndReason != "FORFEIT" {
		t.Fatalf("forfeiting player view=%+v", view)
	}
	a.do(http.MethodPost, forfeitPath, "", a.host, http.StatusConflict)

	decode(t, a.do(http.MethodPost, "/battles", `{}`, a.host, http.StatusCreated), &result)
	var fields map[string]json.RawMessage
	decode(t, a.do(http.MethodPost, "/battles/"+result.ID+"/forfeit", "", a.host, http.StatusOK), &fields)
	if string(fields["status"]) != `"CANCELLED"` || string(fields["outcome"]) != "null" || string(fields["endReason"]) != `"FORFEIT"` {
		t.Fatalf("cancelled lobby=%v", fields)
	}
}
