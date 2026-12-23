package public

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"

	"github.com/gin-gonic/gin"

	"futbol912.com/internal/b2b"
	"futbol912.com/internal/players"
)

func TestPublicRoutesHealthAndQuestions(t *testing.T) {
	gin.SetMode(gin.TestMode)

	tmp := t.TempDir()
	qPath := filepath.Join(tmp, "all_questions.json")
	qData := `{"questions":[{"id":1},{"id":2},{"id":3},{"id":4}]}`
	if err := os.WriteFile(qPath, []byte(qData), 0o644); err != nil {
		t.Fatal(err)
	}

	b2bDir := filepath.Join(tmp, "games")
	b2bRepo := b2b.NewRepository(b2bDir)
	_ = b2bRepo.SaveGame(&b2b.Game{ID: 1, Remit: [][]map[string]interface{}{}})
	_ = b2bRepo.SaveGame(&b2b.Game{ID: 2, Remit: [][]map[string]interface{}{}})

	router := gin.New()
	Register(router, players.NewRepository(map[string]string{}), b2bRepo, b2bDir, map[string]string{"premier": "Premier League"}, []string{qPath})

	// Health check
	w := httptest.NewRecorder()
	router.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/health", nil))
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 from /health, got %d", w.Code)
	}

	// Questions with count=2
	w = httptest.NewRecorder()
	router.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/api/quiz/questions?count=2", nil))
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 from /api/quiz/questions, got %d", w.Code)
	}
	var resp struct {
		Total     int               `json:"total"`
		Returned  int               `json:"returned"`
		Questions []json.RawMessage `json:"questions"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatal(err)
	}
	if resp.Total != 4 || resp.Returned != 2 || len(resp.Questions) != 2 {
		t.Fatalf("unexpected questions response: total=%d returned=%d len=%d", resp.Total, resp.Returned, len(resp.Questions))
	}

	// Random B2B game
	w = httptest.NewRecorder()
	router.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/api/b2b/game/random", nil))
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 from /api/b2b/game/random, got %d", w.Code)
	}
}
