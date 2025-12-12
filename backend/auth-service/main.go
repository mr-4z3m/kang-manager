package main

import (
	"context"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"auth-service/internal/config"
	"auth-service/internal/database"
	"auth-service/internal/handlers"
	"auth-service/internal/middleware"
	"auth-service/internal/repository"
	"auth-service/internal/services"
	"auth-service/internal/utils"
	"auth-service/pkg/logger"
	"auth-service/pkg/response"

	"github.com/gin-gonic/gin"
)

func main() {
	// Load Configuration
	cfg := config.Load()

	// Initialize Logger
	log := logger.New("auth-service")

	// Set Gin Mode
	if !cfg.IsDevelopment() {
		gin.SetMode(gin.ReleaseMode)
	}

	// Connect to Database
	db, err := database.Connect(cfg.Database, log)
	if err != nil {
		log.Error("Failed to connect to database", err)
		os.Exit(1)
	}

	// Run Migrations
	if err := database.Migrate(db, log); err != nil {
		log.Error("Failed to run migrations", err)
		os.Exit(1)
	}

	// Initialize Dependencies
	redisClient, err := database.InitRedis(cfg.Redis, log)
	if err != nil {
		log.Error("Failed to connect to Redis", err)
		os.Exit(1)
	}

	jwtManager := utils.NewJWTManager(cfg.JWT)

	userRepo := repository.NewUserRepository(db)
	authService := services.NewAuthService(userRepo, redisClient, jwtManager, cfg, log)
	authHandler := handlers.NewAuthHandler(authService)

	r := gin.New()
	r.Use(gin.Recovery())

	// CORS Middleware
	r.Use(middleware.CORSMiddleware(cfg))

	// Custom Logging Middleware
	r.Use(func(c *gin.Context) {
		log.Info(c.Request.Method + " " + c.Request.URL.Path)
		c.Next()
	})

	// Health Check
	r.GET("/health", func(c *gin.Context) {
		response.Success(c, "Auth Service is healthy", nil)
	})

	// API Routes
	api := r.Group("/api/v1/auth")
	{
		api.GET("/init-check", authHandler.InitCheck)
		api.POST("/register", middleware.RateLimitRegister(), authHandler.Register)
		api.POST("/login", middleware.RateLimitLogin(), authHandler.Login)
		api.POST("/refresh", authHandler.RefreshToken)
		api.POST("/logout", authHandler.Logout)
		api.POST("/password/forgot", authHandler.ForgotPassword)
		api.POST("/password/reset", authHandler.ResetPassword)

		// Protected Routes
		protected := api.Group("/")
		protected.Use(middleware.AuthMiddleware(redisClient, jwtManager))
		{
			protected.GET("/me", authHandler.Me)
			protected.GET("/users", authHandler.ListUsers)
		}
	}

	srv := &http.Server{
		Addr:    ":" + cfg.App.Port,
		Handler: r,
	}

	// Run server in a goroutine so that it doesn't block
	go func() {
		log.Info("Auth Service listening on port " + cfg.App.Port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Error("Failed to start server", err)
			os.Exit(1)
		}
	}()

	// Wait for interrupt signal to gracefully shutdown the server with
	// a timeout of 5 seconds.
	quit := make(chan os.Signal, 1)
	// kill (no param) default send syscall.SIGTERM
	// kill -2 is syscall.SIGINT
	// kill -9 is syscall.SIGKILL but can't be caught, so don't need to add it
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	log.Info("Shutting down server...")

	// The context is used to inform the server it has 5 seconds to finish
	// the request it is currently handling
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := srv.Shutdown(ctx); err != nil {
		log.Error("Server forced to shutdown", err)
	}

	log.Info("Server exiting")
}
