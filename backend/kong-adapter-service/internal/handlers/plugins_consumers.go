package handlers

import (
	"kong-adapter-service/pkg/response"
	"net/http"

	"github.com/gin-gonic/gin"
)

// Plugins
func (h *KongHandler) ListPlugins(c *gin.Context) {
	resp, err := h.getKongClient(c).Get("/plugins", nil)
	h.handleResponse(c, resp, err, "Plugins retrieved")
}

func (h *KongHandler) CreatePlugin(c *gin.Context) {
	var body map[string]interface{}
	if err := c.BindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}
	resp, err := h.getKongClient(c).Post("/plugins", body)
	h.handleResponse(c, resp, err, "Plugin enabled")
}

func (h *KongHandler) GetPlugin(c *gin.Context) {
	id := c.Param("id")
	resp, err := h.getKongClient(c).Get("/plugins/"+id, nil)
	h.handleResponse(c, resp, err, "Plugin retrieved")
}

func (h *KongHandler) UpdatePlugin(c *gin.Context) {
	id := c.Param("id")
	var body map[string]interface{}
	if err := c.BindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}
	resp, err := h.getKongClient(c).Patch("/plugins/"+id, body)
	h.handleResponse(c, resp, err, "Plugin updated")
}

func (h *KongHandler) DeletePlugin(c *gin.Context) {
	id := c.Param("id")
	resp, err := h.getKongClient(c).Delete("/plugins/" + id)
	h.handleResponse(c, resp, err, "Plugin disabled")
}

func (h *KongHandler) GetPluginSchema(c *gin.Context) {
	name := c.Param("name")
	resp, err := h.getKongClient(c).Get("/schemas/plugins/"+name, nil)
	h.handleResponse(c, resp, err, "Plugin schema retrieved")
}

func (h *KongHandler) GetEntitySchema(c *gin.Context) {
	entity := c.Param("entity")
	resp, err := h.getKongClient(c).Get("/schemas/"+entity, nil)
	h.handleResponse(c, resp, err, "Entity schema retrieved")
}

// Consumers
func (h *KongHandler) ListConsumers(c *gin.Context) {
	resp, err := h.getKongClient(c).Get("/consumers", nil)
	h.handleResponse(c, resp, err, "Consumers retrieved")
}

func (h *KongHandler) CreateConsumer(c *gin.Context) {
	var body map[string]interface{}
	if err := c.BindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}
	resp, err := h.getKongClient(c).Post("/consumers", body)
	h.handleResponse(c, resp, err, "Consumer created")
}

func (h *KongHandler) GetConsumer(c *gin.Context) {
	id := c.Param("id")
	resp, err := h.getKongClient(c).Get("/consumers/"+id, nil)
	h.handleResponse(c, resp, err, "Consumer retrieved")
}

func (h *KongHandler) UpdateConsumer(c *gin.Context) {
	id := c.Param("id")
	var body map[string]interface{}
	if err := c.BindJSON(&body); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}
	resp, err := h.getKongClient(c).Patch("/consumers/"+id, body)
	h.handleResponse(c, resp, err, "Consumer updated")
}

func (h *KongHandler) DeleteConsumer(c *gin.Context) {
	id := c.Param("id")
	resp, err := h.getKongClient(c).Delete("/consumers/" + id)
	h.handleResponse(c, resp, err, "Consumer deleted")
}
