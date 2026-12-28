package route

import (
	"encoding/json"
	"net/http"

	"go-quiz-fulbo/internal/data"
)

func GET(w http.ResponseWriter, r *http.Request) {
	name := r.URL.Query().Get("name")
	w.Header().Set("Content-Type", "application/json")
	if name == "" {
		w.WriteHeader(http.StatusBadRequest)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": "missing name parameter"})
		return
	}
	res := data.ResolvePlayerPhoto(name)
	w.Header().Set("Cache-Control", "public, max-age=86400, s-maxage=604800")
	_ = json.NewEncoder(w).Encode(res)
}
