package route

import (
	"encoding/json"
	"net/http"

	"go-quiz-fulbo/internal/data"
)

func GET(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	res, err := data.FetchLiveMatches()
	if err != nil {
		w.WriteHeader(http.StatusBadGateway)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}
	w.Header().Set("Cache-Control", "public, max-age=60, s-maxage=60, stale-while-revalidate=120")
	_ = json.NewEncoder(w).Encode(res)
}
