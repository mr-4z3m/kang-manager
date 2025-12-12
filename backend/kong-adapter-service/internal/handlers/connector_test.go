package handlers

import (
	"bytes"
	"encoding/json"
	"fmt"
	"kong-adapter-service/internal/database"
	"kong-adapter-service/internal/models"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

func setupTestDB() {
	// Use SQLite in-memory for testing
	var err error
	database.DB, err = gorm.Open(sqlite.Open("file::memory:?cache=shared"), &gorm.Config{})
	if err != nil {
		panic("failed to connect to test database")
	}
	database.DB.AutoMigrate(&models.KongConnector{})
	database.DB.Exec("DELETE FROM kong_connectors")
}

func TestCreateConnector(t *testing.T) {
	setupTestDB()
	gin.SetMode(gin.TestMode)

	h := &KongHandler{}
	r := gin.Default()
	r.POST("/connectors", h.CreateConnector)

	connector := map[string]string{
		"name": "Test Kong",
		"url":  "http://localhost:8001",
	}
	jsonValue, _ := json.Marshal(connector)

	req, _ := http.NewRequest("POST", "/connectors", bytes.NewBuffer(jsonValue))
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusOK, w.Code)

	var response map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &response)
	data := response["data"].(map[string]interface{})
	assert.Equal(t, "Test Kong", data["name"])
	assert.Equal(t, "http://localhost:8001", data["url"])
}

func TestListConnectors(t *testing.T) {
	setupTestDB()
	gin.SetMode(gin.TestMode)

	// Seed DB
	database.DB.Create(&models.KongConnector{Name: "C1", URL: "http://c1"})
	database.DB.Create(&models.KongConnector{Name: "C2", URL: "http://c2"})

	h := &KongHandler{}
	r := gin.Default()
	r.GET("/connectors", h.ListConnectors)

	req, _ := http.NewRequest("GET", "/connectors", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusOK, w.Code)

	var response map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &response)
	data := response["data"].([]interface{})
	assert.Len(t, data, 2)
}

func TestDeleteConnector(t *testing.T) {
	setupTestDB()
	gin.SetMode(gin.TestMode)

	// Seed DB
	c1 := models.KongConnector{Name: "C1", URL: "http://c1"}
	database.DB.Create(&c1)

	h := &KongHandler{}
	r := gin.Default()
	r.DELETE("/connectors/:id", h.DeleteConnector)

	req, _ := http.NewRequest("DELETE", fmt.Sprintf("/connectors/%s", c1.ID), nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusOK, w.Code)

	var count int64
	database.DB.Model(&models.KongConnector{}).Count(&count)
	assert.Equal(t, int64(0), count)
}
