package middleware

import (
	"net/http"
	"sync"
	"time"

	"auth-service/pkg/response"

	"github.com/gin-gonic/gin"
)

type visitor struct {
	lastSeen time.Time
	count    int
}

type rateLimiter struct {
	visitors map[string]*visitor
	mu       sync.RWMutex
	limit    int
	window   time.Duration
}

func newRateLimiter(limit int, window time.Duration) *rateLimiter {
	rl := &rateLimiter{
		visitors: make(map[string]*visitor),
		limit:    limit,
		window:   window,
	}

	go rl.cleanupVisitors()
	return rl
}

func (rl *rateLimiter) cleanupVisitors() {
	for {
		time.Sleep(time.Minute)
		rl.mu.Lock()
		for ip, v := range rl.visitors {
			if time.Since(v.lastSeen) > rl.window {
				delete(rl.visitors, ip)
			}
		}
		rl.mu.Unlock()
	}
}

func (rl *rateLimiter) allow(ip string) bool {
	rl.mu.Lock()
	defer rl.mu.Unlock()

	v, exists := rl.visitors[ip]
	now := time.Now()

	if !exists {
		rl.visitors[ip] = &visitor{
			lastSeen: now,
			count:    1,
		}
		return true
	}

	if now.Sub(v.lastSeen) > rl.window {
		v.count = 1
		v.lastSeen = now
		return true
	}

	if v.count >= rl.limit {
		return false
	}

	v.count++
	v.lastSeen = now
	return true
}

var (
	loginLimiter    = newRateLimiter(5, time.Minute)
	registerLimiter = newRateLimiter(3, time.Minute)
)

func RateLimitLogin() gin.HandlerFunc {
	return func(c *gin.Context) {
		ip := c.ClientIP()
		if !loginLimiter.allow(ip) {
			response.Error(c, http.StatusTooManyRequests, "Too many login attempts, please try again later", nil)
			c.Abort()
			return
		}
		c.Next()
	}
}

func RateLimitRegister() gin.HandlerFunc {
	return func(c *gin.Context) {
		ip := c.ClientIP()
		if !registerLimiter.allow(ip) {
			response.Error(c, http.StatusTooManyRequests, "Too many registration attempts, please try again later", nil)
			c.Abort()
			return
		}
		c.Next()
	}
}
