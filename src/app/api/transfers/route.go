package route

import (
	"encoding/json"
	"net/http"

	"go-quiz-fulbo/internal/data"
)

func GET(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	mode := r.URL.Query().Get("mode")
	league := r.URL.Query().Get("league")

	res, err := data.FetchTopTransfers(mode, league)
	if err != nil {
		w.WriteHeader(http.StatusBadGateway)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}
	w.Header().Set("Cache-Control", "public, max-age=1800, s-maxage=1800, stale-while-revalidate=3600")
	_ = json.NewEncoder(w).Encode(res)
}
