package client

import (
	"github.com/stretchr/testify/mock"
)

// MockKongResponse is a mock implementation of KongResponse.
type MockKongResponse struct {
	BodyData      []byte
	StatusCodeVal int
	IsErrorVal    bool
}

func (m *MockKongResponse) Body() []byte {
	return m.BodyData
}

func (m *MockKongResponse) StatusCode() int {
	return m.StatusCodeVal
}

func (m *MockKongResponse) IsError() bool {
	return m.IsErrorVal
}

// MockKongClient is a mock implementation of KongClientInterface for testing.
type MockKongClient struct {
	mock.Mock
}

func (m *MockKongClient) Get(path string, query map[string]string) (KongResponse, error) {
	args := m.Called(path, query)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(KongResponse), args.Error(1)
}

func (m *MockKongClient) Post(path string, body interface{}) (KongResponse, error) {
	args := m.Called(path, body)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(KongResponse), args.Error(1)
}

func (m *MockKongClient) Put(path string, body interface{}) (KongResponse, error) {
	args := m.Called(path, body)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(KongResponse), args.Error(1)
}

func (m *MockKongClient) Patch(path string, body interface{}) (KongResponse, error) {
	args := m.Called(path, body)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(KongResponse), args.Error(1)
}

func (m *MockKongClient) Delete(path string) (KongResponse, error) {
	args := m.Called(path)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(KongResponse), args.Error(1)
}

func (m *MockKongClient) WithBaseURL(url string) KongClientInterface {
	// For testing purposes, we can just return the same mock client
	// or create a new one if we wanted to verify the URL change.
	// But since we are mocking the interface, returning self is usually enough
	// unless we want to assert that WithBaseURL was called.
	// Let's register the call so we can assert it if needed.
	m.Called(url)
	return m
}
