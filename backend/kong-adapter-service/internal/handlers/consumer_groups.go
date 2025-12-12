package handlers

import (
	"kong-adapter-service/pkg/response"
	"net/http"

	"github.com/gin-gonic/gin"
)

// Consumer Groups (ACL)
// These handlers manage consumer groups (often used with ACL plugin)

// ListConsumerGroups retrieves all consumer groups.
// GET /api/v1/kong/consumer_groups
func (h *KongHandler) ListConsumerGroups(c *gin.Context) {
	resp, err := h.getKongClient(c).Get("/consumer_groups", nil)
	h.handleResponse(c, resp, err, "Consumer groups retrieved successfully")
}

// CreateConsumerGroup creates a new consumer group.
// POST /api/v1/kong/consumer_groups
func (h *KongHandler) CreateConsumerGroup(c *gin.Context) {
	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	resp, err := h.getKongClient(c).Post("/consumer_groups", body)
	h.handleResponse(c, resp, err, "Consumer group created successfully")
}

// GetConsumerGroup retrieves a specific consumer group.
// GET /api/v1/kong/consumer_groups/:id
func (h *KongHandler) GetConsumerGroup(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		response.Error(c, http.StatusBadRequest, "Consumer Group ID is required", nil)
		return
	}

	resp, err := h.getKongClient(c).Get("/consumer_groups/"+id, nil)
	h.handleResponse(c, resp, err, "Consumer group retrieved successfully")
}

// UpdateConsumerGroup updates a consumer group.
// PATCH /api/v1/kong/consumer_groups/:id
func (h *KongHandler) UpdateConsumerGroup(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		response.Error(c, http.StatusBadRequest, "Consumer Group ID is required", nil)
		return
	}

	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	resp, err := h.getKongClient(c).Patch("/consumer_groups/"+id, body)
	h.handleResponse(c, resp, err, "Consumer group updated successfully")
}

// DeleteConsumerGroup deletes a consumer group.
// DELETE /api/v1/kong/consumer_groups/:id
func (h *KongHandler) DeleteConsumerGroup(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		response.Error(c, http.StatusBadRequest, "Consumer Group ID is required", nil)
		return
	}

	resp, err := h.getKongClient(c).Delete("/consumer_groups/" + id)
	h.handleResponse(c, resp, err, "Consumer group deleted successfully")
}

// Consumer Group Members

// AddConsumerToGroup adds a consumer to a group.
// POST /api/v1/kong/consumer_groups/:id/consumers
func (h *KongHandler) AddConsumerToGroup(c *gin.Context) {
	groupID := c.Param("id")
	if groupID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer Group ID is required", nil)
		return
	}

	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	// Expecting body to contain "consumer_id" or similar, but Kong API usually takes consumer ID in path or body
	// For /consumer_groups/:id/consumers, we usually POST { "consumer": "consumer_id_or_username" }

	resp, err := h.getKongClient(c).Post("/consumer_groups/"+groupID+"/consumers", body)
	h.handleResponse(c, resp, err, "Consumer added to group successfully")
}

// RemoveConsumerFromGroup removes a consumer from a group.
// DELETE /api/v1/kong/consumer_groups/:id/consumers/:consumer_id
func (h *KongHandler) RemoveConsumerFromGroup(c *gin.Context) {
	groupID := c.Param("id")
	consumerID := c.Param("consumer_id")

	if groupID == "" || consumerID == "" {
		response.Error(c, http.StatusBadRequest, "Group ID and Consumer ID are required", nil)
		return
	}

	resp, err := h.getKongClient(c).Delete("/consumer_groups/" + groupID + "/consumers/" + consumerID)
	h.handleResponse(c, resp, err, "Consumer removed from group successfully")
}
