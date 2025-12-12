# Kang Backend

The backend of the Kang project is composed of several microservices, each with a specific responsibility.

## SERVICES

| Service                  | Language | Description                                                                         |
| ------------------------ | -------- | ----------------------------------------------------------------------------------- |
| **kong-adapter-service** | Go       | Proxies requests to Kong Admin API. Handles Credentials, Consumer Groups, and SNIs. |
| **auth-service**         | Go       | Manages user authentication and JWT issuance.                                       |
| **rbac-service**         | Rust     | Handles Role-Based Access Control (Permissions, Roles).                             |
| **activity-log-service** | Node.js  | Records and retrieves audit logs for user actions.                                  |
| **bff-service**          | Node.js  | Backend for Frontend. Aggregates data from other services for the UI.               |

## 🛠️ Tech Stack

- **Languages**: Go (Gin), Rust (Axum), Node.js (Express/TypeScript).
- **Database**: PostgreSQL.
- **Communication**: REST APIs.
- **Infrastructure**: Docker, Docker Compose.
