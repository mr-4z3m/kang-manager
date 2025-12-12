package middleware

import (
	"context"
	"fmt"
	"net/http"
	"strings"
	"time"

	"auth-service/internal/utils"
	"auth-service/pkg/response"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/redis/go-redis/v9"
)

func AuthMiddleware(redisClient *redis.Client, jwtManager *utils.JWTManager) gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			response.Error(c, http.StatusUnauthorized, "Authorization header required", nil)
			c.Abort()
			return
		}

		tokenString := strings.TrimPrefix(authHeader, "Bearer ")

		if redisClient != nil {
			ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
			defer cancel()

			blacklistKey := fmt.Sprintf("blacklist:%s", tokenString)
			val, err := redisClient.Get(ctx, blacklistKey).Result()
			if err == nil && val == "true" {
				response.Error(c, http.StatusUnauthorized, "Token has been revoked", nil)
				c.Abort()
				return
			}
		}

		token, err := jwtManager.ValidateToken(tokenString)
		if err != nil || !token.Valid {
			response.Error(c, http.StatusUnauthorized, "Invalid or expired token", nil)
			c.Abort()
			return
		}

		claims, ok := token.Claims.(jwt.MapClaims)
		if !ok {
			response.Error(c, http.StatusUnauthorized, "Invalid token claims", nil)
			c.Abort()
			return
		}

		c.Set("user_id", claims["user_id"])
		c.Next()
	}
}
