package main

import (
	"auth-service/internal/config"
	"auth-service/internal/database"
	"auth-service/internal/models"
	"auth-service/pkg/logger"
	"fmt"
	"os"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

func main() {
	// Load Configuration
	cfg := config.Load()

	// Initialize Logger
	log := logger.New("seed-admin")

	// Connect to Database
	db, err := database.Connect(cfg.Database, log)
	if err != nil {
		log.Error("Failed to connect to database", err)
		os.Exit(1)
	}

	username := "admin"
	email := "admin@kang.lab"
	password := "admin123"

	if len(os.Args) > 1 {
		password = os.Args[1]
	}

	// Check if user exists
	var existingUser models.User
	if err := db.Where("username = ?", username).First(&existingUser).Error; err == nil {
		log.Info("Admin user already exists")
		return
	} else if err != gorm.ErrRecordNotFound {
		log.Error("Failed to check existing user", err)
		os.Exit(1)
	}

	// Hash password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		log.Error("Failed to hash password", err)
		os.Exit(1)
	}

	// Create user
	adminUser := models.User{
		Username: username,
		Email:    email,
		Password: string(hashedPassword),
	}

	if err := db.Create(&adminUser).Error; err != nil {
		log.Error("Failed to create admin user", err)
		os.Exit(1)
	}

	fmt.Printf("Admin user created successfully.\nUsername: %s\nEmail: %s\nPassword: %s\n", username, email, password)
}
