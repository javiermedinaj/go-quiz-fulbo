package route

import (
	"encoding/json"
	"net/http"

	"go-quiz-fulbo/internal/data"
)

func GET(w http.ResponseWriter, _ *http.Request) {
	raw, err := data.GetB2BGameDataJSON()
	w.Header().Set("Content-Type", "application/json")
	if err != nil {
		w.WriteHeader(http.StatusNotFound)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": "gameData file not found"})
		return
	}
	w.Header().Set("Cache-Control", "public, max-age=3600, s-maxage=86400")
	_, _ = w.Write(raw)
}
