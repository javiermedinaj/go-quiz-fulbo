package route

import (
	"encoding/json"
	"net/http"
	"strconv"

	"go-quiz-fulbo/internal/data"
)

func GET(w http.ResponseWriter, r *http.Request) {
	count := 30
	if c := r.URL.Query().Get("count"); c != "" {
		if n, err := strconv.Atoi(c); err == nil && n > 0 {
			count = n
		}
	}
	league := r.URL.Query().Get("league")
	players := data.RandomPlayers(count, league)
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]any{
		"players": players,
		"count":   len(players),
	})
}
