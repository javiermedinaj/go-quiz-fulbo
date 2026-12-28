package route

import (
	"encoding/json"
	"net/http"

	"go-quiz-fulbo/internal/data"
)

func GET(w http.ResponseWriter, r *http.Request) {
	league := r.PathValue("league")
	w.Header().Set("Content-Type", "application/json")
	res, err := data.FetchLeagueFixture(league)
	if err != nil {
		w.WriteHeader(http.StatusNotFound)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}
	w.Header().Set("Cache-Control", "public, max-age=120, s-maxage=120, stale-while-revalidate=300")
	_ = json.NewEncoder(w).Encode(res)
}
