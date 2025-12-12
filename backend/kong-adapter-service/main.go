package main

import (
	"fmt"
	"kong-adapter-service/internal/client"
	"kong-adapter-service/internal/config"
	"kong-adapter-service/internal/database"
	"kong-adapter-service/internal/handlers"
	"kong-adapter-service/internal/middleware"
	"kong-adapter-service/pkg/logger"
	"kong-adapter-service/pkg/response"
	"time"

	"github.com/gin-gonic/gin"
)

func main() {
	// Initialize logger
	log := logger.New("kong-adapter-service")

	// Load configuration from environment
	cfg := config.Load()

	// Initialize Database
	database.Init(cfg, log)

	// Initialize Kong client
	kongClient := client.NewKongClient(cfg, log)

	// Initialize handlers
	h := handlers.NewKongHandler(kongClient)

	// Set Gin mode based on environment
	// In production/non-development, hide debug messages
	if cfg.Environment != "development" {
		gin.SetMode(gin.ReleaseMode)
	}

	// Setup Gin router
	r := gin.New()
	r.Use(gin.Recovery())

	// CORS Middleware
	r.Use(middleware.CORSMiddleware(cfg))

	// Structured Logging Middleware
	// Logs all requests with method, path, status, and duration
	r.Use(func(c *gin.Context) {
		start := time.Now()
		path := c.Request.URL.Path
		method := c.Request.Method

		// Process request
		c.Next()

		// Log after request is processed
		duration := time.Since(start)
		status := c.Writer.Status()

		log.InfoWithContext("Request processed", map[string]interface{}{
			"method":      method,
			"path":        path,
			"status":      status,
			"duration_ms": duration.Milliseconds(),
		})
	})

	// Health Check Endpoint
	r.GET("/health", func(c *gin.Context) {
		response.Success(c, "Kong Adapter Service is healthy", nil)
	})

	// API Routes
	api := r.Group("/api/v1/kong")
	{
		// Services - Manage Kong upstream services
		api.GET("/services", h.ListServices)
		api.POST("/services", h.CreateService)
		api.GET("/services/:id", h.GetService)
		api.PATCH("/services/:id", h.UpdateService)
		api.DELETE("/services/:id", h.DeleteService)

		// Routes
		api.GET("/services/:id/routes", h.ListRoutes)
		api.POST("/services/:id/routes", h.CreateRoute)
		api.GET("/routes", h.ListRoutes)
		api.POST("/routes", h.CreateRoute)
		api.GET("/routes/:id", h.GetRoute)
		api.PATCH("/routes/:id", h.UpdateRoute)
		api.DELETE("/routes/:id", h.DeleteRoute)

		// Plugins - Manage Kong plugins
		api.GET("/plugins", h.ListPlugins)
		api.POST("/plugins", h.CreatePlugin)
		api.GET("/plugins/:id", h.GetPlugin)
		api.PATCH("/plugins/:id", h.UpdatePlugin)
		api.DELETE("/plugins/:id", h.DeletePlugin)
		api.GET("/schemas/plugins/:name", h.GetPluginSchema)
		api.GET("/schemas/:entity", h.GetEntitySchema)

		// Consumers - Manage Kong consumers (API users)
		api.GET("/consumers", h.ListConsumers)
		api.POST("/consumers", h.CreateConsumer)
		api.GET("/consumers/:id", h.GetConsumer)
		api.PATCH("/consumers/:id", h.UpdateConsumer)
		api.DELETE("/consumers/:id", h.DeleteConsumer)

		// Certificates - Manage SSL/TLS certificates
		api.GET("/certificates", h.ListCertificates)
		api.POST("/certificates", h.CreateCertificate)
		api.DELETE("/certificates/:id", h.DeleteCertificate)

		// Upstreams - Manage load balancing upstreams
		api.GET("/upstreams", h.ListUpstreams)
		api.POST("/upstreams", h.CreateUpstream)
		api.GET("/upstreams/:id", h.GetUpstream)
		api.DELETE("/upstreams/:id", h.DeleteUpstream)

		// Targets - Manage upstream targets (backend servers)
		api.GET("/upstreams/:id/targets", h.ListTargets)
		api.POST("/upstreams/:id/targets", h.CreateTarget)
		api.DELETE("/upstreams/:id/targets/:target_id", h.DeleteTarget)

		// Credentials - Manage consumer credentials
		// Key Auth
		api.GET("/consumers/:id/key-auth", h.ListKeyAuth)
		api.POST("/consumers/:id/key-auth", h.CreateKeyAuth)
		api.GET("/consumers/:id/key-auth/:key_id", h.GetKeyAuth)
		api.PATCH("/consumers/:id/key-auth/:key_id", h.UpdateKeyAuth)
		api.DELETE("/consumers/:id/key-auth/:key_id", h.DeleteKeyAuth)

		// Basic Auth
		api.GET("/consumers/:id/basic-auth", h.ListBasicAuth)
		api.POST("/consumers/:id/basic-auth", h.CreateBasicAuth)
		api.GET("/consumers/:id/basic-auth/:basic_auth_id", h.GetBasicAuth)
		api.PATCH("/consumers/:id/basic-auth/:basic_auth_id", h.UpdateBasicAuth)
		api.DELETE("/consumers/:id/basic-auth/:basic_auth_id", h.DeleteBasicAuth)

		// JWT
		api.GET("/consumers/:id/jwt", h.ListJWT)
		api.POST("/consumers/:id/jwt", h.CreateJWT)
		api.GET("/consumers/:id/jwt/:jwt_id", h.GetJWT)
		api.PATCH("/consumers/:id/jwt/:jwt_id", h.UpdateJWT)
		api.DELETE("/consumers/:id/jwt/:jwt_id", h.DeleteJWT)

		// HMAC
		api.GET("/consumers/:id/hmac-auth", h.ListHMAC)
		api.POST("/consumers/:id/hmac-auth", h.CreateHMAC)
		api.GET("/consumers/:id/hmac-auth/:hmac_id", h.GetHMAC)
		api.PATCH("/consumers/:id/hmac-auth/:hmac_id", h.UpdateHMAC)
		api.DELETE("/consumers/:id/hmac-auth/:hmac_id", h.DeleteHMAC)

		// ACLs
		api.GET("/consumers/:id/acls", h.ListConsumerAcls)
		api.POST("/consumers/:id/acls", h.CreateConsumerAcl)
		api.GET("/consumers/:id/acls/:acl_id", h.GetConsumerAcl)
		api.PATCH("/consumers/:id/acls/:acl_id", h.UpdateConsumerAcl)
		api.DELETE("/consumers/:id/acls/:acl_id", h.DeleteConsumerAcl)

		// Consumer Groups (ACL)
		api.GET("/consumer_groups", h.ListConsumerGroups)
		api.POST("/consumer_groups", h.CreateConsumerGroup)
		api.GET("/consumer_groups/:id", h.GetConsumerGroup)
		api.PATCH("/consumer_groups/:id", h.UpdateConsumerGroup)
		api.DELETE("/consumer_groups/:id", h.DeleteConsumerGroup)

		// Consumer Group Members
		api.POST("/consumer_groups/:id/consumers", h.AddConsumerToGroup)
		api.DELETE("/consumer_groups/:id/consumers/:consumer_id", h.RemoveConsumerFromGroup)

		// SNIs
		api.GET("/snis", h.ListSNIs)
		api.POST("/snis", h.CreateSNI)
		api.GET("/snis/:id", h.GetSNI)
		api.PATCH("/snis/:id", h.UpdateSNI)
		api.DELETE("/snis/:id", h.DeleteSNI)

		// Vaults
		api.GET("/vaults", h.ListVaults)
		api.POST("/vaults", h.CreateVault)
		api.GET("/vaults/:id", h.GetVault)
		api.PATCH("/vaults/:id", h.UpdateVault)
		api.DELETE("/vaults/:id", h.DeleteVault)

		// Keys
		api.GET("/keys", h.ListKeys)
		api.POST("/keys", h.CreateKey)
		api.GET("/keys/:id", h.GetKey)
		api.PATCH("/keys/:id", h.UpdateKey)
		api.DELETE("/keys/:id", h.DeleteKey)

		// Key Sets
		api.GET("/key-sets", h.ListKeySets)
		api.POST("/key-sets", h.CreateKeySet)
		api.GET("/key-sets/:id", h.GetKeySet)
		api.PATCH("/key-sets/:id", h.UpdateKeySet)
		api.DELETE("/key-sets/:id", h.DeleteKeySet)

		// CA Certificates
		api.GET("/ca_certificates", h.ListCACertificates)
		api.POST("/ca_certificates", h.CreateCACertificate)
		api.GET("/ca_certificates/:id", h.GetCACertificate)
		api.PATCH("/ca_certificates/:id", h.UpdateCACertificate)
		api.DELETE("/ca_certificates/:id", h.DeleteCACertificate)

		// System Info
		api.GET("/node", h.GetNodeInfo)
		api.GET("/status", h.GetStatus)
		// Config
		api.GET("/config", h.GetConfig)

		// Connectors - Manage Kong Connectors
		api.GET("/connectors", h.ListConnectors)
		api.POST("/connectors", h.CreateConnector)
		api.DELETE("/connectors/:id", h.DeleteConnector)
	}

	// Start server on configured port
	log.Info(fmt.Sprintf("Kong Adapter Service listening on port %s", cfg.Port))

	if err := r.Run(":" + cfg.Port); err != nil {
		log.Error("Failed to start server", err)
	}
}
