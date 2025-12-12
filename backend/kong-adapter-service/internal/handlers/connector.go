package handlers

import (
	"kong-adapter-service/internal/database"
	"kong-adapter-service/internal/models"
	"kong-adapter-service/pkg/response"
	"net/http"

	"github.com/gin-gonic/gin"
)

// ListConnectors returns all configured connectors.
func (h *KongHandler) ListConnectors(c *gin.Context) {
	var connectors []models.KongConnector
	if result := database.DB.Find(&connectors); result.Error != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to fetch connectors", result.Error.Error())
		return
	}
	response.Success(c, "Connectors retrieved successfully", connectors)
}

// CreateConnector adds a new connector.
func (h *KongHandler) CreateConnector(c *gin.Context) {
	var input struct {
		Name     string `json:"name" binding:"required"`
		URL      string `json:"url" binding:"required"`
		ProxyURL string `json:"proxy_url"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid input", err.Error())
		return
	}

	connector := models.KongConnector{
		Name:     input.Name,
		URL:      input.URL,
		ProxyURL: input.ProxyURL,
	}

	if result := database.DB.Create(&connector); result.Error != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to create connector", result.Error.Error())
		return
	}

	response.Success(c, "Connector created successfully", connector)
}

// DeleteConnector removes a connector.
func (h *KongHandler) DeleteConnector(c *gin.Context) {
	id := c.Param("id")
	if result := database.DB.Where("id = ?", id).Delete(&models.KongConnector{}); result.Error != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to delete connector", result.Error.Error())
		return
	}
	response.Success(c, "Connector deleted successfully", nil)
}
