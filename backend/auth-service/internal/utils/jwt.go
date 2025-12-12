package utils

import (
	"errors"
	"time"

	"auth-service/internal/config"

	"github.com/golang-jwt/jwt/v5"
)

type TokenGenerator interface {
	GenerateToken(userID string, roles []string) (string, string, error)
	ValidateToken(tokenString string) (*jwt.Token, error)
	GetTokenExpiry(tokenString string) (time.Time, error)
}

type JWTManager struct {
	config config.JWTConfig
}

func NewJWTManager(cfg config.JWTConfig) *JWTManager {
	return &JWTManager{config: cfg}
}

func (m *JWTManager) GenerateToken(userID string, roles []string) (string, string, error) {
	claims := jwt.MapClaims{
		"user_id": userID,
		"roles":   roles,
		"exp":     time.Now().Add(m.config.AccessTokenExpiry).Unix(),
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	accessToken, err := token.SignedString([]byte(m.config.Secret))
	if err != nil {
		return "", "", err
	}

	refreshClaims := jwt.MapClaims{
		"user_id": userID,
		"exp":     time.Now().Add(m.config.RefreshTokenExpiry).Unix(),
	}
	refreshToken := jwt.NewWithClaims(jwt.SigningMethodHS256, refreshClaims)
	refreshTokenString, err := refreshToken.SignedString([]byte(m.config.Secret))
	if err != nil {
		return "", "", err
	}

	return accessToken, refreshTokenString, nil
}

func (m *JWTManager) ValidateToken(tokenString string) (*jwt.Token, error) {
	return jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		return []byte(m.config.Secret), nil
	})
}

func (m *JWTManager) GetTokenExpiry(tokenString string) (time.Time, error) {
	token, err := m.ValidateToken(tokenString)
	if err != nil {
		return time.Time{}, err
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return time.Time{}, errors.New("invalid token claims")
	}

	exp, ok := claims["exp"].(float64)
	if !ok {
		return time.Time{}, errors.New("exp claim not found")
	}

	return time.Unix(int64(exp), 0), nil
}
