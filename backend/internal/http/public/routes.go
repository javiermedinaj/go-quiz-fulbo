package public

import (
	"encoding/json"
	"fmt"
	"math/rand/v2"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"

	"futbol912.com/internal/b2b"
	"futbol912.com/internal/players"
)

type RootInfo struct {
	Version     string            `json:"version"`
	Description string            `json:"description"`
	Status      string            `json:"status"`
	Leagues     map[string]string `json:"leagues"`
}

type questionsCache struct {
	mu        sync.RWMutex
	path      string
	modTime   time.Time
	questions []json.RawMessage
}

func (qc *questionsCache) load(candidates []string) ([]json.RawMessage, error) {
	path := resolveQuestionsFile(candidates)
	if path == "" {
		return nil, os.ErrNotExist
	}

	info, err := os.Stat(path)
	if err != nil {
		return nil, err
	}

	qc.mu.RLock()
	if qc.path == path && qc.modTime.Equal(info.ModTime()) && qc.questions != nil {
		data := qc.questions
		qc.mu.RUnlock()
		return data, nil
	}
	qc.mu.RUnlock()

	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}

	var payload struct {
		Questions []json.RawMessage `json:"questions"`
	}
	if err := json.Unmarshal(raw, &payload); err != nil {
		return nil, err
	}

	qc.mu.Lock()
	qc.path = path
	qc.modTime = info.ModTime()
	qc.questions = payload.Questions
	qc.mu.Unlock()

	return payload.Questions, nil
}

func Register(router *gin.Engine, repo *players.Repository, b2bRepo *b2b.Repository, b2bGamesDir string, leagueNames map[string]string, questionCandidates []string) {
	qCache := &questionsCache{}

	registerB2B(router, b2bRepo, b2bGamesDir)

	router.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})

	router.GET("/", func(c *gin.Context) {
		c.JSON(http.StatusOK, RootInfo{
			Version:     "1.0.0",
			Description: "API para Fulbo Quiz",
			Status:      "active",
			Leagues:     leagueNames,
		})
	})

	router.GET("/api/list/:league", func(c *gin.Context) {
		league := c.Param("league")
		teams, err := repo.ListTeams(league)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusOK, gin.H{"league": league, "teams": teams})
	})

	router.GET("/api/get/:league/:team", func(c *gin.Context) {
		league := c.Param("league")
		team := c.Param("team")

		dir, err := repo.LeagueDir(league)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}

		teamFile, err := repo.EnsureTeamFilename(team)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		path := filepath.Join(dir, teamFile)
		if statErr := ensureFile(path); statErr != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": statErr.Error()})
			return
		}

		c.File(path)
	})

	router.GET("/api/quiz/questions", func(c *gin.Context) {
		allQuestions, err := qCache.load(questionCandidates)
		if err != nil {
			if os.IsNotExist(err) {
				c.JSON(http.StatusNotFound, gin.H{"error": "questions file not found"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		// Return a shuffled copy so every session gets varied questions without mutating the cache.
		questions := make([]json.RawMessage, len(allQuestions))
		copy(questions, allQuestions)
		rand.Shuffle(len(questions), func(i, j int) {
			questions[i], questions[j] = questions[j], questions[i]
		})

		if count := c.Query("count"); count != "" {
			if n, err := strconv.Atoi(count); err == nil && n > 0 && n < len(questions) {
				questions = questions[:n]
			}
		}

		c.JSON(http.StatusOK, gin.H{
			"total":     len(allQuestions),
			"returned":  len(questions),
			"questions": questions,
		})
	})
}

func resolveQuestionsFile(candidates []string) string {
	for _, candidate := range candidates {
		if _, err := os.Stat(candidate); err == nil {
			return candidate
		}
	}
	return ""
}

func ensureFile(path string) error {
	info, err := os.Stat(path)
	if err != nil {
		return fmt.Errorf("team json not found: %w", err)
	}
	if info.IsDir() || !strings.HasSuffix(strings.ToLower(info.Name()), ".json") {
		return fmt.Errorf("invalid team file")
	}
	return nil
}

func registerB2B(router *gin.Engine, b2bRepo *b2b.Repository, b2bGamesDir string) {
	if b2bRepo == nil {
		return
	}

	// Endpoint público para obtener un juego realmente aleatorio (sin leer todos los JSON).
	router.GET("/api/b2b/game/random", func(c *gin.Context) {
		ids, err := b2bRepo.ListGameIDs()
		if err != nil || len(ids) == 0 {
			c.JSON(http.StatusNotFound, gin.H{"error": "no games available"})
			return
		}

		randomID := ids[rand.IntN(len(ids))]
		game, err := b2bRepo.GetGame(randomID)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "game not found"})
			return
		}

		c.JSON(http.StatusOK, game)
	})

	// Endpoint público para obtener un juego por ID
	router.GET("/api/b2b/game/:id", func(c *gin.Context) {
		id, err := strconv.Atoi(c.Param("id"))
		if err != nil || id <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid game ID"})
			return
		}

		game, err := b2bRepo.GetGame(id)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "game not found"})
			return
		}

		c.JSON(http.StatusOK, game)
	})

	// Endpoint público para obtener players (cacheado en memoria)
	playersPath := filepath.Join(b2bGamesDir, "..", "players", "players.json")
	var (
		playersMu      sync.RWMutex
		playersModTime time.Time
		playersCached  map[string]interface{}
	)
	router.GET("/api/b2b/players", func(c *gin.Context) {
		info, err := os.Stat(playersPath)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "players file not found"})
			return
		}

		playersMu.RLock()
		if playersCached != nil && playersModTime.Equal(info.ModTime()) {
			data := playersCached
			playersMu.RUnlock()
			c.JSON(http.StatusOK, data)
			return
		}
		playersMu.RUnlock()

		raw, err := os.ReadFile(playersPath)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "players file not found"})
			return
		}

		var playersData map[string]interface{}
		if err := json.Unmarshal(raw, &playersData); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "invalid players data"})
			return
		}

		playersMu.Lock()
		playersCached = playersData
		playersModTime = info.ModTime()
		playersMu.Unlock()

		c.JSON(http.StatusOK, playersData)
	})
}
