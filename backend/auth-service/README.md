# Auth Service

The **Auth Service** is responsible for user authentication and session management within the Kang ecosystem. It handles user login, registration, password resets, and JWT token issuance (Access & Refresh tokens).

## Features

- **User Registration**: Sign up new users.
- **Login**: Authenticate users and issue JWTs.
- **Token Refresh**: Rotate access tokens using refresh tokens.
- **Password Management**: Reset and change passwords.
- **Session Management**: Store active sessions in Redis.

## Prerequisites

- **Go**: Version 1.25 or higher.
- **PostgreSQL**: Database for user data.
- **Redis**: Store for session/token management.

## Installation

1.  Install dependencies:
    ```bash
    go mod download
    ```

## Configuration

1.  Copy the example environment file:
    ```bash
    cp .env.example .env
    ```
2.  Edit `.env` to match your local setup:

    | Variable      | Description                   | Default         |
    | ------------- | ----------------------------- | --------------- |
    | `PORT`        | Service port                  | `3000`          |
    | `DB_HOST`     | PostgreSQL Host               | `localhost`     |
    | `DB_USER`     | PostgreSQL User               | `kang`          |
    | `DB_PASSWORD` | PostgreSQL Password           | `kang_password` |
    | `DB_NAME`     | Database Name                 | `kang_db`       |
    | `REDIS_HOST`  | Redis Host                    | `localhost`     |
    | `JWT_SECRET`  | Secret key for signing tokens | `secret`        |

## Running Locally

Start the service:

```bash
go run main.go
```

The service will start on port `3000`.

## Running Tests

Run unit tests:

```bash
go test -v ./...
```

## API Endpoints

### Authentication

- `POST /api/v1/auth/register`: Register a new user.
- `POST /api/v1/auth/login`: Login and receive tokens.
- `POST /api/v1/auth/refresh`: Refresh access token.
- `POST /api/v1/auth/logout`: Logout and invalidate session.

### Password Management

- `POST /api/v1/auth/password/forgot`: Request password reset.
- `POST /api/v1/auth/password/reset`: Reset password with token.

### User Profile

- `GET /api/v1/auth/me`: Get current user profile (Requires Auth).
