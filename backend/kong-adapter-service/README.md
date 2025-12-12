# Kong Adapter Service

The **Kong Adapter Service** acts as a proxy and abstraction layer between the Kang system and the Kong Gateway Admin API. It simplifies interactions by handling authentication, standardizing responses, and implementing specific business logic for Kong resources.

## Features

- **Service Management**: CRUD operations for Kong Services.
- **Route Management**: CRUD operations for Kong Routes.
- **Consumer Management**: Manage consumers and their credentials.
- **Plugin Management**: Enable/Disable plugins for services/routes.
- **Standardized API**: Consistent JSON response format.

## Prerequisites

- **Go**: Version 1.25 or higher.
- **Kong Gateway**: A running instance of Kong Gateway (Admin API accessible).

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
2.  Edit `.env` and configure your Kong Admin API details:

    | Variable           | Description                                   | Default                 |
    | ------------------ | --------------------------------------------- | ----------------------- |
    | `PORT`             | Service port                                  | `8080`                  |
    | `ENVIRONMENT`      | App environment (`development`, `production`) | `production`            |
    | `KONG_ADMIN_URL`   | URL of Kong Admin API                         | `http://localhost:8001` |
    | `KONG_ADMIN_TOKEN` | Token for RBAC/Enterprise (Optional)          | -                       |
    | `KONG_SKIP_TLS`    | Skip TLS verification (Dev only)              | `false`                 |

## Running Locally

Start the service:

```bash
go run main.go
```

The service will start on port `8080` (or whatever you configured).

## Running Tests

Run unit tests:

```bash
go test -v ./...
```

## API Endpoints

### Services
- `GET /services`: List all services.
- `POST /services`: Create a new service.
- `GET /services/:id`: Get service details.
- `PATCH /services/:id`: Update a service.
- `DELETE /services/:id`: Delete a service.

### Routes
- `GET /services/:id/routes`: List routes for a service.
- `POST /services/:id/routes`: Create a route for a service.
- `GET /routes`: List all routes.
- `POST /routes`: Create a new route.
- `GET /routes/:id`: Get route details.
- `PATCH /routes/:id`: Update a route.
- `DELETE /routes/:id`: Delete a route.

### Consumers
- `GET /consumers`: List all consumers.
- `POST /consumers`: Create a new consumer.
- `GET /consumers/:id`: Get consumer details.
- `PATCH /consumers/:id`: Update a consumer.
- `DELETE /consumers/:id`: Delete a consumer.

### Plugins
- `GET /plugins`: List all plugins.
- `POST /plugins`: Create a new plugin.
- `GET /plugins/:id`: Get plugin details.
- `PATCH /plugins/:id`: Update a plugin.
- `DELETE /plugins/:id`: Delete a plugin.

### Upstreams & Targets
- `GET /upstreams`: List upstreams.
- `POST /upstreams`: Create an upstream.
- `GET /upstreams/:id`: Get upstream details.
- `DELETE /upstreams/:id`: Delete an upstream.
- `GET /upstreams/:id/targets`: List targets for an upstream.
- `POST /upstreams/:id/targets`: Add a target to an upstream.
- `DELETE /upstreams/:id/targets/:target_id`: Remove a target.

### Certificates & SNIs
- `GET /certificates`: List certificates.
- `POST /certificates`: Add a certificate.
- `DELETE /certificates/:id`: Delete a certificate.
- `GET /snis`: List SNIs.
- `POST /snis`: Create an SNI.
- `GET /snis/:id`: Get SNI details.
- `PATCH /snis/:id`: Update an SNI.
- `DELETE /snis/:id`: Delete an SNI.

### Consumer Credentials
- **Key Auth**:
    - `GET /consumers/:id/key-auth`: List keys.
    - `POST /consumers/:id/key-auth`: Create key.
    - `DELETE /consumers/:id/key-auth/:key_id`: Delete key.
- **Basic Auth**:
    - `GET /consumers/:id/basic-auth`: List credentials.
    - `POST /consumers/:id/basic-auth`: Create credential.
    - `DELETE /consumers/:id/basic-auth/:basic_auth_id`: Delete credential.
- **JWT**:
    - `GET /consumers/:id/jwt`: List JWT credentials.
    - `POST /consumers/:id/jwt`: Create JWT credential.
    - `DELETE /consumers/:id/jwt/:jwt_id`: Delete JWT credential.
- **HMAC**:
    - `GET /consumers/:id/hmac-auth`: List HMAC credentials.
    - `POST /consumers/:id/hmac-auth`: Create HMAC credential.
    - `DELETE /consumers/:id/hmac-auth/:hmac_id`: Delete HMAC credential.

### Consumer Groups (ACL)
- `GET /consumer_groups`: List groups.
- `POST /consumer_groups`: Create group.
- `GET /consumer_groups/:id`: Get group details.
- `PATCH /consumer_groups/:id`: Update group.
- `DELETE /consumer_groups/:id`: Delete group.
- `POST /consumer_groups/:id/consumers`: Add consumer to group.
- `DELETE /consumer_groups/:id/consumers/:consumer_id`: Remove consumer from group.

