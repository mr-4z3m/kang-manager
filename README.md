# Kang Project

**Kang** is a modern, modular management system for Kong Gateway, built with a microservices architecture and micro frontends.

## 🏗️ Architecture

The project is divided into two main parts:

### Backend
A collection of microservices built with Go, Rust, and Node.js, communicating via REST APIs.
- **Kong Adapter**: Interface with Kong Admin API.
- **Auth Service**: Authentication and JWT management.
- **RBAC Service**: Role-Based Access Control.
- **Activity Log**: Audit logging.
- **BFF (Backend for Frontend)**: Aggregation layer for the UI.

### Frontend
A Micro Frontend (MFE) architecture.
- **App Shell**: The host application.
- **MFEs**: Independent modules for Auth, Dashboard, Gateway Management, etc.
