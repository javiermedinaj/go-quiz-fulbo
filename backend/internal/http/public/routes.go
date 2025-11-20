package public

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"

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

func Register(router *gin.Engine, repo *players.Repository, leagueNames map[string]string, questionCandidates []string) {
	registerB2B(router)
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
		questionsFile := resolveQuestionsFile(questionCandidates)
		if questionsFile == "" {
			c.JSON(http.StatusNotFound, gin.H{"error": "questions file not found"})
			return
		}

		raw, err := os.ReadFile(questionsFile)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		var payload struct {
			Questions []json.RawMessage `json:"questions"`
		}
		if err := json.Unmarshal(raw, &payload); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		questions := payload.Questions
		if count := c.Query("count"); count != "" {
			if n, err := strconv.Atoi(count); err == nil && n > 0 && n < len(questions) {
				questions = questions[:n]
			}
		}

		c.JSON(http.StatusOK, gin.H{
			"total":     len(payload.Questions),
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

func registerB2B(router *gin.Engine) {
	b2bGamesDir := findB2BGamesDir()
	b2bRepo := b2b.NewRepository(b2bGamesDir)

	// Endpoint público para obtener un juego aleatorio
	router.GET("/api/b2b/game/random", func(c *gin.Context) {
		games, err := b2bRepo.ListGames()
		if err != nil || len(games) == 0 {
			c.JSON(http.StatusNotFound, gin.H{"error": "no games available"})
			return
		}

		// Obtener el juego más reciente (primero en la lista ya que están ordenados por ID descendente)
		game := games[0]
		c.JSON(http.StatusOK, game)
	})

	// Endpoint público para obtener un juego por ID
	router.GET("/api/b2b/game/:id", func(c *gin.Context) {
		id, err := strconv.Atoi(c.Param("id"))
		if err != nil {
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

	// Endpoint público para obtener players
	playersPath := filepath.Join(b2bGamesDir, "..", "players", "players.json")
	router.GET("/api/b2b/players", func(c *gin.Context) {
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

		c.JSON(http.StatusOK, playersData)
	})
}

func findB2BGamesDir() string {
	candidates := []string{
		filepath.Join("cmd", "scrape_b2b", "data", "games"),
		filepath.Join("..", "cmd", "scrape_b2b", "data", "games"),
		filepath.Join("..", "..", "cmd", "scrape_b2b", "data", "games"),
	}
	for _, candidate := range candidates {
		if info, err := os.Stat(candidate); err == nil && info.IsDir() {
			return candidate
		}
	}
	return filepath.Join("cmd", "scrape_b2b", "data", "games")
}
