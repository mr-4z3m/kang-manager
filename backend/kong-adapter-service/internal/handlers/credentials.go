package handlers

import (
	"kong-adapter-service/pkg/response"
	"net/http"

	"github.com/gin-gonic/gin"
)

// Credentials Handlers
// These handlers manage consumer credentials (API Keys, Basic Auth, etc.)

// Key Auth

// ListKeyAuth retrieves all API keys for a consumer.
// GET /api/v1/kong/consumers/:id/key-auth
func (h *KongHandler) ListKeyAuth(c *gin.Context) {
	consumerID := c.Param("id")
	if consumerID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID is required", nil)
		return
	}

	resp, err := h.getKongClient(c).Get("/consumers/"+consumerID+"/key-auth", nil)
	h.handleResponse(c, resp, err, "API keys retrieved successfully")
}

// CreateKeyAuth creates a new API key for a consumer.
// POST /api/v1/kong/consumers/:id/key-auth
func (h *KongHandler) CreateKeyAuth(c *gin.Context) {
	consumerID := c.Param("id")
	if consumerID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID is required", nil)
		return
	}

	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		// Body is optional for key-auth (auto-generated key), so we don't return error if empty
		// But if invalid JSON, we should probably warn or ignore.
		// For simplicity, let's allow empty body.
		body = make(map[string]interface{})
	}

	resp, err := h.getKongClient(c).Post("/consumers/"+consumerID+"/key-auth", body)
	h.handleResponse(c, resp, err, "API key created successfully")
}

// DeleteKeyAuth deletes an API key.
// DELETE /api/v1/kong/consumers/:id/key-auth/:key_id
func (h *KongHandler) DeleteKeyAuth(c *gin.Context) {
	consumerID := c.Param("id")
	keyID := c.Param("key_id")

	if consumerID == "" || keyID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID and Key ID are required", nil)
		return
	}

	resp, err := h.getKongClient(c).Delete("/consumers/" + consumerID + "/key-auth/" + keyID)
	h.handleResponse(c, resp, err, "API key deleted successfully")
}

// GetKeyAuth retrieves a specific API key for a consumer.
// GET /api/v1/kong/consumers/:id/key-auth/:key_id
func (h *KongHandler) GetKeyAuth(c *gin.Context) {
	consumerID := c.Param("id")
	keyID := c.Param("key_id")

	if consumerID == "" || keyID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID and Key ID are required", nil)
		return
	}

	resp, err := h.getKongClient(c).Get("/consumers/"+consumerID+"/key-auth/"+keyID, nil)
	h.handleResponse(c, resp, err, "API key retrieved successfully")
}

// UpdateKeyAuth updates a specific API key for a consumer.
// PATCH /api/v1/kong/consumers/:id/key-auth/:key_id
func (h *KongHandler) UpdateKeyAuth(c *gin.Context) {
	consumerID := c.Param("id")
	keyID := c.Param("key_id")

	if consumerID == "" || keyID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID and Key ID are required", nil)
		return
	}

	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	resp, err := h.getKongClient(c).Patch("/consumers/"+consumerID+"/key-auth/"+keyID, body)
	h.handleResponse(c, resp, err, "API key updated successfully")
}

// Basic Auth

// ListBasicAuth retrieves all basic auth credentials for a consumer.
// GET /api/v1/kong/consumers/:id/basic-auth
func (h *KongHandler) ListBasicAuth(c *gin.Context) {
	consumerID := c.Param("id")
	if consumerID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID is required", nil)
		return
	}

	resp, err := h.getKongClient(c).Get("/consumers/"+consumerID+"/basic-auth", nil)
	h.handleResponse(c, resp, err, "Basic auth credentials retrieved successfully")
}

// CreateBasicAuth creates a new basic auth credential for a consumer.
// POST /api/v1/kong/consumers/:id/basic-auth
func (h *KongHandler) CreateBasicAuth(c *gin.Context) {
	consumerID := c.Param("id")
	if consumerID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID is required", nil)
		return
	}

	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	resp, err := h.getKongClient(c).Post("/consumers/"+consumerID+"/basic-auth", body)
	h.handleResponse(c, resp, err, "Basic auth credential created successfully")
}

// DeleteBasicAuth deletes a basic auth credential.
// DELETE /api/v1/kong/consumers/:id/basic-auth/:basic_auth_id
func (h *KongHandler) DeleteBasicAuth(c *gin.Context) {
	consumerID := c.Param("id")
	authID := c.Param("basic_auth_id")

	if consumerID == "" || authID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID and Basic Auth ID are required", nil)
		return
	}

	resp, err := h.getKongClient(c).Delete("/consumers/" + consumerID + "/basic-auth/" + authID)
	h.handleResponse(c, resp, err, "Basic auth credential deleted successfully")
}

// GetBasicAuth retrieves a specific basic auth credential for a consumer.
// GET /api/v1/kong/consumers/:id/basic-auth/:basic_auth_id
func (h *KongHandler) GetBasicAuth(c *gin.Context) {
	consumerID := c.Param("id")
	authID := c.Param("basic_auth_id")

	if consumerID == "" || authID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID and Basic Auth ID are required", nil)
		return
	}

	resp, err := h.getKongClient(c).Get("/consumers/"+consumerID+"/basic-auth/"+authID, nil)
	h.handleResponse(c, resp, err, "Basic auth credential retrieved successfully")
}

// UpdateBasicAuth updates a specific basic auth credential for a consumer.
// PATCH /api/v1/kong/consumers/:id/basic-auth/:basic_auth_id
func (h *KongHandler) UpdateBasicAuth(c *gin.Context) {
	consumerID := c.Param("id")
	authID := c.Param("basic_auth_id")

	if consumerID == "" || authID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID and Basic Auth ID are required", nil)
		return
	}

	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	resp, err := h.getKongClient(c).Patch("/consumers/"+consumerID+"/basic-auth/"+authID, body)
	h.handleResponse(c, resp, err, "Basic auth credential updated successfully")
}

// JWT

// ListJWT retrieves all JWT credentials for a consumer.
// GET /api/v1/kong/consumers/:id/jwt
func (h *KongHandler) ListJWT(c *gin.Context) {
	consumerID := c.Param("id")
	if consumerID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID is required", nil)
		return
	}

	resp, err := h.getKongClient(c).Get("/consumers/"+consumerID+"/jwt", nil)
	h.handleResponse(c, resp, err, "JWT credentials retrieved successfully")
}

// CreateJWT creates a new JWT credential for a consumer.
// POST /api/v1/kong/consumers/:id/jwt
func (h *KongHandler) CreateJWT(c *gin.Context) {
	consumerID := c.Param("id")
	if consumerID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID is required", nil)
		return
	}

	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		// Body is optional for JWT (auto-generated key/secret)
		body = make(map[string]interface{})
	}

	resp, err := h.getKongClient(c).Post("/consumers/"+consumerID+"/jwt", body)
	h.handleResponse(c, resp, err, "JWT credential created successfully")
}

// DeleteJWT deletes a JWT credential.
// DELETE /api/v1/kong/consumers/:id/jwt/:jwt_id
func (h *KongHandler) DeleteJWT(c *gin.Context) {
	consumerID := c.Param("id")
	jwtID := c.Param("jwt_id")

	if consumerID == "" || jwtID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID and JWT ID are required", nil)
		return
	}

	resp, err := h.getKongClient(c).Delete("/consumers/" + consumerID + "/jwt/" + jwtID)
	h.handleResponse(c, resp, err, "JWT credential deleted successfully")
}

// GetJWT retrieves a specific JWT credential for a consumer.
// GET /api/v1/kong/consumers/:id/jwt/:jwt_id
func (h *KongHandler) GetJWT(c *gin.Context) {
	consumerID := c.Param("id")
	jwtID := c.Param("jwt_id")

	if consumerID == "" || jwtID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID and JWT ID are required", nil)
		return
	}

	resp, err := h.getKongClient(c).Get("/consumers/"+consumerID+"/jwt/"+jwtID, nil)
	h.handleResponse(c, resp, err, "JWT credential retrieved successfully")
}

// UpdateJWT updates a specific JWT credential for a consumer.
// PATCH /api/v1/kong/consumers/:id/jwt/:jwt_id
func (h *KongHandler) UpdateJWT(c *gin.Context) {
	consumerID := c.Param("id")
	jwtID := c.Param("jwt_id")

	if consumerID == "" || jwtID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID and JWT ID are required", nil)
		return
	}

	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	resp, err := h.getKongClient(c).Patch("/consumers/"+consumerID+"/jwt/"+jwtID, body)
	h.handleResponse(c, resp, err, "JWT credential updated successfully")
}

// HMAC Auth

// ListHMAC retrieves all HMAC credentials for a consumer.
// GET /api/v1/kong/consumers/:id/hmac-auth
func (h *KongHandler) ListHMAC(c *gin.Context) {
	consumerID := c.Param("id")
	if consumerID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID is required", nil)
		return
	}

	resp, err := h.getKongClient(c).Get("/consumers/"+consumerID+"/hmac-auth", nil)
	h.handleResponse(c, resp, err, "HMAC credentials retrieved successfully")
}

// CreateHMAC creates a new HMAC credential for a consumer.
// POST /api/v1/kong/consumers/:id/hmac-auth
func (h *KongHandler) CreateHMAC(c *gin.Context) {
	consumerID := c.Param("id")
	if consumerID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID is required", nil)
		return
	}

	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	resp, err := h.getKongClient(c).Post("/consumers/"+consumerID+"/hmac-auth", body)
	h.handleResponse(c, resp, err, "HMAC credential created successfully")
}

// DeleteHMAC deletes an HMAC credential.
// DELETE /api/v1/kong/consumers/:id/hmac-auth/:hmac_id
func (h *KongHandler) DeleteHMAC(c *gin.Context) {
	consumerID := c.Param("id")
	hmacID := c.Param("hmac_id")

	if consumerID == "" || hmacID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID and HMAC ID are required", nil)
		return
	}

	resp, err := h.getKongClient(c).Delete("/consumers/" + consumerID + "/hmac-auth/" + hmacID)
	h.handleResponse(c, resp, err, "HMAC credential deleted successfully")
}

// GetHMAC retrieves a specific HMAC credential for a consumer.
// GET /api/v1/kong/consumers/:id/hmac-auth/:hmac_id
func (h *KongHandler) GetHMAC(c *gin.Context) {
	consumerID := c.Param("id")
	hmacID := c.Param("hmac_id")

	if consumerID == "" || hmacID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID and HMAC ID are required", nil)
		return
	}

	resp, err := h.getKongClient(c).Get("/consumers/"+consumerID+"/hmac-auth/"+hmacID, nil)
	h.handleResponse(c, resp, err, "HMAC credential retrieved successfully")
}

// UpdateHMAC updates a specific HMAC credential for a consumer.
// PATCH /api/v1/kong/consumers/:id/hmac-auth/:hmac_id
func (h *KongHandler) UpdateHMAC(c *gin.Context) {
	consumerID := c.Param("id")
	hmacID := c.Param("hmac_id")

	if consumerID == "" || hmacID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID and HMAC ID are required", nil)
		return
	}

	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	resp, err := h.getKongClient(c).Patch("/consumers/"+consumerID+"/hmac-auth/"+hmacID, body)
	h.handleResponse(c, resp, err, "HMAC credential updated successfully")
}

// ACLs

// ListConsumerAcls retrieves all ACLs for a consumer.
// GET /api/v1/kong/consumers/:id/acls
func (h *KongHandler) ListConsumerAcls(c *gin.Context) {
	consumerID := c.Param("id")
	if consumerID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID is required", nil)
		return
	}

	resp, err := h.getKongClient(c).Get("/consumers/"+consumerID+"/acls", nil)
	h.handleResponse(c, resp, err, "ACLs retrieved successfully")
}

// CreateConsumerAcl creates a new ACL for a consumer.
// POST /api/v1/kong/consumers/:id/acls
func (h *KongHandler) CreateConsumerAcl(c *gin.Context) {
	consumerID := c.Param("id")
	if consumerID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID is required", nil)
		return
	}

	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	resp, err := h.getKongClient(c).Post("/consumers/"+consumerID+"/acls", body)
	h.handleResponse(c, resp, err, "ACL created successfully")
}

// DeleteConsumerAcl deletes an ACL.
// DELETE /api/v1/kong/consumers/:id/acls/:acl_id
func (h *KongHandler) DeleteConsumerAcl(c *gin.Context) {
	consumerID := c.Param("id")
	aclID := c.Param("acl_id")

	if consumerID == "" || aclID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID and ACL ID are required", nil)
		return
	}

	resp, err := h.getKongClient(c).Delete("/consumers/" + consumerID + "/acls/" + aclID)
	h.handleResponse(c, resp, err, "ACL deleted successfully")
}

// GetConsumerAcl retrieves a specific ACL for a consumer.
// GET /api/v1/kong/consumers/:id/acls/:acl_id
func (h *KongHandler) GetConsumerAcl(c *gin.Context) {
	consumerID := c.Param("id")
	aclID := c.Param("acl_id")

	if consumerID == "" || aclID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID and ACL ID are required", nil)
		return
	}

	resp, err := h.getKongClient(c).Get("/consumers/"+consumerID+"/acls/"+aclID, nil)
	h.handleResponse(c, resp, err, "ACL retrieved successfully")
}

// UpdateConsumerAcl updates a specific ACL for a consumer.
// PATCH /api/v1/kong/consumers/:id/acls/:acl_id
func (h *KongHandler) UpdateConsumerAcl(c *gin.Context) {
	consumerID := c.Param("id")
	aclID := c.Param("acl_id")

	if consumerID == "" || aclID == "" {
		response.Error(c, http.StatusBadRequest, "Consumer ID and ACL ID are required", nil)
		return
	}

	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	resp, err := h.getKongClient(c).Patch("/consumers/"+consumerID+"/acls/"+aclID, body)
	h.handleResponse(c, resp, err, "ACL updated successfully")
}
