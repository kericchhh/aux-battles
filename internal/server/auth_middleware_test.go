package server

import (
	"net/http"
	"strings"
	"testing"
)

func TestProtectedRoutesRequireAValidSession(t *testing.T) {
	const id = "00000000-0000-4000-8000-000000000001"
	handler := authTestHandler(newAuthTestDB(), false)
	for _, route := range []string{"GET /battles", "POST /battles", "POST /battles/join", "GET /battles/" + id,
		"GET /battles/" + id + "/events", "PUT /battles/" + id + "/lineup", "POST /battles/" + id + "/forfeit",
		"GET /rounds/" + id + "/audio", "POST /rounds/" + id + "/guess", "GET /songs", "POST /songs",
		"GET /songs/" + id + "/status", "GET /songs/" + id + "/audio/drums", "GET /admin/songs",
		"PATCH /admin/songs/" + id, "DELETE /admin/songs/" + id, "POST /admin/songs/" + id + "/retry", "GET /users/me/stats"} {
		method, path, _ := strings.Cut(route, " ")
		for _, cookie := range []*http.Cookie{nil, {Name: "aux_session", Value: "unknown-token"}} {
			if response := authTestRequest(handler, method, path, "", cookie); response.Code != http.StatusUnauthorized {
				t.Errorf("%s cookie=%v = %d, want 401", route, cookie != nil, response.Code)
			}
		}
	}
}
