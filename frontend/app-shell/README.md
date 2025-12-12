# App Shell (Host Application)

The **App Shell** is the main entry point for the Kang frontend. It uses **Module Federation** to load other Micro Frontends (MFEs) dynamically at runtime. It provides the common layout, navigation, and authentication context.

## ✨ Features

- **Micro Frontend Orchestration**: Loads Auth, Dashboard, Gateway, etc.
- **Global Layout**: Sidebar, Header, and Footer.
- **Routing**: Top-level routing for the application.
- **Shared Dependencies**: Manages shared libraries like React and React Router.

## 🛠️ Prerequisites

- **Node.js**: Version 18 or higher.
- **MFEs**: Other Micro Frontends must be running for the full experience.

## 🚀 Installation

1.  Navigate to the directory:
    ```bash
    cd frontend/app-shell
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```

## ⚙️ Configuration

1.  Copy the example environment file:
    ```bash
    cp .env.example .env
    ```
2.  Edit `.env`:
    ```
    VITE_BFF_URL=http://localhost:8080
    ```

### Module Federation
The configuration for loading remote modules is in `vite.config.js`. By default, it expects MFEs to be running on specific ports:

| MFE | Port | URL |
|-----|------|-----|
| Auth | 3001 | `http://localhost:3001/assets/remoteEntry.js` |
| Dashboard | 3002 | `http://localhost:3002/assets/remoteEntry.js` |
| Gateway Manager | 3003 | `http://localhost:3003/assets/remoteEntry.js` |
| Consumer Manager | 3004 | `http://localhost:3004/assets/remoteEntry.js` |
| RBAC Admin | 3005 | `http://localhost:3005/assets/remoteEntry.js` |

## 🏃 Running Locally

Start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:3000`.

## 📦 Building for Production

```bash
npm run build
npm run preview
```
