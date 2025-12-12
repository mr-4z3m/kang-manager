package handlers

import (
	"github.com/gin-gonic/gin"
)

// ListVaults retrieves all vaults
func (h *KongHandler) ListVaults(c *gin.Context) {
	resp, err := h.getKongClient(c).Get("/vaults", nil)
	h.handleResponse(c, resp, err, "Vaults retrieved successfully")
}

// CreateVault creates a new vault
func (h *KongHandler) CreateVault(c *gin.Context) {
	var vault map[string]interface{}
	if err := c.ShouldBindJSON(&vault); err != nil {
		h.handleResponse(c, nil, err, "")
		return
	}
	resp, err := h.getKongClient(c).Post("/vaults", vault)
	h.handleResponse(c, resp, err, "Vault created successfully")
}

// GetVault retrieves a specific vault
func (h *KongHandler) GetVault(c *gin.Context) {
	id := c.Param("id")
	resp, err := h.getKongClient(c).Get("/vaults/"+id, nil)
	h.handleResponse(c, resp, err, "Vault retrieved successfully")
}

// UpdateVault updates a specific vault
func (h *KongHandler) UpdateVault(c *gin.Context) {
	id := c.Param("id")
	var vault map[string]interface{}
	if err := c.ShouldBindJSON(&vault); err != nil {
		h.handleResponse(c, nil, err, "")
		return
	}
	resp, err := h.getKongClient(c).Patch("/vaults/"+id, vault)
	h.handleResponse(c, resp, err, "Vault updated successfully")
}

// DeleteVault deletes a specific vault
func (h *KongHandler) DeleteVault(c *gin.Context) {
	id := c.Param("id")
	resp, err := h.getKongClient(c).Delete("/vaults/" + id)
	h.handleResponse(c, resp, err, "Vault deleted successfully")
}
