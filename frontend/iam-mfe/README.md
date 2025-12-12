# Auth MFE

The **Auth MFE** handles user authentication processes, including Login, Registration, Password Reset, and User Profile management. It is designed to be consumed by the App Shell.

## ✨ Features

- **Login Page**: Authenticate users.
- **Registration Page**: Sign up new users.
- **Forgot Password**: Request password reset.
- **Profile Management**: View and update user details.

## 🛠️ Prerequisites

- **Node.js**: Version 18 or higher.

## 🚀 Installation

1.  Navigate to the directory:
    ```bash
    cd frontend/auth-mfe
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

The application will be available at `http://localhost:3001`.

> **Note**: This MFE is intended to be loaded by the App Shell. Running it standalone is possible but it might lack the global context provided by the shell.

## 📦 Building for Production

```bash
npm run build
npm run preview
```
