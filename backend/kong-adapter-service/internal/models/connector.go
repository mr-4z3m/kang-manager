package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// KongConnector represents a connection to a Kong Gateway Admin API.
type KongConnector struct {
	ID        string         `gorm:"primaryKey" json:"id"`
	Name      string         `gorm:"not null;unique" json:"name"`
	URL       string         `gorm:"not null" json:"url"`
	ProxyURL  string         `json:"proxy_url"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

// BeforeCreate generates a UUID for the connector before creating it.
func (c *KongConnector) BeforeCreate(tx *gorm.DB) (err error) {
	if c.ID == "" {
		c.ID = uuid.New().String()
	}
	return
}
