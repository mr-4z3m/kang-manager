use crate::models::{
    AssignRoleRequest, CheckPermissionRequest, CheckPermissionResponse, CreateRoleRequest,
    RoleListResponse,
};
use crate::response;
use crate::services::RbacService;
use axum::{
    extract::{Path, State},
    response::IntoResponse,
    Json,
};
use std::sync::Arc;

// Response message constants
const MSG_ROLE_CREATED: &str = "Role created successfully";
const MSG_ROLES_ASSIGNED: &str = "Roles assigned to user successfully";
const MSG_PERMISSIONS_RETRIEVED: &str = "User permissions retrieved successfully";
const MSG_PERMISSION_CHECK: &str = "Permission check completed";
const MSG_ROLES_LISTED: &str = "Roles listed successfully";

/// Creates a new role with specified permissions.
///
/// # Endpoint
/// `POST /api/v1/rbac/roles`
///
/// # Request Body
/// ```json
/// {
///   "name": "admin",
///   "description": "Administrator role",
///   "permissions": ["read", "write", "delete"]
/// }
/// ```
///
/// # Responses
/// - `200 OK` - Role created successfully
/// - `400 Bad Request` - Invalid input (empty name, no permissions)
/// - `500 Internal Server Error` - Database error
pub async fn create_role(
    State(service): State<Arc<RbacService>>,
    Json(payload): Json<CreateRoleRequest>,
) -> impl IntoResponse {
    match service
        .create_role(payload.name, payload.description, payload.permissions)
        .await
    {
        Ok(role) => response::success(MSG_ROLE_CREATED, Some(role)),
        Err(e) => e.into_response(),
    }
}

/// Lists all roles.
///
/// # Endpoint
/// `GET /api/v1/rbac/roles`
///
/// # Responses
/// - `200 OK` - List of roles
/// - `500 Internal Server Error` - Database error
pub async fn list_roles(State(service): State<Arc<RbacService>>) -> impl IntoResponse {
    match service.list_roles().await {
        Ok(roles) => response::success(MSG_ROLES_LISTED, Some(RoleListResponse { roles })),
        Err(e) => e.into_response(),
    }
}

/// Assigns one or more roles to a user.
///
/// # Endpoint
/// `POST /api/v1/rbac/users/:user_id/roles`
///
/// # Path Parameters
/// - `user_id` - The ID of the user
///
/// # Request Body
/// ```json
/// {
///   "role_ids": ["uuid-1", "uuid-2"]
/// }
/// ```
///
/// # Responses
/// - `200 OK` - Roles assigned successfully
/// - `400 Bad Request` - Invalid input (empty user_id or role_ids)
/// - `500 Internal Server Error` - Database error
pub async fn assign_role(
    State(service): State<Arc<RbacService>>,
    Path(user_id): Path<String>,
    Json(payload): Json<AssignRoleRequest>,
) -> impl IntoResponse {
    match service.assign_role(user_id, payload.role_ids).await {
        Ok(_) => response::success(MSG_ROLES_ASSIGNED, None::<serde_json::Value>),
        Err(e) => e.into_response(),
    }
}

/// Retrieves all permissions for a specific user.
///
/// # Endpoint
/// `GET /api/v1/rbac/users/:user_id/permissions`
///
/// # Path Parameters
/// - `user_id` - The ID of the user
///
/// # Responses
/// - `200 OK` - Returns user's roles and aggregated permissions
/// - `400 Bad Request` - Invalid user_id
/// - `500 Internal Server Error` - Database error
///
/// # Response Body
/// ```json
/// {
///   "roles": ["admin", "editor"],
///   "permissions": ["read", "write", "edit"]
/// }
/// ```
pub async fn get_user_permissions(
    State(service): State<Arc<RbacService>>,
    Path(user_id): Path<String>,
) -> impl IntoResponse {
    match service.get_user_permissions(user_id).await {
        Ok(perms) => response::success(MSG_PERMISSIONS_RETRIEVED, Some(perms)),
        Err(e) => e.into_response(),
    }
}

/// Checks if a user has a specific permission.
///
/// This is a high-performance endpoint designed for access control decisions.
///
/// # Endpoint
/// `POST /api/v1/rbac/check`
///
/// # Request Body
/// ```json
/// {
///   "user_id": "user-123",
///   "permission": "read"
/// }
/// ```
///
/// # Responses
/// - `200 OK` - Returns permission check result
/// - `400 Bad Request` - Invalid input
/// - `500 Internal Server Error` - Database error
///
/// # Response Body
/// ```json
/// {
///   "allowed": true
/// }
/// ```
pub async fn check_permission(
    State(service): State<Arc<RbacService>>,
    Json(payload): Json<CheckPermissionRequest>,
) -> impl IntoResponse {
    match service
        .check_permission(payload.user_id, payload.permission)
        .await
    {
        Ok(allowed) => response::success(
            MSG_PERMISSION_CHECK,
            Some(CheckPermissionResponse { allowed }),
        ),
        Err(e) => e.into_response(),
    }
}
