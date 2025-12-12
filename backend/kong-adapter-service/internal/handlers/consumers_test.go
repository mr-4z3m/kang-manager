package handlers

import (
	"encoding/json"
	"kong-adapter-service/internal/client"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"
)

func TestListConsumers(t *testing.T) {
	gin.SetMode(gin.TestMode)

	t.Run("Success", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		mockData := map[string]interface{}{
			"data": []map[string]interface{}{
				{"id": "1", "username": "consumer-1"},
			},
		}
		bodyBytes, _ := json.Marshal(mockData)

		mockResp := &client.MockKongResponse{
			BodyData:      bodyBytes,
			StatusCodeVal: 200,
			IsErrorVal:    false,
		}

		mockClient.On("Get", "/consumers", mock.Anything).Return(mockResp, nil)

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request, _ = http.NewRequest("GET", "/consumers", nil)

		h.ListConsumers(c)

		assert.Equal(t, 200, w.Code)
	})
}

func TestCreateConsumer(t *testing.T) {
	gin.SetMode(gin.TestMode)

	t.Run("Success", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		mockData := map[string]interface{}{"id": "1", "username": "new-consumer"}
		bodyBytes, _ := json.Marshal(mockData)

		mockResp := &client.MockKongResponse{
			BodyData:      bodyBytes,
			StatusCodeVal: 201,
			IsErrorVal:    false,
		}

		mockClient.On("Post", "/consumers", mock.Anything).Return(mockResp, nil)

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)

		reqBody := `{"username": "new-consumer"}`
		c.Request, _ = http.NewRequest("POST", "/consumers", strings.NewReader(reqBody))

		h.CreateConsumer(c)

		assert.Equal(t, 200, w.Code)
	})
}
