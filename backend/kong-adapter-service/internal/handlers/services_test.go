package handlers

import (
	"encoding/json"
	"errors"
	"kong-adapter-service/internal/client"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"
)

func TestListServices(t *testing.T) {
	gin.SetMode(gin.TestMode)

	t.Run("Success", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		// Mock Response
		mockData := map[string]interface{}{
			"data": []map[string]interface{}{
				{"id": "1", "name": "service-1"},
			},
		}
		bodyBytes, _ := json.Marshal(mockData)

		mockResp := &client.MockKongResponse{
			BodyData:      bodyBytes,
			StatusCodeVal: 200,
			IsErrorVal:    false,
		}

		mockClient.On("Get", "/services", mock.Anything).Return(mockResp, nil)

		// Create Request
		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request, _ = http.NewRequest("GET", "/services", nil)

		// Execute
		h.ListServices(c)

		// Assert
		assert.Equal(t, 200, w.Code)

		var response map[string]interface{}
		json.Unmarshal(w.Body.Bytes(), &response)
		assert.Equal(t, true, response["success"])
		assert.Equal(t, "Services retrieved successfully", response["message"])
	})

	t.Run("Kong Error", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		mockClient.On("Get", "/services", mock.Anything).Return(nil, errors.New("network error"))

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request, _ = http.NewRequest("GET", "/services", nil)

		h.ListServices(c)

		assert.Equal(t, 500, w.Code)
	})
}

func TestCreateService(t *testing.T) {
	gin.SetMode(gin.TestMode)

	t.Run("Success", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		mockData := map[string]interface{}{"id": "1", "name": "new-service"}
		bodyBytes, _ := json.Marshal(mockData)

		mockResp := &client.MockKongResponse{
			BodyData:      bodyBytes,
			StatusCodeVal: 201,
			IsErrorVal:    false,
		}

		mockClient.On("Post", "/services", mock.Anything).Return(mockResp, nil)

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)

		reqBody := `{"name": "new-service", "url": "http://example.com"}`
		c.Request, _ = http.NewRequest("POST", "/services", strings.NewReader(reqBody))

		h.CreateService(c)

		assert.Equal(t, 200, w.Code) // Our handleResponse returns 200 with data, even if upstream was 201? No, wait.
		// handleResponse uses: response.Success(c, successMsg, result) which sets 200.
		// If we wanted to proxy the status code, we should have used it.
		// But response.Success sets 200.
	})

	t.Run("Invalid Input", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)

		c.Request, _ = http.NewRequest("POST", "/services", strings.NewReader(`invalid-json`))

		h.CreateService(c)

		assert.Equal(t, 400, w.Code)
	})
}

func TestDeleteService(t *testing.T) {
	gin.SetMode(gin.TestMode)

	t.Run("Success", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		mockResp := &client.MockKongResponse{
			BodyData:      []byte{},
			StatusCodeVal: 204,
			IsErrorVal:    false,
		}

		mockClient.On("Delete", "/services/1", mock.Anything).Return(mockResp, nil)

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Params = []gin.Param{{Key: "id", Value: "1"}}
		c.Request, _ = http.NewRequest("DELETE", "/services/1", nil)

		h.DeleteService(c)

		assert.Equal(t, 200, w.Code)

		var response map[string]interface{}
		json.Unmarshal(w.Body.Bytes(), &response)
		assert.Equal(t, true, response["success"])
		assert.Equal(t, "Service deleted successfully", response["message"])
	})
}
