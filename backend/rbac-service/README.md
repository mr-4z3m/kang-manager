# RBAC Service

The **RBAC Service** manages Role-Based Access Control for the Kang system. It handles the definition of Roles, Permissions, and the assignment of Roles to Users.

## Features

- **Role Management**: Create, Read, Update, Delete roles.
- **Permission Management**: Define granular permissions.
- **Assignment**: Assign roles to users.
- **Verification**: Check if a user has a specific permission.

## Prerequisites

- **Rust**: Latest stable version.
- **PostgreSQL**: Database for storing RBAC policies.

## Installation

1.  Build the project:
    ```bash
    cargo build
    ```

## Configuration

1.  Copy the example environment file:
    ```bash
    cp .env.example .env
    ```
2.  Edit `.env` to match your local setup:

    | Variable       | Description                  | Default                                                |
    | -------------- | ---------------------------- | ------------------------------------------------------ |
    | `PORT`         | Service port                 | `8082`                                                 |
    | `DATABASE_URL` | PostgreSQL Connection String | `postgres://kang:kang_password@localhost:5432/kang_db` |

## Running Locally

Start the service:

```bash
cargo run
```

The service will start on port `8082`.

## Running Tests

Run unit tests:

```bash
cargo test
```

## API Endpoints

### Roles & Permissions

- `POST /api/v1/rbac/roles`: Create a new role.
- `POST /api/v1/rbac/users/:user_id/roles`: Assign a role to a user.
- `GET /api/v1/rbac/users/:user_id/permissions`: Get all permissions for a user.
- `POST /api/v1/rbac/check`: Check if a user has a specific permission.
