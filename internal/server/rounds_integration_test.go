package server

import (
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/kericchhh/aux-battles/internal/battle"
)

func TestRoundGameplayHTTP(t *testing.T) {
	a := newAdminTest(t)
	_, guessPath := a.startBattle(a.readySong("Cleared fixture"), a.readySong("Cleared fixture"))
	path := strings.TrimSuffix(guessPath, "/guess")
	for _, tc := range []struct {
		method, path, body string
		cookie             *http.Cookie
		status             int
	}{
		{"GET", path + "/audio", "", nil, 401},
		{"POST", path + "/guess", `{}`, nil, 401},
		{"GET", "/rounds/invalid/audio", "", a.host, 400},
		{"POST", "/rounds/invalid/guess", `{}`, a.host, 400},
		{"GET", path + "/audio", "", a.admin, 404},
		{"POST", path + "/guess", `{"guess":"Cleared fixture","expectedGuess":1}`, a.admin, 404},
		{"GET", "/rounds/00000000-0000-4000-8000-000000000001/audio", "", a.host, 404},
		{"POST", path + "/guess", `{"guess":"!!!","expectedGuess":1}`, a.host, 400},
		{"POST", path + "/guess", `{"guess":"title","expectedGuess":null}`, a.host, 400},
		{"POST", path + "/guess", `{"guess":"title","expectedGuess":1.5}`, a.host, 400},
		{"POST", path + "/guess", `{"guess":"title","expectedGuess":1,"userId":"spoofed"}`, a.host, 400},
	} {
		a.do(tc.method, tc.path, tc.body, tc.cookie, tc.status)
	}
	request := httptest.NewRequest("GET", path+"/audio", nil)
	request.AddCookie(a.host)
	request.Header.Set("Range", "bytes=0-4")
	audio := httptest.NewRecorder()
	a.handler.ServeHTTP(audio, request)
	if audio.Code != 206 || audio.Body.String() != "audio" || audio.Header().Get("Content-Type") != "audio/mpeg" || audio.Header().Get("Cache-Control") != "private, no-store" {
		t.Fatalf("audio=%d %s headers=%v", audio.Code, audio.Body.String(), audio.Header())
	}
	var body string
	for number, guess := range []string{"wrong", "wrong", "Cleared fixture"} {
		body = a.do("POST", path+"/guess", fmt.Sprintf(`{"guess":%q,"expectedGuess":%d}`, guess, number+1), a.host, 200)
		if strings.Contains(body, "Cleared fixture") || strings.Contains(body, a.root) {
			t.Fatal("guess response leaked answer or media path")
		}
	}
	var scored battle.GuessResult
	decode(t, body, &scored)
	if scored.PointsAwarded != 50 || scored.BasePoints != 50 || scored.StreakBonus != 0 || !scored.Correct {
		t.Fatalf("melody score=%+v", scored)
	}
	decode(t, a.do("POST", path+"/guess", `{"guess":"Cleared fixture","expectedGuess":1}`, a.guest, 200), &scored)
	if scored.BattleStatus != "FINISHED" || !scored.RoundFinished {
		t.Fatalf("last guess=%+v", scored)
	}
	a.do("GET", path+"/audio", "", a.host, 409)
}
