package handlers

import (
	"kong-adapter-service/pkg/response"
	"net/http"

	"github.com/gin-gonic/gin"
)

// SNIs (Server Name Indication)
// These handlers manage SNIs for SSL certificates

// ListSNIs retrieves all SNIs.
// GET /api/v1/kong/snis
func (h *KongHandler) ListSNIs(c *gin.Context) {
	resp, err := h.getKongClient(c).Get("/snis", nil)
	h.handleResponse(c, resp, err, "SNIs retrieved successfully")
}

// CreateSNI creates a new SNI.
// POST /api/v1/kong/snis
func (h *KongHandler) CreateSNI(c *gin.Context) {
	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	resp, err := h.getKongClient(c).Post("/snis", body)
	h.handleResponse(c, resp, err, "SNI created successfully")
}

// GetSNI retrieves a specific SNI.
// GET /api/v1/kong/snis/:id
func (h *KongHandler) GetSNI(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		response.Error(c, http.StatusBadRequest, "SNI ID is required", nil)
		return
	}

	resp, err := h.getKongClient(c).Get("/snis/"+id, nil)
	h.handleResponse(c, resp, err, "SNI retrieved successfully")
}

// UpdateSNI updates an SNI.
// PATCH /api/v1/kong/snis/:id
func (h *KongHandler) UpdateSNI(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		response.Error(c, http.StatusBadRequest, "SNI ID is required", nil)
		return
	}

	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	resp, err := h.getKongClient(c).Patch("/snis/"+id, body)
	h.handleResponse(c, resp, err, "SNI updated successfully")
}

// DeleteSNI deletes an SNI.
// DELETE /api/v1/kong/snis/:id
func (h *KongHandler) DeleteSNI(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		response.Error(c, http.StatusBadRequest, "SNI ID is required", nil)
		return
	}

	resp, err := h.getKongClient(c).Delete("/snis/" + id)
	h.handleResponse(c, resp, err, "SNI deleted successfully")
}
