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

func TestListKeys(t *testing.T) {
	gin.SetMode(gin.TestMode)

	t.Run("Success", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		mockData := map[string]interface{}{
			"data": []map[string]interface{}{
				{"id": "1", "name": "key-1", "kid": "kid-1"},
			},
		}
		bodyBytes, _ := json.Marshal(mockData)

		mockResp := &client.MockKongResponse{
			BodyData:      bodyBytes,
			StatusCodeVal: 200,
			IsErrorVal:    false,
		}

		mockClient.On("Get", "/keys", mock.Anything).Return(mockResp, nil)

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request, _ = http.NewRequest("GET", "/keys", nil)

		h.ListKeys(c)

		assert.Equal(t, 200, w.Code)
	})
}

func TestCreateKey(t *testing.T) {
	gin.SetMode(gin.TestMode)

	t.Run("Success", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		mockData := map[string]interface{}{"id": "1", "name": "new-key", "kid": "new-kid"}
		bodyBytes, _ := json.Marshal(mockData)

		mockResp := &client.MockKongResponse{
			BodyData:      bodyBytes,
			StatusCodeVal: 201,
			IsErrorVal:    false,
		}

		mockClient.On("Post", "/keys", mock.Anything).Return(mockResp, nil)

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)

		reqBody := `{"name": "new-key", "kid": "new-kid", "jwk": "..."}`
		c.Request, _ = http.NewRequest("POST", "/keys", strings.NewReader(reqBody))

		h.CreateKey(c)

		assert.Equal(t, 200, w.Code)
	})
}

func TestListKeySets(t *testing.T) {
	gin.SetMode(gin.TestMode)

	t.Run("Success", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		mockData := map[string]interface{}{
			"data": []map[string]interface{}{
				{"id": "1", "name": "set-1"},
			},
		}
		bodyBytes, _ := json.Marshal(mockData)

		mockResp := &client.MockKongResponse{
			BodyData:      bodyBytes,
			StatusCodeVal: 200,
			IsErrorVal:    false,
		}

		mockClient.On("Get", "/key-sets", mock.Anything).Return(mockResp, nil)

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request, _ = http.NewRequest("GET", "/key-sets", nil)

		h.ListKeySets(c)

		assert.Equal(t, 200, w.Code)
	})
}
