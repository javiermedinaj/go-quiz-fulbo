package route

import (
	"encoding/json"
	"net/http"
	"strconv"

	"go-quiz-fulbo/internal/data"
)

func GET(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.Atoi(r.PathValue("id"))
	w.Header().Set("Content-Type", "application/json")
	if err != nil || id <= 0 {
		w.WriteHeader(http.StatusBadRequest)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": "invalid game ID"})
		return
	}
	game, err := data.GetB2BGame(id)
	if err != nil {
		w.WriteHeader(http.StatusNotFound)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": "game not found"})
		return
	}
	_ = json.NewEncoder(w).Encode(game)
}
