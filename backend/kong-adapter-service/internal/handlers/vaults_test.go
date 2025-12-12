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

func TestListVaults(t *testing.T) {
	gin.SetMode(gin.TestMode)

	t.Run("Success", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		mockData := map[string]interface{}{
			"data": []map[string]interface{}{
				{"id": "1", "name": "vault-1", "prefix": "env-1"},
			},
		}
		bodyBytes, _ := json.Marshal(mockData)

		mockResp := &client.MockKongResponse{
			BodyData:      bodyBytes,
			StatusCodeVal: 200,
			IsErrorVal:    false,
		}

		mockClient.On("Get", "/vaults", mock.Anything).Return(mockResp, nil)

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request, _ = http.NewRequest("GET", "/vaults", nil)

		h.ListVaults(c)

		assert.Equal(t, 200, w.Code)

		var response map[string]interface{}
		json.Unmarshal(w.Body.Bytes(), &response)
		assert.Equal(t, true, response["success"])
		assert.Equal(t, "Vaults retrieved successfully", response["message"])
	})

	t.Run("Kong Error", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		mockClient.On("Get", "/vaults", mock.Anything).Return(nil, errors.New("network error"))

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request, _ = http.NewRequest("GET", "/vaults", nil)

		h.ListVaults(c)

		assert.Equal(t, 500, w.Code)
	})
}

func TestCreateVault(t *testing.T) {
	gin.SetMode(gin.TestMode)

	t.Run("Success", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		mockData := map[string]interface{}{"id": "1", "name": "new-vault", "prefix": "env-new"}
		bodyBytes, _ := json.Marshal(mockData)

		mockResp := &client.MockKongResponse{
			BodyData:      bodyBytes,
			StatusCodeVal: 201,
			IsErrorVal:    false,
		}

		mockClient.On("Post", "/vaults", mock.Anything).Return(mockResp, nil)

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)

		reqBody := `{"name": "new-vault", "prefix": "env-new", "name": "env"}`
		c.Request, _ = http.NewRequest("POST", "/vaults", strings.NewReader(reqBody))

		h.CreateVault(c)

		assert.Equal(t, 200, w.Code)
	})
}
