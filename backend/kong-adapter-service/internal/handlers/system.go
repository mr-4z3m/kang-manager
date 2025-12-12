package handlers

import (
	"github.com/gin-gonic/gin"
)

// GetNodeInfo retrieves information about the Kong node
func (h *KongHandler) GetNodeInfo(c *gin.Context) {
	// Fetch the root endpoint "/" to get version and other info
	resp, err := h.getKongClient(c).Get("/", nil)
	h.handleResponse(c, resp, err, "Node Info retrieved successfully")
}

// GetStatus retrieves the status of the Kong node
func (h *KongHandler) GetStatus(c *gin.Context) {
	resp, err := h.getKongClient(c).Get("/status", nil)
	h.handleResponse(c, resp, err, "Status retrieved successfully")
}

// GetConfig retrieves the configuration of the Kong node
func (h *KongHandler) GetConfig(c *gin.Context) {
	resp, err := h.getKongClient(c).Get("/config", nil)
	h.handleResponse(c, resp, err, "Config retrieved successfully")
}
