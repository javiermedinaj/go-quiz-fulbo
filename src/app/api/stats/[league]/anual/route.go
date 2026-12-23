package route

import (
	"encoding/json"
	"net/http"

	"go-quiz-fulbo/internal/data"
)

func GET(w http.ResponseWriter, r *http.Request) {
	league := r.PathValue("league")
	table, err := data.GetAnnualTable(league)
	w.Header().Set("Content-Type", "application/json")
	if err != nil {
		w.WriteHeader(http.StatusNotFound)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}
	w.Header().Set("Cache-Control", "public, max-age=1800, s-maxage=86400")
	_ = json.NewEncoder(w).Encode(map[string]any{
		"league": league,
		"table":  table,
		"count":  len(table),
	})
}
