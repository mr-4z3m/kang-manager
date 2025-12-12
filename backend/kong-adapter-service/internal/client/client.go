package client

import (
	"crypto/tls"
	"kong-adapter-service/internal/config"
	"kong-adapter-service/pkg/logger"
	"time"

	"github.com/go-resty/resty/v2"
)

// KongResponse defines the interface for Kong API responses.
type KongResponse interface {
	Body() []byte
	StatusCode() int
	IsError() bool
}

// RealKongResponse wraps *resty.Response to implement KongResponse.
type RealKongResponse struct {
	Resp *resty.Response
}

func (r *RealKongResponse) Body() []byte {
	return r.Resp.Body()
}

func (r *RealKongResponse) StatusCode() int {
	return r.Resp.StatusCode()
}

func (r *RealKongResponse) IsError() bool {
	return r.Resp.IsError()
}

// KongClientInterface defines the methods for interacting with Kong Admin API.
// This interface allows for mocking in unit tests.
type KongClientInterface interface {
	Get(path string, query map[string]string) (KongResponse, error)
	Post(path string, body interface{}) (KongResponse, error)
	Put(path string, body interface{}) (KongResponse, error)
	Patch(path string, body interface{}) (KongResponse, error)
	Delete(path string) (KongResponse, error)
	WithBaseURL(url string) KongClientInterface
}

// KongClient wraps the resty client to interact with the Kong Admin API.
// It handles authentication, TLS configuration, and provides generic methods
// for HTTP verbs.
type KongClient struct {
	client *resty.Client
	log    *logger.Logger
}

// NewKongClient initializes a new KongClient with the provided configuration.
//
// It supports:
// - Token-based authentication (Kong-Admin-Token)
// - Basic Authentication
// - Insecure TLS skipping (for development)
func NewKongClient(cfg *config.Config, log *logger.Logger) *KongClient {
	client := resty.New()

	// Base URL
	client.SetBaseURL(cfg.KongAdminURL)

	// Timeout and Retry Configuration
	// 30 second timeout for Kong Admin API calls
	// 3 retries with exponential backoff for resilience
	client.SetTimeout(30 * time.Second)
	client.SetRetryCount(3)
	client.SetRetryWaitTime(1 * time.Second)
	client.SetRetryMaxWaitTime(5 * time.Second)

	// TLS Configuration
	if cfg.SkipTLS {
		log.Warn("TLS verification is disabled - use only in development")
		client.SetTLSClientConfig(&tls.Config{InsecureSkipVerify: true}) //nolint:gosec
	}

	// Authentication
	// Priority: Token > Basic Auth
	if cfg.KongToken != "" {
		client.SetHeader("Kong-Admin-Token", cfg.KongToken)
	} else if cfg.KongUsername != "" && cfg.KongPassword != "" {
		client.SetBasicAuth(cfg.KongUsername, cfg.KongPassword)
	}

	// Common Headers
	client.SetHeader("Content-Type", "application/json")
	client.SetHeader("Accept", "application/json")

	log.InfoWithContext("Initialized Kong Client", map[string]interface{}{
		"url":      cfg.KongAdminURL,
		"skip_tls": cfg.SkipTLS,
		"auth":     cfg.KongToken != "" || (cfg.KongUsername != "" && cfg.KongPassword != ""),
	})

	return &KongClient{
		client: client,
		log:    log,
	}
}

// WithBaseURL returns a new KongClient with the specified Base URL.
// It reuses the existing client configuration (timeout, retry, etc.) but sets a new HostURL.
func (k *KongClient) WithBaseURL(url string) KongClientInterface {
	// Create a shallow copy of the struct
	newKongClient := *k
	// Create a shallow copy of the resty client to avoid race conditions if we were modifying it concurrently
	// But resty client is thread safe for requests. However, SetBaseURL modifies the client.
	// So we should clone it. Resty doesn't have a Clone method that does deep copy of everything easily exposed?
	// Actually, creating a new resty client and copying settings might be safer.
	// OR, since we are just changing the BaseURL, we can just use the existing client if we are sure...
	// No, SetBaseURL is global for that client instance. We need a new client instance.

	// Let's create a new resty client and copy the important bits.
	// Or simpler: The KongClient struct holds the *resty.Client.
	// We can just create a new resty client, copy settings from the old one?
	// That's tedious.
	// Let's look at how NewKongClient does it.
	// It sets BaseURL, Timeout, Retry, TLS, Headers.

	// A better approach for this specific use case might be to just create a new client
	// but that requires access to config.
	// Alternatively, we can just clone the resty client.
	// resty.Client is a struct.
	newClient := *k.client // Shallow copy of the struct
	newClient.SetBaseURL(url)

	newKongClient.client = &newClient
	return &newKongClient
}

// Generic Proxy Methods
// These methods wrap the underlying resty client to provide a consistent interface.

// Get performs a GET request to the Kong Admin API.
func (k *KongClient) Get(path string, query map[string]string) (KongResponse, error) {
	req := k.client.R()
	if query != nil {
		req.SetQueryParams(query)
	}
	resp, err := req.Get(path)
	if err != nil {
		return nil, err
	}
	return &RealKongResponse{Resp: resp}, nil
}

// Post performs a POST request to the Kong Admin API.
func (k *KongClient) Post(path string, body interface{}) (KongResponse, error) {
	resp, err := k.client.R().SetBody(body).Post(path)
	if err != nil {
		return nil, err
	}
	return &RealKongResponse{Resp: resp}, nil
}

// Put performs a PUT request to the Kong Admin API.
func (k *KongClient) Put(path string, body interface{}) (KongResponse, error) {
	resp, err := k.client.R().SetBody(body).Put(path)
	if err != nil {
		return nil, err
	}
	return &RealKongResponse{Resp: resp}, nil
}

// Patch performs a PATCH request to the Kong Admin API.
func (k *KongClient) Patch(path string, body interface{}) (KongResponse, error) {
	resp, err := k.client.R().SetBody(body).Patch(path)
	if err != nil {
		return nil, err
	}
	return &RealKongResponse{Resp: resp}, nil
}

// Delete performs a DELETE request to the Kong Admin API.
func (k *KongClient) Delete(path string) (KongResponse, error) {
	resp, err := k.client.R().Delete(path)
	if err != nil {
		return nil, err
	}
	return &RealKongResponse{Resp: resp}, nil
}
