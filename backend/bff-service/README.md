# BFF Service (Backend for Frontend)

The **BFF Service** serves as an aggregation layer for the Kang frontend. It simplifies client-side logic by gathering data from multiple microservices and presenting it in a unified format.

## Features

- **Data Aggregation**: Combine data from Auth, RBAC, Kong Adapter, and Activity Log services.
- **Unified API**: Provide a single entry point for the frontend.
- **Error Handling**: Standardize error responses from upstream services.
- **Type Safety**: Strongly typed responses for reliable frontend consumption.

## Prerequisites

- **Node.js**: Version 18 or higher.
- **Backend Services**: Ensure other microservices are running.

## Installation

1.  Install dependencies:
    ```bash
    npm install
    ```

## Configuration

1.  Copy the example environment file:
    ```bash
    cp .env.example .env
    ```
2.  Edit `.env` to match your local setup:

    | Variable           | Description         | Default                 |
    | ------------------ | ------------------- | ----------------------- |
    | `PORT`             | Service port        | `8080`                  |
    | `AUTH_SERVICE_URL` | URL of Auth Service | `http://localhost:8081` |
    | `RBAC_SERVICE_URL` | URL of RBAC Service | `http://localhost:8082` |
    | `KONG_ADAPTER_URL` | URL of Kong Adapter | `http://localhost:8083` |
    | `ACTIVITY_LOG_URL` | URL of Activity Log | `http://localhost:8084` |

## Running Locally

Start the service in development mode:

```bash
npm run dev
```

Build and start for production:

```bash
npm run build
npm start
```

## API Endpoints

### Aggregation
- `GET /api/v1/bff/dashboard`: Get aggregated dashboard data (Services count, recent logs, etc.).
- `GET /api/v1/bff/services/:id/details`: Get detailed service info (including routes).

