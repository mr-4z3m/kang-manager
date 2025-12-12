package handlers

import (
	"kong-adapter-service/pkg/response"
	"net/http"

	"github.com/gin-gonic/gin"
)

// Services Handlers
// These handlers manage Kong services (upstream APIs that Kong proxies to)

// ListServices retrieves all services from Kong.
// GET /api/v1/kong/services
func (h *KongHandler) ListServices(c *gin.Context) {
	resp, err := h.getKongClient(c).Get("/services", nil)
	h.handleResponse(c, resp, err, "Services retrieved successfully")
}

// CreateService creates a new service in Kong.
// POST /api/v1/kong/services
//
// Request body should contain service configuration (name, url, etc.)
func (h *KongHandler) CreateService(c *gin.Context) {
	var body map[string]interface{}

	// Validate request body
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	resp, err := h.getKongClient(c).Post("/services", body)
	h.handleResponse(c, resp, err, "Service created successfully")
}

// GetService retrieves a specific service by ID or name.
// GET /api/v1/kong/services/:id
func (h *KongHandler) GetService(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		response.Error(c, http.StatusBadRequest, "Service ID is required", nil)
		return
	}

	resp, err := h.getKongClient(c).Get("/services/"+id, nil)
	h.handleResponse(c, resp, err, "Service retrieved successfully")
}

// UpdateService updates an existing service.
// PATCH /api/v1/kong/services/:id
//
// Request body should contain fields to update
func (h *KongHandler) UpdateService(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		response.Error(c, http.StatusBadRequest, "Service ID is required", nil)
		return
	}

	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	resp, err := h.getKongClient(c).Patch("/services/"+id, body)
	h.handleResponse(c, resp, err, "Service updated successfully")
}

// DeleteService deletes a service.
// DELETE /api/v1/kong/services/:id
func (h *KongHandler) DeleteService(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		response.Error(c, http.StatusBadRequest, "Service ID is required", nil)
		return
	}

	resp, err := h.getKongClient(c).Delete("/services/" + id)
	h.handleResponse(c, resp, err, "Service deleted successfully")
}

// Routes Handlers
// These handlers manage Kong routes (request paths that map to services)

// ListRoutes retrieves all routes, optionally filtered by service ID.
// GET /api/v1/kong/routes
// GET /api/v1/kong/services/:id/routes
func (h *KongHandler) ListRoutes(c *gin.Context) {
	serviceID := c.Param("id")
	var path string

	if serviceID != "" {
		path = "/services/" + serviceID + "/routes"
	} else {
		path = "/routes"
	}

	resp, err := h.getKongClient(c).Get(path, nil)
	h.handleResponse(c, resp, err, "Routes retrieved successfully")
}

// CreateRoute creates a new route in Kong.
// POST /api/v1/kong/routes
// POST /api/v1/kong/services/:id/routes
//
// Request body should contain route configuration (paths, methods, etc.)
func (h *KongHandler) CreateRoute(c *gin.Context) {
	serviceID := c.Param("id")
	var path string

	if serviceID != "" {
		path = "/services/" + serviceID + "/routes"
	} else {
		path = "/routes"
	}

	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	resp, err := h.getKongClient(c).Post(path, body)
	h.handleResponse(c, resp, err, "Route created successfully")
}

// GetRoute retrieves a specific route by ID.
// GET /api/v1/kong/routes/:id
func (h *KongHandler) GetRoute(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		response.Error(c, http.StatusBadRequest, "Route ID is required", nil)
		return
	}

	resp, err := h.getKongClient(c).Get("/routes/"+id, nil)
	h.handleResponse(c, resp, err, "Route retrieved successfully")
}

// UpdateRoute updates an existing route.
// PATCH /api/v1/kong/routes/:id
func (h *KongHandler) UpdateRoute(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		response.Error(c, http.StatusBadRequest, "Route ID is required", nil)
		return
	}

	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	resp, err := h.getKongClient(c).Patch("/routes/"+id, body)
	h.handleResponse(c, resp, err, "Route updated successfully")
}

// DeleteRoute deletes a route.
// DELETE /api/v1/kong/routes/:id
func (h *KongHandler) DeleteRoute(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		response.Error(c, http.StatusBadRequest, "Route ID is required", nil)
		return
	}

	resp, err := h.getKongClient(c).Delete("/routes/" + id)
	h.handleResponse(c, resp, err, "Route deleted successfully")
}
