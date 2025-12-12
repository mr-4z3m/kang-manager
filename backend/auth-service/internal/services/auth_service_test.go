package services_test

import (
	"errors"
	"testing"
	"time"

	"auth-service/internal/config"
	"auth-service/internal/dto"
	"auth-service/internal/models"
	"auth-service/internal/repository/mocks"
	"auth-service/internal/services"
	utilsMocks "auth-service/internal/utils/mocks"
	"auth-service/pkg/logger"

	"github.com/go-redis/redismock/v9"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"
	"github.com/stretchr/testify/require"
	"golang.org/x/crypto/bcrypt"
)

func TestRegister(t *testing.T) {
	mockRepo := new(mocks.MockUserRepository)
	db, _ := redismock.NewClientMock()
	cfg := &config.Config{}
	log := logger.New("test")
	mockTokenGen := new(utilsMocks.MockTokenGenerator)

	service := services.NewAuthService(mockRepo, db, mockTokenGen, cfg, log)

	t.Run("Success", func(t *testing.T) {
		req := dto.RegisterRequest{
			Username: "testuser",
			Email:    "test@example.com",
			Password: "Password123!",
		}

		mockRepo.On("FindByUsername", "testuser").Return(nil, errors.New("not found"))
		mockRepo.On("FindByEmail", "test@example.com").Return(nil, errors.New("not found"))
		mockRepo.On("Create", mock.AnythingOfType("*models.User")).Return(nil)

		resp, err := service.Register(req)

		require.NoError(t, err)
		require.NotNil(t, resp)
		assert.Equal(t, "testuser", resp.Username)
		assert.Equal(t, "test@example.com", resp.Email)
		mockRepo.AssertExpectations(t)
	})

	t.Run("UsernameExists", func(t *testing.T) {
		req := dto.RegisterRequest{
			Username: "existinguser",
			Email:    "new@example.com",
			Password: "Password123!",
		}

		existingUser := &models.User{Username: "existinguser"}
		mockRepo.On("FindByUsername", "existinguser").Return(existingUser, nil)

		resp, err := service.Register(req)

		assert.Error(t, err)
		assert.Nil(t, resp)
		assert.Equal(t, services.ErrUsernameExists, err)
	})
}

func TestLogin(t *testing.T) {
	mockRepo := new(mocks.MockUserRepository)
	db, redisMock := redismock.NewClientMock()
	cfg := &config.Config{
		JWT: config.JWTConfig{
			AccessTokenExpiry:  time.Hour,
			RefreshTokenExpiry: time.Hour * 24,
			Secret:             "secret",
		},
	}
	log := logger.New("test")
	mockTokenGen := new(utilsMocks.MockTokenGenerator)

	service := services.NewAuthService(mockRepo, db, mockTokenGen, cfg, log)

	t.Run("Success", func(t *testing.T) {
		password := "password123"
		hashedPassword, _ := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)

		user := &models.User{
			ID:       "user-123",
			Username: "testuser",
			Password: string(hashedPassword),
		}

		req := dto.LoginRequest{
			Username: "testuser",
			Password: password,
		}

		mockRepo.On("FindByUsername", "testuser").Return(user, nil)

		// Mock Token Generation
		accessToken := "access-token"
		refreshToken := "refresh-token"
		mockTokenGen.On("GenerateToken", mock.AnythingOfType("string"), mock.AnythingOfType("[]string")).Return("access_token", "refresh_token", nil)

		// Expect Redis Set for refresh token with fixed value
		redisMock.ExpectSet("refresh_token:user-123", refreshToken, time.Hour*24).SetVal("OK")

		resp, err := service.Login(req)

		require.NoError(t, err)
		require.NotNil(t, resp)
		assert.Equal(t, accessToken, resp.AccessToken)
		assert.Equal(t, refreshToken, resp.RefreshToken)
		assert.NoError(t, redisMock.ExpectationsWereMet())
		mockTokenGen.AssertExpectations(t)
	})

	t.Run("InvalidCredentials", func(t *testing.T) {
		req := dto.LoginRequest{
			Username: "testuser",
			Password: "wrongpassword",
		}

		hashedPassword, _ := bcrypt.GenerateFromPassword([]byte("password123"), bcrypt.DefaultCost)
		user := &models.User{
			ID:       "user-123",
			Username: "testuser",
			Password: string(hashedPassword),
		}

		mockRepo.On("FindByUsername", "testuser").Return(user, nil)

		resp, err := service.Login(req)

		assert.Error(t, err)
		assert.Nil(t, resp)
		assert.Equal(t, services.ErrInvalidCredentials, err)
	})
}
