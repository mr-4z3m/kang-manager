package handlers

import (
	"encoding/json"
	"kong-adapter-service/internal/client"
	"kong-adapter-service/pkg/response"
	"net/http"

	"github.com/gin-gonic/gin"
)

// KongHandler handles HTTP requests and proxies them to Kong Admin API.
// It provides a thin wrapper around the Kong client with proper error handling.
type KongHandler struct {
	client client.KongClientInterface
}

// NewKongHandler creates a new KongHandler instance.
func NewKongHandler(client client.KongClientInterface) *KongHandler {
	return &KongHandler{client: client}
}

// getKongClient returns the appropriate Kong client based on the request context.
// If X-Kong-Admin-URL header is present, it returns a client configured for that URL.
// Otherwise, it returns the default client.
func (h *KongHandler) getKongClient(c *gin.Context) client.KongClientInterface {
	adminURL := c.GetHeader("X-Kong-Admin-URL")
	if adminURL != "" {
		return h.client.WithBaseURL(adminURL)
	}
	return h.client
}

// handleResponse processes Kong API responses and handles errors appropriately.
// It unmarshals JSON responses and returns appropriate HTTP status codes.
//
// Parameters:
//   - c: Gin context for HTTP response
//   - resp: Response from Kong Admin API
//   - err: Error from HTTP client (if any)
//   - successMsg: Message to return on success
func (h *KongHandler) handleResponse(c *gin.Context, resp client.KongResponse, err error, successMsg string) {
	// Handle HTTP client errors (network, timeout, etc.)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to communicate with Kong", err.Error())
		return
	}

	// Handle Kong API errors (4xx, 5xx responses)
	if resp.IsError() {
		var kongError map[string]interface{}
		if err := json.Unmarshal(resp.Body(), &kongError); err != nil {
			// If we can't parse Kong's error response, return generic error
			response.Error(c, resp.StatusCode(), "Kong API Error", "Failed to parse error response")
			return
		}
		response.Error(c, resp.StatusCode(), "Kong API Error", kongError)
		return
	}

	// Handle 204 No Content (common for Delete operations)
	if resp.StatusCode() == http.StatusNoContent {
		response.Success(c, successMsg, nil)
		return
	}

	// Parse successful response
	var result interface{}
	if err := json.Unmarshal(resp.Body(), &result); err != nil {
		// If we can't parse Kong's success response, return error
		response.Error(c, http.StatusInternalServerError, "Failed to parse Kong response", err.Error())
		return
	}

	response.Success(c, successMsg, result)
}
