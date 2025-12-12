# Dashboard MFE

The **Dashboard MFE** provides the main overview of the system. It displays aggregated metrics, recent activity logs, and system health status.

## ✨ Features

- **Overview Metrics**: Total services, routes, consumers, etc.
- **Activity Feed**: Recent user actions.
- **System Status**: Health of connected components.

## 🛠️ Prerequisites

- **Node.js**: Version 18 or higher.

## 🚀 Installation

1.  Navigate to the directory:
    ```bash
    cd frontend/dashboard-mfe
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

## 🏃 Running Locally

Start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:3002`.

> **Note**: This MFE is intended to be loaded by the App Shell.

## 📦 Building for Production

```bash
npm run build
npm run preview
```
