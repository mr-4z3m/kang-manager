package handlers

import (
	"github.com/gin-gonic/gin"
)

// --- Keys ---

// ListKeys retrieves all keys
func (h *KongHandler) ListKeys(c *gin.Context) {
	resp, err := h.getKongClient(c).Get("/keys", nil)
	h.handleResponse(c, resp, err, "Keys retrieved successfully")
}

// CreateKey creates a new key
func (h *KongHandler) CreateKey(c *gin.Context) {
	var key map[string]interface{}
	if err := c.ShouldBindJSON(&key); err != nil {
		h.handleResponse(c, nil, err, "")
		return
	}
	resp, err := h.getKongClient(c).Post("/keys", key)
	h.handleResponse(c, resp, err, "Key created successfully")
}

// GetKey retrieves a specific key
func (h *KongHandler) GetKey(c *gin.Context) {
	id := c.Param("id")
	resp, err := h.getKongClient(c).Get("/keys/"+id, nil)
	h.handleResponse(c, resp, err, "Key retrieved successfully")
}

// UpdateKey updates a specific key
func (h *KongHandler) UpdateKey(c *gin.Context) {
	id := c.Param("id")
	var key map[string]interface{}
	if err := c.ShouldBindJSON(&key); err != nil {
		h.handleResponse(c, nil, err, "")
		return
	}
	resp, err := h.getKongClient(c).Patch("/keys/"+id, key)
	h.handleResponse(c, resp, err, "Key updated successfully")
}

// DeleteKey deletes a specific key
func (h *KongHandler) DeleteKey(c *gin.Context) {
	id := c.Param("id")
	resp, err := h.getKongClient(c).Delete("/keys/" + id)
	h.handleResponse(c, resp, err, "Key deleted successfully")
}

// --- Key Sets ---

// ListKeySets retrieves all key sets
func (h *KongHandler) ListKeySets(c *gin.Context) {
	resp, err := h.getKongClient(c).Get("/key-sets", nil)
	h.handleResponse(c, resp, err, "Key Sets retrieved successfully")
}

// CreateKeySet creates a new key set
func (h *KongHandler) CreateKeySet(c *gin.Context) {
	var keySet map[string]interface{}
	if err := c.ShouldBindJSON(&keySet); err != nil {
		h.handleResponse(c, nil, err, "")
		return
	}
	resp, err := h.getKongClient(c).Post("/key-sets", keySet)
	h.handleResponse(c, resp, err, "Key Set created successfully")
}

// GetKeySet retrieves a specific key set
func (h *KongHandler) GetKeySet(c *gin.Context) {
	id := c.Param("id")
	resp, err := h.getKongClient(c).Get("/key-sets/"+id, nil)
	h.handleResponse(c, resp, err, "Key Set retrieved successfully")
}

// UpdateKeySet updates a specific key set
func (h *KongHandler) UpdateKeySet(c *gin.Context) {
	id := c.Param("id")
	var keySet map[string]interface{}
	if err := c.ShouldBindJSON(&keySet); err != nil {
		h.handleResponse(c, nil, err, "")
		return
	}
	resp, err := h.getKongClient(c).Patch("/key-sets/"+id, keySet)
	h.handleResponse(c, resp, err, "Key Set updated successfully")
}

// DeleteKeySet deletes a specific key set
func (h *KongHandler) DeleteKeySet(c *gin.Context) {
	id := c.Param("id")
	resp, err := h.getKongClient(c).Delete("/key-sets/" + id)
	h.handleResponse(c, resp, err, "Key Set deleted successfully")
}
