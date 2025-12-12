package database

import (
	"context"
	"fmt"
	"time"

	"auth-service/internal/config"
	"auth-service/pkg/logger"

	"github.com/redis/go-redis/v9"
)

func InitRedis(cfg config.RedisConfig, log *logger.Logger) (*redis.Client, error) {
	addr := cfg.Addr()

	client := redis.NewClient(&redis.Options{
		Addr: addr,
		DB:   0,
	})

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := client.Ping(ctx).Result()
	if err != nil {
		return nil, fmt.Errorf("failed to connect to Redis: %w", err)
	}

	log.Info("Connected to Redis")
	return client, nil
}
