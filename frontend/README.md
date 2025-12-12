# Kang Frontend

The frontend of the Kang project utilizes a **Micro Frontend (MFE)** architecture to split the application into independent, deployable modules.

## 🧩 Micro Frontends

| Module | Description |
|--------|-------------|
| **app-shell** | The host application that loads and orchestrates other MFEs. |
| **auth-mfe** | Handles Login, Logout, and User Profile. |
| **dashboard-mfe** | Displays the main dashboard and overview. |
| **gateway-manager-mfe** | Manages Kong Services, Routes, and Upstreams. |
| **consumer-manager-mfe** | Manages Consumers and Credentials. |
| **admin-rbac-mfe** | Manages Users, Roles, and Permissions. |

## 🛠️ Tech Stack

- **Framework**: React.
- **Build Tool**: Webpack (Module Federation).
- **Language**: TypeScript.
- **Styling**: CSS / Tailwind (check individual MFEs).
