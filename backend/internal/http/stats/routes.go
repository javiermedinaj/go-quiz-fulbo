package stats

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"futbol912.com/internal/stats"
)

type Handler struct {
	repo *stats.Repository
}

func Register(router *gin.Engine, repo *stats.Repository) {
	h := Handler{repo: repo}

	statsGroup := router.Group("/api/stats")
	{
		statsGroup.GET("/:league/anual", h.getAnnualTable)
		statsGroup.GET("/:league/goalscorer", h.getTopScorers)
		// RedCards route removed - API doesn't provide red cards data
		// statsGroup.GET("/:league/redcards", h.getTopRedCards)
	}
}

func (h Handler) getAnnualTable(c *gin.Context) {
	league := c.Param("league")

	table, err := h.repo.GetAnnualTable(league)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"league": league,
		"table":  table,
		"count":  len(table),
	})
}

func (h Handler) getTopScorers(c *gin.Context) {
	league := c.Param("league")
	limitStr := c.DefaultQuery("limit", "50")
	limit, _ := strconv.Atoi(limitStr)

	scorers, err := h.repo.GetTopScorers(league, limit)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"league":  league,
		"scorers": scorers,
		"count":   len(scorers),
	})
}

// getTopRedCards - Removed because Promiedos API doesn't provide red cards data
// All players have red_cards: 0 in the API response
/*
func (h Handler) getTopRedCards(c *gin.Context) {
	league := c.Param("league")
	limitStr := c.DefaultQuery("limit", "50")
	limit, _ := strconv.Atoi(limitStr)

	log.Printf("[DEBUG] getTopRedCards handler: league=%s, limit=%d", league, limit)

	redCards, err := h.repo.GetTopRedCards(league, limit)
	if err != nil {
		log.Printf("[DEBUG] getTopRedCards handler: Error from repo: %v", err)
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}

	log.Printf("[DEBUG] getTopRedCards handler: Returning %d players, redCards is nil: %v",
		len(redCards), redCards == nil)

	response := gin.H{
		"league":   league,
		"redcards": redCards,
		"count":    len(redCards),
	}

	log.Printf("[DEBUG] getTopRedCards handler: Response: %+v", response)

	c.JSON(http.StatusOK, response)
}
*/
