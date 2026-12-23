package main

import (
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"

	"futbol912.com/internal/auth"
	"futbol912.com/internal/b2b"
	authroutes "futbol912.com/internal/http/auth"
	"futbol912.com/internal/http/dashboard"
	"futbol912.com/internal/http/middleware"
	"futbol912.com/internal/http/public"
	statsroutes "futbol912.com/internal/http/stats"
	"futbol912.com/internal/players"
	"futbol912.com/internal/stats"
)

func main() {
	_ = godotenv.Load("../../.env")

	if mode := os.Getenv("GIN_MODE"); mode != "" {
		gin.SetMode(mode)
	}

	leagueDirs := map[string]string{
		"laligaes":   findDataDir("scrape_laliga"),
		"premier":    findDataDir("scrape_premier"),
		"seriea":     findDataDir("scrape_seriea"),
		"ligue1":     findDataDir("scrape_ligue1"),
		"bundesliga": findDataDir("scrape_bundesliga"),
	}

	leagueNames := map[string]string{
		"premier":    "Premier League (Inglaterra)",
		"laligaes":   "La Liga (España)",
		"bundesliga": "Bundesliga (Alemania)",
		"seriea":     "Serie A (Italia)",
		"ligue1":     "Ligue 1 (Francia)",
	}

	repo := players.NewRepository(leagueDirs)
	b2bGamesDir := findB2BGamesDir()
	b2bRepo := b2b.NewRepository(b2bGamesDir)
	issuer := auth.NewDummyIssuer(getenvDefault("AUTH_TOKEN", "dummy-token-12345"))

	router := gin.Default()
	applyCORS(router, os.Getenv("CORS_ORIGIN"))

	public.Register(router, repo, b2bRepo, b2bGamesDir, leagueNames, questionCandidates())

	authGroup := router.Group("/api/auth")
	adminUser := getenvDefault("ADMIN_USERNAME", "admin")
	adminPass := getenvDefault("ADMIN_PASSWORD", "1234")
	if gin.Mode() == gin.ReleaseMode && adminPass == "1234" {
		log.Println("WARNING: ADMIN_PASSWORD is using the insecure default value; set ADMIN_PASSWORD in production")
	}
	authroutes.Register(authGroup, issuer, adminUser, adminPass)

	dashboardGroup := router.Group("/api/dashboard")
	dashboardGroup.Use(middleware.AuthRequired(issuer))
	dashboard.Register(dashboardGroup, repo, leagueNames)
	dashboard.RegisterB2B(dashboardGroup, b2bRepo)

	statsDir := findStatsDir()
	statsRepo := stats.NewRepository(statsDir)
	statsroutes.Register(router, statsRepo)

	port := getenvDefault("PORT", "8080")
	addr := ":" + port
	log.Printf("API server listening on %s", addr)
	if err := router.Run(addr); err != nil {
		log.Fatal(err)
	}
}

func findDataDir(subdir string) string {
	candidates := []string{
		filepath.Join("cmd", subdir),
		filepath.Join("..", "cmd", subdir),
		filepath.Join("..", "..", "cmd", subdir),
	}
	for _, candidate := range candidates {
		if info, err := os.Stat(candidate); err == nil && info.IsDir() {
			return candidate
		}
	}
	return filepath.Join("cmd", subdir)
}

func findStatsDir() string {
	candidates := []string{
		filepath.Join("cmd", "scrape_promiedos", "data", "leagues"),
		filepath.Join("..", "cmd", "scrape_promiedos", "data", "leagues"),
		filepath.Join("..", "..", "cmd", "scrape_promiedos", "data", "leagues"),
		filepath.Join("data", "leagues"),
		filepath.Join("..", "data", "leagues"),
		filepath.Join("..", "..", "data", "leagues"),
	}
	for _, candidate := range candidates {
		if info, err := os.Stat(candidate); err == nil && info.IsDir() {
			return candidate
		}
	}
	return filepath.Join("cmd", "scrape_promiedos", "data", "leagues")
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

func applyCORS(r *gin.Engine, origin string) {
	origin = strings.TrimSpace(origin)
	allowedOrigins := make(map[string]bool)
	allowAll := origin == "" || origin == "*"
	if !allowAll {
		for _, o := range strings.Split(origin, ",") {
			if trimmed := strings.TrimSpace(o); trimmed != "" {
				allowedOrigins[trimmed] = true
			}
		}
	}

	r.Use(func(c *gin.Context) {
		reqOrigin := c.GetHeader("Origin")
		if allowAll {
			// Per the Fetch/CORS spec, never pair wildcard origin with credentials.
			c.Header("Access-Control-Allow-Origin", "*")
		} else if allowedOrigins[reqOrigin] {
			c.Header("Access-Control-Allow-Origin", reqOrigin)
			c.Header("Access-Control-Allow-Credentials", "true")
			c.Header("Vary", "Origin")
		}
		c.Header("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	})
}

func questionCandidates() []string {
	return []string{
		filepath.Join("cmd", "scrape_questions", "data", "all_questions.json"),
		filepath.Join("..", "cmd", "scrape_questions", "data", "all_questions.json"),
		filepath.Join("..", "..", "cmd", "scrape_questions", "data", "all_questions.json"),
	}
}

func getenvDefault(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
