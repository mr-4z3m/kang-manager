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

func TestListCACertificates(t *testing.T) {
	gin.SetMode(gin.TestMode)

	t.Run("Success", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		mockData := map[string]interface{}{
			"data": []map[string]interface{}{
				{"id": "1", "cert": "PEM..."},
			},
		}
		bodyBytes, _ := json.Marshal(mockData)

		mockResp := &client.MockKongResponse{
			BodyData:      bodyBytes,
			StatusCodeVal: 200,
			IsErrorVal:    false,
		}

		mockClient.On("Get", "/ca_certificates", mock.Anything).Return(mockResp, nil)

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request, _ = http.NewRequest("GET", "/ca_certificates", nil)

		h.ListCACertificates(c)

		assert.Equal(t, 200, w.Code)
	})
}

func TestCreateCACertificate(t *testing.T) {
	gin.SetMode(gin.TestMode)

	t.Run("Success", func(t *testing.T) {
		mockClient := new(client.MockKongClient)
		h := NewKongHandler(mockClient)

		mockData := map[string]interface{}{"id": "1", "cert": "PEM..."}
		bodyBytes, _ := json.Marshal(mockData)

		mockResp := &client.MockKongResponse{
			BodyData:      bodyBytes,
			StatusCodeVal: 201,
			IsErrorVal:    false,
		}

		mockClient.On("Post", "/ca_certificates", mock.Anything).Return(mockResp, nil)

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)

		reqBody := `{"cert": "PEM..."}`
		c.Request, _ = http.NewRequest("POST", "/ca_certificates", strings.NewReader(reqBody))

		h.CreateCACertificate(c)

		assert.Equal(t, 200, w.Code)
	})
}
