package route

import (
	"encoding/json"
	"net/http"
	"strconv"

	"go-quiz-fulbo/internal/data"
)

func GET(w http.ResponseWriter, r *http.Request) {
	league := r.PathValue("league")
	limit := 50
	if l := r.URL.Query().Get("limit"); l != "" {
		if n, err := strconv.Atoi(l); err == nil && n > 0 {
			limit = n
		}
	}
	scorers, err := data.GetTopScorers(league, limit)
	w.Header().Set("Content-Type", "application/json")
	if err != nil {
		w.WriteHeader(http.StatusNotFound)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}
	w.Header().Set("Cache-Control", "public, max-age=1800, s-maxage=86400")
	_ = json.NewEncoder(w).Encode(map[string]any{
		"league":  league,
		"scorers": scorers,
		"count":   len(scorers),
	})
}
