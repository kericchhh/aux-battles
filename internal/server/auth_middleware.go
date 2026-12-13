package server

import (
	"context"

	"net/http"

	"github.com/kericchhh/aux-battles/internal/dbgen"
)

type authenticatedUserKey struct{}

func (s *server) requireAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		user, ok := s.currentUser(w, r, "could not authenticate request", "authenticate request failed")
		if !ok {
			return
		}
		next(w, r.WithContext(context.WithValue(r.Context(), authenticatedUserKey{}, user)))
	}
}

func (s *server) requireAdmin(next http.HandlerFunc) http.HandlerFunc {
	return s.requireAuth(func(w http.ResponseWriter, r *http.Request) {
		user, ok := r.Context().Value(authenticatedUserKey{}).(dbgen.GetValidSessionRow)
		if !ok || userRole(user.Role) != roleAdmin {
			writeJSONError(w, http.StatusForbidden, "admin access required")
			return
		}
		next(w, r)
	})
}
