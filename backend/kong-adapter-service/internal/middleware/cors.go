package middleware

import (
	"kong-adapter-service/internal/config"
	"strings"

	"github.com/gin-gonic/gin"
)

func CORSMiddleware(cfg *config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		allowedOrigins := strings.Split(cfg.AllowedOrigins, ",")
		origin := c.Request.Header.Get("Origin")

		allow := false
		for _, o := range allowedOrigins {
			if o == "*" || o == origin {
				allow = true
				break
			}
		}

		if allow {
			c.Writer.Header().Set("Access-Control-Allow-Origin", origin)
			c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
			// Append dynamic Kong headers to the allowed headers from config
			allowedHeaders := cfg.AllowedHeaders
			if allowedHeaders != "" {
				allowedHeaders += ","
			}
			allowedHeaders += "X-Kong-Admin-URL,X-Kong-Admin-Token"
			c.Writer.Header().Set("Access-Control-Allow-Headers", allowedHeaders)
			c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE, PATCH")
		}

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}

		c.Next()
	}
}
