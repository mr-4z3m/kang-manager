.PHONY: all run test lint fmt tidy

all: lint test run

run:
	go run main.go

test:
	go test -v ./...

lint:
	golangci-lint run

fmt:
	go fmt ./...

tidy:
	go mod tidy
