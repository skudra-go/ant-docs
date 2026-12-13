// Package httpapi stands in for an application's HTTP handlers, for samples
// that import example.com/app/httpapi.
package httpapi

import (
	"net/http"

	"example.com/app/models"
)

// New returns the application's routes on db.
func New(db *models.AppDB) http.Handler {
	_ = db

	return http.NewServeMux()
}
