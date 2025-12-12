package handlers

import (
	"encoding/json"
	"kong-adapter-service/internal/client"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"
)

func TestGetNodeInfo(t *testing.T) {
	gin.SetMode(gin.TestMode)

	t.Run("Success", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		mockData := map[string]interface{}{
			"version": "3.0.0",
			"plugins": map[string]interface{}{
				"available_on_server": map[string]bool{
					"key-auth": true,
				},
			},
		}
		bodyBytes, _ := json.Marshal(mockData)

		mockResp := &client.MockKongResponse{
			BodyData:      bodyBytes,
			StatusCodeVal: 200,
			IsErrorVal:    false,
		}

		mockClient.On("Get", "/", mock.Anything).Return(mockResp, nil)

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request, _ = http.NewRequest("GET", "/node", nil)

		h.GetNodeInfo(c)

		assert.Equal(t, 200, w.Code)
	})
}

func TestGetStatus(t *testing.T) {
	gin.SetMode(gin.TestMode)

	t.Run("Success", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		mockData := map[string]interface{}{
			"database": map[string]interface{}{
				"reachable": true,
			},
		}
		bodyBytes, _ := json.Marshal(mockData)

		mockResp := &client.MockKongResponse{
			BodyData:      bodyBytes,
			StatusCodeVal: 200,
			IsErrorVal:    false,
		}

		mockClient.On("Get", "/status", mock.Anything).Return(mockResp, nil)

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request, _ = http.NewRequest("GET", "/status", nil)

		h.GetStatus(c)

		assert.Equal(t, 200, w.Code)
	})
}

func TestGetConfig(t *testing.T) {
	gin.SetMode(gin.TestMode)

	t.Run("Success", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		mockData := map[string]interface{}{
			"configuration": map[string]interface{}{
				"admin_listen": "127.0.0.1:8001",
			},
		}
		bodyBytes, _ := json.Marshal(mockData)

		mockResp := &client.MockKongResponse{
			BodyData:      bodyBytes,
			StatusCodeVal: 200,
			IsErrorVal:    false,
		}

		mockClient.On("Get", "/config", mock.Anything).Return(mockResp, nil)

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request, _ = http.NewRequest("GET", "/config", nil)

		h.GetConfig(c)

		assert.Equal(t, 200, w.Code)
	})
}
