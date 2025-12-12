# Activity Log Service

The **Activity Log Service** is responsible for auditing and recording user actions within the Kang system. It provides an immutable record of "who did what and when".

## Features

- **Log Recording**: Capture user activities (e.g., "User X updated Service Y").
- **Log Retrieval**: Query logs with pagination and filtering.
- **Asynchronous Processing**: Designed to handle high write throughput.

## Prerequisites

- **Node.js**: Version 24 or higher.
- **PostgreSQL**: Database for storing logs.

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

    | Variable      | Description         | Default         |
    | ------------- | ------------------- | --------------- |
    | `PORT`        | Service port        | `3000`          |
    | `DB_HOST`     | PostgreSQL Host     | `localhost`     |
    | `DB_USER`     | PostgreSQL User     | `kang`          |
    | `DB_PASSWORD` | PostgreSQL Password | `kang_password` |
    | `DB_NAME`     | Database Name       | `kang_db`       |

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

## Running Tests

Run unit tests:

```bash
npm test
```

## API Endpoints

### Activity Logs

- `GET /api/v1/logs`: List activity logs (supports pagination & filtering).
- `POST /api/v1/logs`: Create a new activity log entry.
