# Build Stage
FROM rust:1.91-slim-bookworm as builder

WORKDIR /app

# Create a dummy project to cache dependencies
RUN USER=root cargo new --bin rbac-service
WORKDIR /app/rbac-service
COPY Cargo.toml Cargo.lock ./
RUN cargo build --release
RUN rm src/*.rs

COPY src ./src
COPY migrations ./migrations

# Build for release
RUN rm ./target/release/deps/rbac_service*
RUN cargo build --release

# Final Stage
FROM gcr.io/distroless/cc-debian12

ENV TZ Asia/Jakarta

WORKDIR /app

COPY --from=builder /app/rbac-service/target/release/rbac-service .

CMD ["./rbac-service"]
