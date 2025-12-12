# Gateway Manager MFE

The **Gateway Manager MFE** is responsible for managing Kong Gateway resources. It allows users to configure Services, Routes, and Upstreams.

## ✨ Features

- **Service Management**: List, create, update, and delete Kong Services.
- **Route Management**: List, create, update, and delete Kong Routes.
- **Upstream Management**: Configure load balancing and health checks.

## 🛠️ Prerequisites

- **Node.js**: Version 18 or higher.

## 🚀 Installation

1.  Navigate to the directory:
    ```bash
    cd frontend/gateway-manager-mfe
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

The application will be available at `http://localhost:3003`.

> **Note**: This MFE is intended to be loaded by the App Shell.

## 📦 Building for Production

```bash
npm run build
npm run preview
```
