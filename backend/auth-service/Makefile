.PHONY: run build test lint docker-build

run:
	go run main.go

build:
	go build -o bin/auth-service main.go

test:
	go test -v ./...

lint:
	golangci-lint run

docker-build:
	docker build -t auth-service .
