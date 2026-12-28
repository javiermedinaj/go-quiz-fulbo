package route

import (
	"encoding/json"
	"net/http"

	"go-quiz-fulbo/internal/data"
)

func GET(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	slug := r.URL.Query().Get("slug")
	id := r.URL.Query().Get("id")
	if slug == "" || id == "" {
		w.WriteHeader(http.StatusBadRequest)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": "missing slug or id"})
		return
	}
	res := data.FetchMatchHighlight(slug, id)
	w.Header().Set("Cache-Control", "public, max-age=3600, s-maxage=21600")
	_ = json.NewEncoder(w).Encode(res)
}
