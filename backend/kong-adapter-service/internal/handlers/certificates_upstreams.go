package handlers

import (
	"kong-adapter-service/pkg/response"
	"net/http"

	"github.com/gin-gonic/gin"
)

// Certificates
func (h *KongHandler) ListCertificates(c *gin.Context) {
	resp, err := h.getKongClient(c).Get("/certificates", nil)
	h.handleResponse(c, resp, err, "Certificates retrieved")
}

func (h *KongHandler) CreateCertificate(c *gin.Context) {
	var body map[string]interface{}
	if err := c.BindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}
	resp, err := h.getKongClient(c).Post("/certificates", body)
	h.handleResponse(c, resp, err, "Certificate uploaded")
}

func (h *KongHandler) DeleteCertificate(c *gin.Context) {
	id := c.Param("id")
	resp, err := h.getKongClient(c).Delete("/certificates/" + id)
	h.handleResponse(c, resp, err, "Certificate deleted")
}

// Upstreams
func (h *KongHandler) ListUpstreams(c *gin.Context) {
	resp, err := h.getKongClient(c).Get("/upstreams", nil)
	h.handleResponse(c, resp, err, "Upstreams retrieved")
}

func (h *KongHandler) CreateUpstream(c *gin.Context) {
	var body map[string]interface{}
	if err := c.BindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}
	resp, err := h.getKongClient(c).Post("/upstreams", body)
	h.handleResponse(c, resp, err, "Upstream created")
}

func (h *KongHandler) GetUpstream(c *gin.Context) {
	id := c.Param("id")
	resp, err := h.getKongClient(c).Get("/upstreams/"+id, nil)
	h.handleResponse(c, resp, err, "Upstream retrieved")
}

func (h *KongHandler) DeleteUpstream(c *gin.Context) {
	id := c.Param("id")
	resp, err := h.getKongClient(c).Delete("/upstreams/" + id)
	h.handleResponse(c, resp, err, "Upstream deleted")
}

// Targets
func (h *KongHandler) ListTargets(c *gin.Context) {
	upstreamID := c.Param("id")
	resp, err := h.getKongClient(c).Get("/upstreams/"+upstreamID+"/targets", nil)
	h.handleResponse(c, resp, err, "Targets retrieved")
}

func (h *KongHandler) CreateTarget(c *gin.Context) {
	upstreamID := c.Param("id")
	var body map[string]interface{}
	if err := c.BindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}
	resp, err := h.getKongClient(c).Post("/upstreams/"+upstreamID+"/targets", body)
	h.handleResponse(c, resp, err, "Target added")
}

func (h *KongHandler) DeleteTarget(c *gin.Context) {
	upstreamID := c.Param("id")
	targetID := c.Param("target_id")
	resp, err := h.getKongClient(c).Delete("/upstreams/" + upstreamID + "/targets/" + targetID)
	h.handleResponse(c, resp, err, "Target deleted")
}
