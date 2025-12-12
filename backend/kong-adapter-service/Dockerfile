# Build Stage
FROM golang:1.25-alpine AS builder

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY main.go .
COPY internal internal/
COPY pkg pkg/

# Build the binary
RUN CGO_ENABLED=0 GOOS=linux go build -o kong-adapter-service main.go

# Final Stage
FROM gcr.io/distroless/static-debian12

ENV TZ Asia/Jakarta

WORKDIR /app

COPY --from=builder /app/kong-adapter-service .

# Run the binary
CMD ["./kong-adapter-service"]
