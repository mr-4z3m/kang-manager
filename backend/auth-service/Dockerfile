# Build Stage
FROM golang:1.25-alpine AS builder

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY main.go .
COPY internal internal/
COPY pkg pkg/

RUN CGO_ENABLED=0 GOOS=linux go build -o auth-service main.go

# Final Stage
FROM gcr.io/distroless/static-debian12

ENV TZ=Asia/Jakarta

WORKDIR /app

COPY --from=builder /app/auth-service .
COPY migrations ./migrations

CMD ["./auth-service"]
