package route

import (
	"encoding/json"
	"net/http"
	"strconv"

	"go-quiz-fulbo/internal/data"
)

func GET(w http.ResponseWriter, r *http.Request) {
	count := 0
	if c := r.URL.Query().Get("count"); c != "" {
		if n, err := strconv.Atoi(c); err == nil && n > 0 {
			count = n
		}
	}
	questions, total, err := data.ShuffledQuestions(count)
	w.Header().Set("Content-Type", "application/json")
	if err != nil {
		w.WriteHeader(http.StatusInternalServerError)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}
	_ = json.NewEncoder(w).Encode(map[string]any{
		"total":     total,
		"returned":  len(questions),
		"questions": questions,
	})
}
