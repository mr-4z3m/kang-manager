package handlers

import (
	"errors"
	"net/http"

	"auth-service/internal/dto"
	"auth-service/internal/services"
	"auth-service/pkg/response"

	"github.com/gin-gonic/gin"
)

// AuthHandler holds dependencies for authentication handlers.
type AuthHandler struct {
	service services.AuthService
}

// NewAuthHandler creates a new instance of AuthHandler.
func NewAuthHandler(service services.AuthService) *AuthHandler {
	return &AuthHandler{service: service}
}

// Register
func (h *AuthHandler) Register(c *gin.Context) {
	var req dto.RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid input", nil)
		return
	}

	userResp, err := h.service.Register(req)
	if err != nil {
		if errors.Is(err, services.ErrUsernameExists) || errors.Is(err, services.ErrEmailExists) {
			response.Error(c, http.StatusConflict, err.Error(), nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "Registration failed", nil)
		return
	}

	response.Success(c, "User registered successfully", userResp)
}

// Login
func (h *AuthHandler) Login(c *gin.Context) {
	var req dto.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid input", nil)
		return
	}

	tokenResp, err := h.service.Login(req)
	if err != nil {
		if errors.Is(err, services.ErrInvalidCredentials) {
			response.Error(c, http.StatusUnauthorized, "Invalid credentials", nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "Login failed", nil)
		return
	}

	response.Success(c, "Login successful", tokenResp)
}

// Me
func (h *AuthHandler) Me(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Unauthorized", nil)
		return
	}

	userIDStr, ok := userID.(string)
	if !ok {
		response.Error(c, http.StatusInternalServerError, "Invalid user context", nil)
		return
	}

	userResp, err := h.service.GetProfile(userIDStr)
	if err != nil {
		if errors.Is(err, services.ErrUserNotFound) {
			response.Error(c, http.StatusNotFound, "User not found", nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to get profile", nil)
		return
	}

	response.Success(c, "User profile retrieved", userResp)
}

// RefreshToken
func (h *AuthHandler) RefreshToken(c *gin.Context) {
	var req dto.RefreshTokenRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid input", nil)
		return
	}

	tokenResp, err := h.service.RefreshToken(req)
	if err != nil {
		if errors.Is(err, services.ErrInvalidRefreshToken) || errors.Is(err, services.ErrInvalidTokenClaims) {
			response.Error(c, http.StatusUnauthorized, "Invalid or expired refresh token", nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "Token refresh failed", nil)
		return
	}

	response.Success(c, "Token refreshed", tokenResp)
}

// Logout
func (h *AuthHandler) Logout(c *gin.Context) {
	tokenString := c.GetHeader("Authorization")
	if tokenString == "" {
		response.Error(c, http.StatusBadRequest, "Authorization header required", nil)
		return
	}

	if len(tokenString) > 7 && tokenString[:7] == "Bearer " {
		tokenString = tokenString[7:]
	}

	if err := h.service.Logout(tokenString); err != nil {
		response.Error(c, http.StatusInternalServerError, "Logout failed", nil)
		return
	}

	response.Success(c, "Logged out successfully", nil)
}

func (h *AuthHandler) ForgotPassword(c *gin.Context) {
	var req dto.ForgotPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid input", nil)
		return
	}

	if err := h.service.ForgotPassword(req); err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to process request", nil)
		return
	}

	response.Success(c, "If the email exists, a reset link has been sent.", nil)
}

func (h *AuthHandler) ResetPassword(c *gin.Context) {
	var req dto.ResetPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid input", nil)
		return
	}

	if err := h.service.ResetPassword(req); err != nil {
		if errors.Is(err, services.ErrInvalidRefreshToken) {
			response.Error(c, http.StatusBadRequest, "Invalid or expired reset token", nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to reset password", nil)
		return
	}

	response.Success(c, "Password has been reset successfully", nil)
}

func (h *AuthHandler) ListUsers(c *gin.Context) {
	users, err := h.service.ListUsers()
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to list users", nil)
		return
	}

	response.Success(c, "Users retrieved successfully", users)
}

func (h *AuthHandler) InitCheck(c *gin.Context) {
	initialized, err := h.service.IsInitialized()
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to check initialization status", nil)
		return
	}

	response.Success(c, "Initialization status retrieved", gin.H{
		"initialized": initialized,
	})
}
