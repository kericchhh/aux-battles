package server

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"os"
	"path/filepath"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/kericchhh/aux-battles/internal/battle"
	"github.com/kericchhh/aux-battles/internal/dbgen"
	"github.com/kericchhh/aux-battles/internal/media"
)

type adminTest struct {
	t                  *testing.T
	pool               *pgxpool.Pool
	handler            http.Handler
	root               string
	admin, host, guest *http.Cookie
}

func testPool(t *testing.T) *pgxpool.Pool {
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("set TEST_DATABASE_URL to run PostgreSQL tests")
	}
	pool, err := pgxpool.New(t.Context(), url)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(pool.Close)
	return pool
}

func newAdminTest(t *testing.T) *adminTest {
	pool := testPool(t)
	a := &adminTest{t: t, pool: pool, root: t.TempDir()}
	a.handler = New(dbgen.New(pool), pool, media.New(a.root), nil, slog.New(slog.NewTextHandler(io.Discard, nil)), false)
	_, a.admin = catalogUser(t, pool)
	_, a.host = catalogUser(t, pool)
	_, a.guest = catalogUser(t, pool)
	a.exec(`UPDATE users SET role='ADMIN' WHERE id=$1::uuid`, a.admin.Value)
	t.Cleanup(func() {
		_, _ = pool.Exec(context.Background(), `DELETE FROM battles WHERE host_id=$1::uuid`, a.host.Value)
	})
	return a
}

func (a *adminTest) exec(sql string, args ...any) {
	a.t.Helper()
	if _, err := a.pool.Exec(a.t.Context(), sql, args...); err != nil {
		a.t.Fatal(err)
	}
}

func (a *adminTest) do(method, path, body string, cookie *http.Cookie, want int) string {
	a.t.Helper()
	response := authTestRequest(a.handler, method, path, body, cookie)
	if response.Code != want {
		a.t.Fatalf("%s %s = %d %s, want %d", method, path, response.Code, response.Body.String(), want)
	}
	return response.Body.String()
}

func (a *adminTest) readySong(title string) string {
	id := readyLineupSong(a.t, a.pool, a.root)
	a.exec(`UPDATE songs SET title=$2 WHERE id=$1::uuid`, id, title)
	return id
}

func (a *adminTest) failedSong(finishedAgo string) string {
	a.t.Helper()
	var id string
	if err := a.pool.QueryRow(a.t.Context(), `INSERT INTO songs(title,artist,genre,duration_seconds,status,processing_error)
		VALUES('Failed song','Band','Test',12,'FAILED','Song processing failed.') RETURNING id::text`).Scan(&id); err != nil {
		a.t.Fatal(err)
	}
	a.t.Cleanup(func() { _, _ = a.pool.Exec(context.Background(), `DELETE FROM songs WHERE id=$1::uuid`, id) })
	input := filepath.Join(a.root, "incoming", "song-"+id+".mp3")
	if err := os.MkdirAll(filepath.Dir(input), 0750); err != nil {
		a.t.Fatal(err)
	}
	if err := os.WriteFile(input, []byte("upload"), 0600); err != nil {
		a.t.Fatal(err)
	}
	a.exec(`INSERT INTO song_jobs(song_id,input_path,clip_start_seconds,state,attempt_count,finished_at)
		VALUES($1::uuid,$2,1,'FAILED',3,now()-$3::interval)`, id, input, finishedAgo)
	return id
}

func (a *adminTest) startBattle(hostSong, guestSong string) (string, string) {
	a.t.Helper()
	var created struct{ ID string }
	decode(a.t, a.do(http.MethodPost, "/battles", `{"rounds":1}`, a.host, http.StatusCreated), &created)
	path := "/battles/" + created.ID
	var view battle.View
	decode(a.t, a.do(http.MethodGet, path, "", a.host, http.StatusOK), &view)
	a.do(http.MethodPost, "/battles/join", fmt.Sprintf(`{"inviteCode":%q}`, view.InviteCode), a.guest, http.StatusOK)
	a.do(http.MethodPut, path+"/lineup", fmt.Sprintf(`{"songIds":[%q]}`, hostSong), a.host, http.StatusOK)
	a.do(http.MethodPut, path+"/lineup", fmt.Sprintf(`{"songIds":[%q]}`, guestSong), a.guest, http.StatusOK)
	decode(a.t, a.do(http.MethodGet, path, "", a.host, http.StatusOK), &view)
	return path, "/rounds/" + view.Round.ID + "/guess"
}

func decode(t *testing.T, body string, v any) {
	t.Helper()
	if err := json.Unmarshal([]byte(body), v); err != nil {
		t.Fatal(err)
	}
}

func TestDeleteSong(t *testing.T) {
	a := newAdminTest(t)
	hostSong, guestSong := a.readySong("Host anthem"), a.readySong("Guest ballad")
	path, guess := a.startBattle(hostSong, guestSong)

	a.do(http.MethodDelete, "/admin/songs/"+hostSong, "", a.admin, http.StatusConflict)
	a.do(http.MethodPost, guess, `{"guess":"Guest ballad","expectedGuess":1}`, a.host, http.StatusOK)
	a.do(http.MethodPost, guess, `{"guess":"Host anthem","expectedGuess":1}`, a.guest, http.StatusOK)
	a.do(http.MethodDelete, "/admin/songs/"+hostSong, "", a.admin, http.StatusNoContent)
	a.do(http.MethodDelete, "/admin/songs/"+guestSong, "", a.admin, http.StatusNoContent)

	var view battle.View
	decode(t, a.do(http.MethodGet, path, "", a.host, http.StatusOK), &view)
	if !view.MyLineupLocked || !view.OpponentLineupLocked || len(view.CompletedRounds) != 1 ||
		view.CompletedRounds[0].MySong != (battle.Song{Title: "Host anthem", Artist: "Test"}) ||
		view.CompletedRounds[0].OpponentSong != (battle.Song{Title: "Guest ballad", Artist: "Test"}) {
		t.Fatalf("finished battle after delete = %+v", view)
	}

	var processing string
	if err := a.pool.QueryRow(t.Context(), `INSERT INTO songs(title,artist,genre,duration_seconds)
		VALUES('Processing','Band','Test',12) RETURNING id::text`).Scan(&processing); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _, _ = a.pool.Exec(context.Background(), `DELETE FROM songs WHERE id=$1::uuid`, processing) })
	a.do(http.MethodDelete, "/admin/songs/"+processing, "", a.admin, http.StatusConflict)
}

func TestRetrySong(t *testing.T) {
	a := newAdminTest(t)
	id := a.failedSong("1 hour")

	var song adminSong
	decode(t, a.do(http.MethodPost, "/admin/songs/"+id+"/retry", "", a.admin, http.StatusOK), &song)
	if song.Status != "PROCESSING" || song.ProcessingError.Valid || song.Attempts != 0 {
		t.Fatalf("retried song = %+v", song)
	}
	var state string
	if err := a.pool.QueryRow(t.Context(), `SELECT state FROM song_jobs WHERE song_id=$1::uuid`, id).Scan(&state); err != nil || state != "QUEUED" {
		t.Fatalf("job state = %q, %v", state, err)
	}
	gone := a.failedSong("1 hour")
	if err := os.Remove(filepath.Join(a.root, "incoming", "song-"+gone+".mp3")); err != nil {
		t.Fatal(err)
	}
	a.do(http.MethodPost, "/admin/songs/"+gone+"/retry", "", a.admin, http.StatusConflict)
	a.do(http.MethodPost, "/admin/songs/"+a.failedSong("49 hours")+"/retry", "", a.admin, http.StatusConflict)
	a.do(http.MethodPost, "/admin/songs/"+a.readySong("Ready")+"/retry", "", a.admin, http.StatusConflict)
}

func TestEditSong(t *testing.T) {
	a := newAdminTest(t)
	hostSong := a.readySong("Typo titel")
	_, guess := a.startBattle(hostSong, a.readySong("Guest song"))

	a.do(http.MethodPatch, "/admin/songs/"+hostSong, `{"title":"   ","artist":"Band","genre":"Pop"}`, a.admin, http.StatusBadRequest)
	var song adminSong
	decode(t, a.do(http.MethodPatch, "/admin/songs/"+hostSong, `{"title":" Fixed title ","artist":"Band","genre":"Pop"}`, a.admin, http.StatusOK), &song)
	if song.Title != "Fixed title" {
		t.Fatalf("edited title = %q", song.Title)
	}
	var result battle.GuessResult
	decode(t, a.do(http.MethodPost, guess, `{"guess":"fixed title","expectedGuess":1}`, a.guest, http.StatusOK), &result)
	if !result.Correct {
		t.Fatal("guess of edited title was not accepted")
	}
}

func TestAdminSongList(t *testing.T) {
	a := newAdminTest(t)
	failed := a.failedSong("1 hour")
	a.readySong("Failed song")

	var page adminSongPage
	decode(t, a.do(http.MethodGet, "/admin/songs?status=FAILED&q=Failed+song", "", a.admin, http.StatusOK), &page)
	var found *adminSong
	for i, song := range page.Songs {
		if song.Status != "FAILED" {
			t.Fatalf("status filter returned %+v", song)
		}
		if song.ID == failed {
			found = &page.Songs[i]
		}
	}
	if found == nil || !found.ProcessingError.Valid || found.Attempts != 3 {
		t.Fatalf("failed song in list = %+v", found)
	}
	a.do(http.MethodGet, "/admin/songs", "", a.host, http.StatusForbidden)
	a.do(http.MethodGet, "/admin/songs?status=BROKEN", "", a.admin, http.StatusBadRequest)
}
