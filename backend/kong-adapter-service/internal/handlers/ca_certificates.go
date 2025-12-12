package handlers

import (
	"github.com/gin-gonic/gin"
)

// ListCACertificates retrieves all CA certificates
func (h *KongHandler) ListCACertificates(c *gin.Context) {
	resp, err := h.getKongClient(c).Get("/ca_certificates", nil)
	h.handleResponse(c, resp, err, "CA Certificates retrieved successfully")
}

// CreateCACertificate creates a new CA certificate
func (h *KongHandler) CreateCACertificate(c *gin.Context) {
	var cert map[string]interface{}
	if err := c.ShouldBindJSON(&cert); err != nil {
		h.handleResponse(c, nil, err, "")
		return
	}
	resp, err := h.getKongClient(c).Post("/ca_certificates", cert)
	h.handleResponse(c, resp, err, "CA Certificate created successfully")
}

// GetCACertificate retrieves a specific CA certificate
func (h *KongHandler) GetCACertificate(c *gin.Context) {
	id := c.Param("id")
	resp, err := h.getKongClient(c).Get("/ca_certificates/"+id, nil)
	h.handleResponse(c, resp, err, "CA Certificate retrieved successfully")
}

// UpdateCACertificate updates a specific CA certificate
func (h *KongHandler) UpdateCACertificate(c *gin.Context) {
	id := c.Param("id")
	var cert map[string]interface{}
	if err := c.ShouldBindJSON(&cert); err != nil {
		h.handleResponse(c, nil, err, "")
		return
	}
	resp, err := h.getKongClient(c).Patch("/ca_certificates/"+id, cert)
	h.handleResponse(c, resp, err, "CA Certificate updated successfully")
}

// DeleteCACertificate deletes a specific CA certificate
func (h *KongHandler) DeleteCACertificate(c *gin.Context) {
	id := c.Param("id")
	resp, err := h.getKongClient(c).Delete("/ca_certificates/" + id)
	h.handleResponse(c, resp, err, "CA Certificate deleted successfully")
}
