package config

import (
	"os"
	"time"
)

type Config struct {
	App      AppConfig
	Database DatabaseConfig
	Redis    RedisConfig
	JWT      JWTConfig
}

type AppConfig struct {
	Port           string
	NodeEnv        string
	LogLevel       string
	AllowedOrigins string
	AllowedHeaders string
	RBACServiceURL string
}

type DatabaseConfig struct {
	Host     string
	Port     string
	User     string
	Password string
	Name     string
}

type RedisConfig struct {
	Host string
	Port string
}

type JWTConfig struct {
	Secret             string
	AccessTokenExpiry  time.Duration
	RefreshTokenExpiry time.Duration
	ResetTokenExpiry   time.Duration
}

func Load() *Config {
	return &Config{
		App: AppConfig{
			Port:           getEnv("PORT", "8081"),
			NodeEnv:        getEnv("NODE_ENV", "development"),
			LogLevel:       getEnv("LOG_LEVEL", "info"),
			AllowedOrigins: getEnv("CORS_ALLOWED_ORIGINS", "*"),
			AllowedHeaders: getEnv("CORS_ALLOWED_HEADERS", "Content-Type,Authorization"),
			RBACServiceURL: getEnv("RBAC_SERVICE_URL", "http://rbac-service:8082"),
		},
		Database: DatabaseConfig{
			Host:     getEnv("DB_HOST", "localhost"),
			Port:     getEnv("DB_PORT", "5432"),
			User:     getEnv("DB_USER", "kang"),
			Password: getEnv("DB_PASSWORD", "kang_password"),
			Name:     getEnv("DB_NAME", "kang_db"),
		},
		Redis: RedisConfig{
			Host: getEnv("REDIS_HOST", "localhost"),
			Port: getEnv("REDIS_PORT", "6379"),
		},
		JWT: JWTConfig{
			Secret:             getEnv("JWT_SECRET", "secret"),
			AccessTokenExpiry:  time.Hour * 1,
			RefreshTokenExpiry: time.Hour * 24 * 7,
			ResetTokenExpiry:   time.Minute * 15,
		},
	}
}

func getEnv(key, fallback string) string {
	if value, exists := os.LookupEnv(key); exists {
		return value
	}
	return fallback
}

func (c *Config) IsDevelopment() bool {
	return c.App.NodeEnv == "development"
}

func (c *DatabaseConfig) DSN() string {
	return "host=" + c.Host + " user=" + c.User + " password=" + c.Password + " dbname=" + c.Name + " port=" + c.Port + " sslmode=disable TimeZone=Asia/Jakarta"
}

func (c *RedisConfig) Addr() string {
	return c.Host + ":" + c.Port
}
