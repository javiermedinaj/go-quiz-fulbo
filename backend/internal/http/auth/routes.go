package authroutes

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"futbol912.com/internal/auth"
)

type Handler struct {
	issuer auth.Issuer
	user   string
	pass   string
	role   string
}

func Register(router *gin.RouterGroup, issuer auth.Issuer, user, pass string) {
	h := Handler{
		issuer: issuer,
		user:   user,
		pass:   pass,
		role:   "admin",
	}

	router.POST("/login", h.login)
}

type loginRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}

func (h Handler) login(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request"})
		return
	}

	if req.Username != h.user || req.Password != h.pass {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid credentials"})
		return
	}

	token, err := h.issuer.Generate(req.Username)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Login successful",
		"token":   token,
		"user": gin.H{
			"username": h.user,
			"role":     h.role,
		},
	})
}
