package database

import (
	"fmt"
	"kong-adapter-service/internal/config"
	"kong-adapter-service/internal/models"
	"kong-adapter-service/pkg/logger"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

// DB is the global database connection.
var DB *gorm.DB

// Init initializes the database connection and performs auto-migration.
func Init(cfg *config.Config, log *logger.Logger) {
	dsn := fmt.Sprintf("host=%s user=%s password=%s dbname=%s port=%s sslmode=disable TimeZone=UTC",
		"postgres", // Hostname from docker-compose
		cfg.PostgresUser,
		cfg.PostgresPassword,
		cfg.PostgresDB,
		"5432",
	)

	var err error
	DB, err = gorm.Open(postgres.Open(dsn), &gorm.Config{})
	if err != nil {
		log.Error("Failed to connect to database", err)
		// We might want to panic here or handle it gracefully depending on requirements.
		// For now, let's just log fatal.
		panic("failed to connect to database")
	}

	log.Info("Connected to database")

	// Auto Migrate
	err = DB.AutoMigrate(&models.KongConnector{})
	if err != nil {
		log.Error("Failed to migrate database", err)
		panic("failed to migrate database")
	}

	log.Info("Database migration completed")
}
