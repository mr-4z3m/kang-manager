package services

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"auth-service/internal/config"
	"auth-service/internal/dto"
	"auth-service/internal/models"
	"auth-service/internal/repository"
	"auth-service/internal/utils"
	"auth-service/pkg/logger"

	"github.com/golang-jwt/jwt/v5"
	"github.com/redis/go-redis/v9"
	"golang.org/x/crypto/bcrypt"
)

// AuthService defines the interface for authentication business logic
type AuthService interface {
	Register(req dto.RegisterRequest) (*dto.UserResponse, error)
	Login(req dto.LoginRequest) (*dto.TokenResponse, error)
	RefreshToken(req dto.RefreshTokenRequest) (*dto.TokenResponse, error)
	Logout(tokenString string) error
	GetProfile(userID string) (*dto.UserResponse, error)
	ForgotPassword(req dto.ForgotPasswordRequest) error
	ResetPassword(req dto.ResetPasswordRequest) error
	ListUsers() ([]dto.UserResponse, error)
	IsInitialized() (bool, error)
}

type authService struct {
	repo       repository.UserRepository
	redis      *redis.Client
	jwtManager utils.TokenGenerator
	config     *config.Config
	logger     *logger.Logger
}

// NewAuthService creates a new instance of AuthService
func NewAuthService(
	repo repository.UserRepository,
	redis *redis.Client,
	jwtManager utils.TokenGenerator,
	cfg *config.Config,
	log *logger.Logger,
) AuthService {
	return &authService{
		repo:       repo,
		redis:      redis,
		jwtManager: jwtManager,
		config:     cfg,
		logger:     log,
	}
}

func (s *authService) Register(req dto.RegisterRequest) (*dto.UserResponse, error) {
	req.Username = utils.SanitizeUsername(req.Username)
	req.Email = utils.SanitizeEmail(req.Email)

	if !utils.ValidateEmail(req.Email) {
		return nil, ErrEmailExists
	}

	if err := utils.ValidatePassword(req.Password); err != nil {
		return nil, err
	}

	if _, err := s.repo.FindByUsername(req.Username); err == nil {
		return nil, ErrUsernameExists
	}

	if _, err := s.repo.FindByEmail(req.Email); err == nil {
		return nil, ErrEmailExists
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	user := &models.User{
		Username: req.Username,
		Email:    req.Email,
		Password: string(hashedPassword),
	}

	if err := s.repo.Create(user); err != nil {
		return nil, err
	}

	s.logger.InfoWithContext("User registered", map[string]interface{}{
		"username": user.Username,
		"email":    user.Email,
	})

	return &dto.UserResponse{
		ID:        user.ID,
		Username:  user.Username,
		Email:     user.Email,
		CreatedAt: user.CreatedAt,
	}, nil
}

func (s *authService) Login(req dto.LoginRequest) (*dto.TokenResponse, error) {
	req.Username = strings.TrimSpace(req.Username)

	user, err := s.repo.FindByUsername(req.Username)
	if err != nil {
		s.logger.InfoWithContext("Login failed: user not found", map[string]interface{}{
			"username": req.Username,
		})
		return nil, ErrInvalidCredentials
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.Password)); err != nil {
		s.logger.InfoWithContext("Login failed: invalid password", map[string]interface{}{
			"username": req.Username,
		})
		return nil, ErrInvalidCredentials
	}

	roles, err := s.fetchUserRoles(user.ID)
	if err != nil {
		// Log error but proceed with empty roles to allow login
		s.logger.Error("Failed to fetch roles during login", err)
		roles = []string{}
	}

	accessToken, refreshToken, err := s.jwtManager.GenerateToken(user.ID, roles)
	if err != nil {
		return nil, err
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	key := fmt.Sprintf("refresh_token:%s", user.ID)
	err = s.redis.Set(ctx, key, refreshToken, s.config.JWT.RefreshTokenExpiry).Err()
	if err != nil {
		return nil, err
	}

	s.logger.InfoWithContext("Login successful", map[string]interface{}{
		"username": user.Username,
		"user_id":  user.ID,
	})

	return &dto.TokenResponse{
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
		ExpiresIn:    int(s.config.JWT.AccessTokenExpiry.Seconds()),
	}, nil
}

func (s *authService) RefreshToken(req dto.RefreshTokenRequest) (*dto.TokenResponse, error) {
	token, err := s.jwtManager.ValidateToken(req.RefreshToken)
	if err != nil || !token.Valid {
		s.logger.InfoWithContext("Token refresh failed: invalid token", nil)
		return nil, ErrInvalidRefreshToken
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return nil, ErrInvalidTokenClaims
	}

	userID, ok := claims["user_id"].(string)
	if !ok {
		return nil, ErrInvalidTokenClaims
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	key := fmt.Sprintf("refresh_token:%s", userID)
	storedToken, err := s.redis.Get(ctx, key).Result()
	if err != nil || storedToken != req.RefreshToken {
		s.logger.InfoWithContext("Token refresh failed: token mismatch or not found", map[string]interface{}{
			"user_id": userID,
		})
		return nil, ErrInvalidRefreshToken
	}

	roles, err := s.fetchUserRoles(userID)
	if err != nil {
		s.logger.Error("Failed to fetch roles during refresh", err)
		roles = []string{}
	}

	accessToken, newRefreshToken, err := s.jwtManager.GenerateToken(userID, roles)
	if err != nil {
		return nil, err
	}

	err = s.redis.Set(ctx, key, newRefreshToken, s.config.JWT.RefreshTokenExpiry).Err()
	if err != nil {
		return nil, err
	}

	s.logger.InfoWithContext("Token refresh successful", map[string]interface{}{
		"user_id": userID,
	})

	return &dto.TokenResponse{
		AccessToken:  accessToken,
		RefreshToken: newRefreshToken,
		ExpiresIn:    int(s.config.JWT.AccessTokenExpiry.Seconds()),
	}, nil
}

func (s *authService) Logout(tokenString string) error {
	expiry, err := s.jwtManager.GetTokenExpiry(tokenString)
	if err != nil {
		return err
	}

	ttl := time.Until(expiry)
	if ttl <= 0 {
		return nil
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	key := fmt.Sprintf("blacklist:%s", tokenString)
	err = s.redis.Set(ctx, key, "true", ttl).Err()
	if err == nil {
		s.logger.InfoWithContext("Logout successful", nil)
	}
	return err
}

func (s *authService) GetProfile(userID string) (*dto.UserResponse, error) {
	user, err := s.repo.FindByID(userID)
	if err != nil {
		return nil, ErrUserNotFound
	}

	return &dto.UserResponse{
		ID:        user.ID,
		Username:  user.Username,
		Email:     user.Email,
		CreatedAt: user.CreatedAt,
	}, nil
}

func (s *authService) ForgotPassword(req dto.ForgotPasswordRequest) error {
	email := utils.SanitizeEmail(req.Email)

	user, err := s.repo.FindByEmail(email)
	if err != nil {
		s.logger.InfoWithContext("Forgot password: email not found", map[string]interface{}{
			"email": email,
		})
		return nil
	}

	// For reset token, we can use a shorter expiry from config
	// But GenerateToken uses standard expiry.
	// Let's just use GenerateToken for now, or create a specific one.
	// Using GenerateToken returns access/refresh, we just need a string.
	// Let's use the access token as the reset token for simplicity, or add a method to JWTManager.
	// For now, reusing GenerateToken as in original code.
	// For reset token, we don't need roles
	resetToken, _, err := s.jwtManager.GenerateToken(user.ID, []string{})
	if err != nil {
		return err
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	key := fmt.Sprintf("password_reset:%s", user.ID)
	err = s.redis.Set(ctx, key, resetToken, s.config.JWT.ResetTokenExpiry).Err()
	if err != nil {
		return err
	}

	s.logger.InfoWithContext("Forgot password request", map[string]interface{}{
		"email":   email,
		"user_id": user.ID,
	})

	return nil
}

func (s *authService) ResetPassword(req dto.ResetPasswordRequest) error {
	if err := utils.ValidatePassword(req.NewPassword); err != nil {
		return err
	}

	token, err := s.jwtManager.ValidateToken(req.Token)
	if err != nil || !token.Valid {
		s.logger.InfoWithContext("Reset password failed: invalid token", nil)
		return ErrInvalidRefreshToken
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return ErrInvalidTokenClaims
	}

	userID, ok := claims["user_id"].(string)
	if !ok {
		return ErrInvalidTokenClaims
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	key := fmt.Sprintf("password_reset:%s", userID)
	storedToken, err := s.redis.Get(ctx, key).Result()
	if err != nil || storedToken != req.Token {
		s.logger.InfoWithContext("Reset password failed: token mismatch or not found", map[string]interface{}{
			"user_id": userID,
		})
		return ErrInvalidRefreshToken
	}

	user, err := s.repo.FindByID(userID)
	if err != nil {
		return ErrUserNotFound
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.NewPassword), bcrypt.DefaultCost)
	if err != nil {
		return err
	}

	user.Password = string(hashedPassword)
	if err := s.repo.Update(user); err != nil {
		return err
	}

	s.redis.Del(ctx, key)

	s.logger.InfoWithContext("Password reset successful", map[string]interface{}{
		"user_id": user.ID,
		"email":   user.Email,
	})

	return nil
}

func (s *authService) ListUsers() ([]dto.UserResponse, error) {
	users, err := s.repo.FindAll()
	if err != nil {
		return nil, err
	}

	var userResponses []dto.UserResponse
	for _, user := range users {
		userResponses = append(userResponses, dto.UserResponse{
			ID:        user.ID,
			Username:  user.Username,
			Email:     user.Email,
			CreatedAt: user.CreatedAt,
		})
	}

	return userResponses, nil
}

func (s *authService) IsInitialized() (bool, error) {
	count, err := s.repo.Count()
	if err != nil {
		return false, err
	}
	return count > 0, nil
}

func (s *authService) fetchUserRoles(userID string) ([]string, error) {
	url := fmt.Sprintf("%s/api/v1/rbac/users/%s/permissions", s.config.App.RBACServiceURL, userID)
	resp, err := http.Get(url)
	if err != nil {
		s.logger.Error("Failed to fetch user roles from RBAC service", err)
		return []string{}, nil
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		s.logger.Error(fmt.Sprintf("RBAC service returned status: %d", resp.StatusCode), nil)
		return []string{}, nil
	}

	var result struct {
		Data struct {
			Roles []string `json:"roles"`
		} `json:"data"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		s.logger.Error("Failed to decode RBAC response", err)
		return []string{}, nil
	}

	return result.Data.Roles, nil
}
