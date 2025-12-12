package handlers_test

import (
	"bytes"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"auth-service/internal/dto"
	"auth-service/internal/handlers"
	"auth-service/internal/services"
	"auth-service/internal/services/mocks"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"
)

func setupRouter() (*gin.Engine, *mocks.MockAuthService) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	mockService := new(mocks.MockAuthService)
	handler := handlers.NewAuthHandler(mockService)

	r.POST("/register", handler.Register)
	r.POST("/login", handler.Login)

	return r, mockService
}

func TestRegisterHandler(t *testing.T) {
	t.Run("Success", func(t *testing.T) {
		r, mockService := setupRouter()
		reqBody := dto.RegisterRequest{
			Username: "testuser",
			Email:    "test@example.com",
			Password: "Password123!",
		}
		jsonBody, _ := json.Marshal(reqBody)

		expectedResp := &dto.UserResponse{
			ID:       "user-123",
			Username: "testuser",
			Email:    "test@example.com",
		}

		mockService.On("Register", reqBody).Return(expectedResp, nil)

		w := httptest.NewRecorder()
		req, _ := http.NewRequest("POST", "/register", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")

		r.ServeHTTP(w, req)

		assert.Equal(t, http.StatusOK, w.Code)
		mockService.AssertExpectations(t)
	})

	t.Run("BadRequest_InvalidInput", func(t *testing.T) {
		r, _ := setupRouter()
		reqBody := dto.RegisterRequest{
			Username: "", // Invalid
		}
		jsonBody, _ := json.Marshal(reqBody)

		w := httptest.NewRecorder()
		req, _ := http.NewRequest("POST", "/register", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")

		r.ServeHTTP(w, req)

		assert.Equal(t, http.StatusBadRequest, w.Code)
	})

	t.Run("Conflict_UserExists", func(t *testing.T) {
		r, mockService := setupRouter()
		reqBody := dto.RegisterRequest{
			Username: "existing",
			Email:    "test@example.com",
			Password: "Password123!",
		}
		jsonBody, _ := json.Marshal(reqBody)

		mockService.On("Register", reqBody).Return(nil, services.ErrUsernameExists)

		w := httptest.NewRecorder()
		req, _ := http.NewRequest("POST", "/register", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")

		r.ServeHTTP(w, req)

		assert.Equal(t, http.StatusConflict, w.Code)
	})
}

func TestLoginHandler(t *testing.T) {
	t.Run("Success", func(t *testing.T) {
		r, mockService := setupRouter()
		reqBody := dto.LoginRequest{
			Username: "testuser",
			Password: "Password123!",
		}
		jsonBody, _ := json.Marshal(reqBody)

		expectedResp := &dto.TokenResponse{
			AccessToken:  "access",
			RefreshToken: "refresh",
		}

		mockService.On("Login", reqBody).Return(expectedResp, nil)

		w := httptest.NewRecorder()
		req, _ := http.NewRequest("POST", "/login", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")

		r.ServeHTTP(w, req)

		assert.Equal(t, http.StatusOK, w.Code)
	})

	t.Run("Unauthorized_InvalidCredentials", func(t *testing.T) {
		r, mockService := setupRouter()
		reqBody := dto.LoginRequest{
			Username: "testuser",
			Password: "wrong",
		}
		jsonBody, _ := json.Marshal(reqBody)

		mockService.On("Login", reqBody).Return(nil, services.ErrInvalidCredentials)

		w := httptest.NewRecorder()
		req, _ := http.NewRequest("POST", "/login", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")

		r.ServeHTTP(w, req)

		assert.Equal(t, http.StatusUnauthorized, w.Code)
	})

	t.Run("InternalServerError", func(t *testing.T) {
		r, mockService := setupRouter()
		reqBody := dto.LoginRequest{
			Username: "testuser",
			Password: "Password123!",
		}
		jsonBody, _ := json.Marshal(reqBody)

		mockService.On("Login", mock.Anything).Return(nil, errors.New("db error"))

		w := httptest.NewRecorder()
		req, _ := http.NewRequest("POST", "/login", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")

		r.ServeHTTP(w, req)

		assert.Equal(t, http.StatusInternalServerError, w.Code)
	})
}
