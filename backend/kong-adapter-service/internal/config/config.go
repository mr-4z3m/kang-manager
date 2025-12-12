package config

import (
	"os"
)

// Config holds all configuration for the Kong Adapter Service.
// It supports multiple authentication methods and TLS configuration.
type Config struct {
	KongAdminURL string // Kong Admin API base URL
	KongToken    string // Optional: For Kong Enterprise or RBAC protected Admin API
	KongUsername string // Optional: Basic Auth username
	KongPassword string // Optional: Basic Auth password
	SkipTLS      bool   // Skip TLS verification (for development only)
	Port           string // Server port (default: 8080)
	Environment    string // Environment: development, staging, production (default: production)
	AllowedOrigins string // CORS Allowed Origins
	AllowedHeaders string // CORS Allowed Headers
	PostgresUser     string
	PostgresPassword string
	PostgresDB       string
}

// Load reads configuration from environment variables.
// It provides sensible defaults for development.
func Load() *Config {
	return &Config{
		KongAdminURL: getEnv("KONG_ADMIN_URL", "http://localhost:8001"),
		KongToken:    os.Getenv("KONG_ADMIN_TOKEN"),
		KongUsername: os.Getenv("KONG_ADMIN_USERNAME"),
		KongPassword: os.Getenv("KONG_ADMIN_PASSWORD"),
		SkipTLS:      os.Getenv("KONG_SKIP_TLS") == "true",
		Port:           getEnv("PORT", "8080"),
		Environment:    getEnv("ENVIRONMENT", "production"),
		AllowedOrigins: getEnv("CORS_ALLOWED_ORIGINS", "*"),
		AllowedHeaders: getEnv("CORS_ALLOWED_HEADERS", "Content-Type,Authorization"),
		PostgresUser:     getEnv("POSTGRES_USER", "postgres"),
		PostgresPassword: getEnv("POSTGRES_PASSWORD", "postgres"),
		PostgresDB:       getEnv("POSTGRES_DB", "kang"),
	}
}

// getEnv retrieves an environment variable or returns a fallback value.
func getEnv(key, fallback string) string {
	if value, exists := os.LookupEnv(key); exists {
		return value
	}
	return fallback
}
