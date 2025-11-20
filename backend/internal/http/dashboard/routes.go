package dashboard

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"futbol912.com/internal/b2b"
	"futbol912.com/internal/players"
)

type Handler struct {
	repo        *players.Repository
	leagueNames map[string]string
	b2bRepo     *b2b.Repository
}

func Register(router *gin.RouterGroup, repo *players.Repository, leagueNames map[string]string) {
	h := Handler{repo: repo, leagueNames: leagueNames}

	router.GET("/leagues", h.listLeagues)
	router.GET("/teams/:league", h.listTeams)
	router.GET("/players", h.listPlayers)
	router.GET("/players/all", h.listAllPlayers)
	router.POST("/players/:league/:team", h.createPlayer)
	router.PUT("/players/:league/:team/:playerID", h.updatePlayer)
	router.DELETE("/players/:league/:team/:playerID", h.deletePlayer)
	router.PATCH("/players/:league/:team/:playerID/transfer", h.transferPlayer)
}

// RegisterB2B registra los endpoints de BOX2BOX
func RegisterB2B(router *gin.RouterGroup, b2bRepo *b2b.Repository) {
	h := Handler{b2bRepo: b2bRepo}

	router.GET("/b2b/games", h.listB2BGames)
	router.GET("/b2b/games/:id", h.getB2BGame)
	router.POST("/b2b/games", h.createB2BGame)
	router.PUT("/b2b/games/:id", h.updateB2BGame)
	router.DELETE("/b2b/games/:id", h.deleteB2BGame)
}

func (h Handler) listLeagues(c *gin.Context) {
	var leagues []gin.H
	for key, name := range h.leagueNames {
		leagues = append(leagues, gin.H{"key": key, "name": name})
	}
	c.JSON(http.StatusOK, gin.H{"leagues": leagues})
}

func (h Handler) listTeams(c *gin.Context) {
	league := c.Param("league")
	teams, err := h.repo.ListTeams(league)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"league": league, "teams": teams})
}

func (h Handler) listPlayers(c *gin.Context) {
	league := c.Query("league")
	teamParam := c.Query("team")
	search := c.Query("search")

	if league == "" || teamParam == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "league and team are required"})
		return
	}

	data, teamFile, err := h.repo.LoadTeam(league, teamParam)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	filtered := players.FilterPlayersByName(data.Players, search)

	c.JSON(http.StatusOK, gin.H{
		"league":   league,
		"team":     data.Team,
		"teamFile": teamFile,
		"players":  filtered,
	})
}

func (h Handler) listAllPlayers(c *gin.Context) {
	search := c.Query("search")
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "200"))
	offset, _ := strconv.Atoi(c.DefaultQuery("offset", "0"))

	records, err := h.repo.ListAllPlayers(search, limit, offset)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"players": records, "count": len(records)})
}

func (h Handler) createPlayer(c *gin.Context) {
	league := c.Param("league")
	team := c.Param("team")

	var payload players.Player
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid player payload"})
		return
	}

	teamFile, err := h.repo.EnsureTeamFilename(team)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := h.repo.AppendPlayer(league, teamFile, payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "player created", "player": payload})
}

func (h Handler) updatePlayer(c *gin.Context) {
	league := c.Param("league")
	team := c.Param("team")
	playerID := c.Param("playerID")

	var payload players.Player
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid player payload"})
		return
	}

	teamFile, err := h.repo.EnsureTeamFilename(team)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := h.repo.UpdatePlayer(league, teamFile, playerID, payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "player updated", "player": payload})
}

func (h Handler) deletePlayer(c *gin.Context) {
	league := c.Param("league")
	team := c.Param("team")
	playerID := c.Param("playerID")

	teamFile, err := h.repo.EnsureTeamFilename(team)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	player, err := h.repo.DeletePlayer(league, teamFile, playerID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "player deleted", "player": player})
}

func (h Handler) transferPlayer(c *gin.Context) {
	sourceLeague := c.Param("league")
	sourceTeam := c.Param("team")
	playerID := c.Param("playerID")

	var req struct {
		TargetLeague string `json:"targetLeague" binding:"required"`
		TargetTeam   string `json:"targetTeam" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid transfer payload"})
		return
	}

	sourceTeamFile, err := h.repo.EnsureTeamFilename(sourceTeam)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	targetTeamFile, err := h.repo.EnsureTeamFilename(req.TargetTeam)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	record, err := h.repo.TransferPlayer(sourceLeague, sourceTeamFile, req.TargetLeague, targetTeamFile, playerID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "player transferred", "player": record})
}

// BOX2BOX Game Handlers

func (h Handler) listB2BGames(c *gin.Context) {
	if h.b2bRepo == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "B2B repository not initialized"})
		return
	}

	games, err := h.b2bRepo.ListGames()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"games": games, "count": len(games)})
}

func (h Handler) getB2BGame(c *gin.Context) {
	if h.b2bRepo == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "B2B repository not initialized"})
		return
	}

	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid game ID"})
		return
	}

	game, err := h.b2bRepo.GetGame(id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, game)
}

func (h Handler) createB2BGame(c *gin.Context) {
	if h.b2bRepo == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "B2B repository not initialized"})
		return
	}

	var game b2b.Game
	if err := c.ShouldBindJSON(&game); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid game payload"})
		return
	}

	if game.ID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "game ID is required and must be greater than 0"})
		return
	}

	if h.b2bRepo.GameExists(game.ID) {
		c.JSON(http.StatusConflict, gin.H{"error": "game already exists"})
		return
	}

	if err := h.b2bRepo.SaveGame(&game); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "game created", "game": game})
}

func (h Handler) updateB2BGame(c *gin.Context) {
	if h.b2bRepo == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "B2B repository not initialized"})
		return
	}

	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid game ID"})
		return
	}

	var game b2b.Game
	if err := c.ShouldBindJSON(&game); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid game payload"})
		return
	}

	game.ID = id

	if err := h.b2bRepo.SaveGame(&game); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "game updated", "game": game})
}

func (h Handler) deleteB2BGame(c *gin.Context) {
	if h.b2bRepo == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "B2B repository not initialized"})
		return
	}

	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid game ID"})
		return
	}

	if err := h.b2bRepo.DeleteGame(id); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "game deleted", "id": id})
}
