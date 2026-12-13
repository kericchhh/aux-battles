package server

import (
	"testing"

	"github.com/kericchhh/aux-battles/internal/dbgen"
)

func TestDeleteExpiredSessionsKeepsValidSessions(t *testing.T) {
	ctx, pool := t.Context(), testPool(t)
	_, user := catalogUser(t, pool)
	userID := user.Value
	_, expired, err := newSessionToken()
	if err != nil {
		t.Fatal(err)
	}
	_, valid, err := newSessionToken()
	if err != nil {
		t.Fatal(err)
	}
	if _, err := pool.Exec(ctx, `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES
		($1, $3, now() - interval '1 minute'), ($2, $3, now() + interval '1 hour')`, expired, valid, userID); err != nil {
		t.Fatal(err)
	}

	deleted, err := dbgen.New(pool).DeleteExpiredSessions(ctx)
	if err != nil {
		t.Fatal(err)
	}

	sessionExists := func(hash string) bool {
		var exists bool
		if err := pool.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM sessions WHERE token_hash = $1)`, hash).Scan(&exists); err != nil {
			t.Fatal(err)
		}
		return exists
	}
	if sessionExists(expired) {
		t.Fatal("expired session was not deleted")
	}
	if !sessionExists(valid) {
		t.Fatal("valid session was deleted")
	}
	if deleted < 1 {
		t.Fatalf("deleted = %d, want at least 1", deleted)
	}
}
