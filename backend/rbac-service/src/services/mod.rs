use crate::error::AppError;
use crate::models::{Role, UserPermissionsResponse};
use crate::repositories::RbacRepository;
use std::collections::HashSet;
use std::sync::Arc;
use uuid::Uuid;

/// Service layer for RBAC (Role-Based Access Control) operations.
///
/// This service encapsulates business logic for managing roles, permissions,
/// and user-role assignments. It validates inputs and delegates data access
/// to the repository layer.
pub struct RbacService {
    repo: Arc<dyn RbacRepository>,
}

impl RbacService {
    /// Creates a new instance of RbacService.
    ///
    /// # Arguments
    /// * `repo` - Repository implementation for data access
    pub fn new(repo: Arc<dyn RbacRepository>) -> Self {
        Self { repo }
    }

    /// Creates a new role with the specified permissions.
    ///
    /// # Arguments
    /// * `name` - The unique name of the role (must not be empty)
    /// * `description` - Optional description of the role
    /// * `permissions` - List of permission strings (must not be empty)
    ///
    /// # Returns
    /// * `Ok(Role)` - The created role with generated ID and timestamps
    /// * `Err(AppError::ValidationError)` - If input validation fails
    /// * `Err(AppError::DatabaseError)` - If database operation fails
    ///
    /// # Examples
    /// ```ignore
    /// let role = service.create_role(
    ///     "admin".to_string(),
    ///     Some("Administrator role".to_string()),
    ///     vec!["read".to_string(), "write".to_string()]
    /// ).await?;
    /// ```
    pub async fn create_role(
        &self,
        name: String,
        description: Option<String>,
        permissions: Vec<String>,
    ) -> Result<Role, AppError> {
        // Validation
        let trimmed_name = name.trim();
        if trimmed_name.is_empty() {
            return Err(AppError::ValidationError(
                "Role name cannot be empty".to_string(),
            ));
        }
        if permissions.is_empty() {
            return Err(AppError::ValidationError(
                "At least one permission is required".to_string(),
            ));
        }

        // Check for empty permissions
        if permissions.iter().any(|p| p.trim().is_empty()) {
            return Err(AppError::ValidationError(
                "Permission strings cannot be empty".to_string(),
            ));
        }

        tracing::info!(
            role_name = %trimmed_name,
            permissions_count = permissions.len(),
            "Creating new role"
        );

        self.repo
            .create_role(trimmed_name.to_string(), description, permissions)
            .await
    }

    /// Lists all roles.
    ///
    /// # Returns
    /// * `Ok(Vec<Role>)` - List of all roles
    /// * `Err(AppError::DatabaseError)` - If database operation fails
    pub async fn list_roles(&self) -> Result<Vec<Role>, AppError> {
        tracing::info!("Listing all roles");
        self.repo.list_roles().await
    }

    /// Assigns one or more roles to a user.
    ///
    /// # Arguments
    /// * `user_id` - The ID of the user (must not be empty)
    /// * `role_ids` - List of role UUIDs to assign (must not be empty)
    ///
    /// # Returns
    /// * `Ok(())` - If roles were successfully assigned
    /// * `Err(AppError::ValidationError)` - If input validation fails
    /// * `Err(AppError::DatabaseError)` - If database operation fails
    ///
    /// # Note
    /// This operation is idempotent - assigning the same role twice has no effect.
    pub async fn assign_role(&self, user_id: String, role_ids: Vec<Uuid>) -> Result<(), AppError> {
        // Validation
        if user_id.trim().is_empty() {
            return Err(AppError::ValidationError(
                "User ID cannot be empty".to_string(),
            ));
        }
        if role_ids.is_empty() {
            return Err(AppError::ValidationError(
                "At least one role ID is required".to_string(),
            ));
        }

        tracing::info!(
            user_id = %user_id,
            role_count = role_ids.len(),
            "Assigning roles to user"
        );

        self.repo.assign_role(user_id, role_ids).await
    }

    /// Retrieves all permissions for a specific user.
    ///
    /// This method aggregates permissions from all roles assigned to the user
    /// and returns a deduplicated list.
    ///
    /// # Arguments
    /// * `user_id` - The ID of the user (must not be empty)
    ///
    /// # Returns
    /// * `Ok(UserPermissionsResponse)` - Contains role names and unique permissions
    /// * `Err(AppError::ValidationError)` - If user_id is empty
    /// * `Err(AppError::DatabaseError)` - If database operation fails
    pub async fn get_user_permissions(
        &self,
        user_id: String,
    ) -> Result<UserPermissionsResponse, AppError> {
        // Validation
        if user_id.trim().is_empty() {
            return Err(AppError::ValidationError(
                "User ID cannot be empty".to_string(),
            ));
        }

        let roles_and_perms = self
            .repo
            .get_user_roles_and_permissions(user_id.clone())
            .await?;

        let mut roles = Vec::new();
        let mut permissions_set = HashSet::new();

        for (role_name, perms) in roles_and_perms {
            roles.push(role_name);
            for perm in perms {
                permissions_set.insert(perm);
            }
        }

        tracing::debug!(
            user_id = %user_id,
            role_count = roles.len(),
            permission_count = permissions_set.len(),
            "Retrieved user permissions"
        );

        Ok(UserPermissionsResponse {
            roles,
            permissions: permissions_set.into_iter().collect(),
        })
    }

    /// Checks if a user has a specific permission.
    ///
    /// This is a high-performance endpoint used for access control decisions.
    ///
    /// # Arguments
    /// * `user_id` - The ID of the user (must not be empty)
    /// * `permission` - The permission string to check (must not be empty)
    ///
    /// # Returns
    /// * `Ok(true)` - If the user has the permission
    /// * `Ok(false)` - If the user does not have the permission
    /// * `Err(AppError::ValidationError)` - If input validation fails
    /// * `Err(AppError::DatabaseError)` - If database operation fails
    pub async fn check_permission(
        &self,
        user_id: String,
        permission: String,
    ) -> Result<bool, AppError> {
        // Validation
        if user_id.trim().is_empty() {
            return Err(AppError::ValidationError(
                "User ID cannot be empty".to_string(),
            ));
        }
        if permission.trim().is_empty() {
            return Err(AppError::ValidationError(
                "Permission cannot be empty".to_string(),
            ));
        }

        let allowed = self
            .repo
            .check_permission(user_id.clone(), permission.clone())
            .await?;

        tracing::debug!(
            user_id = %user_id,
            permission = %permission,
            allowed = allowed,
            "Permission check completed"
        );

        Ok(allowed)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::Role;
    use crate::repositories::MockRbacRepository;
    use chrono::Utc;
    use uuid::Uuid;

    #[tokio::test]
    async fn test_create_role_success() {
        let mut mock_repo = MockRbacRepository::new();
        let role_id = Uuid::new_v4();
        let expected_role = Role {
            id: role_id,
            name: "admin".to_string(),
            description: Some("Admin role".to_string()),
            permissions: vec!["read".to_string(), "write".to_string()],
            created_at: Utc::now(),
            updated_at: Utc::now(),
        };

        mock_repo
            .expect_create_role()
            .withf(|name, desc, perms| {
                name == "admin" && desc == &Some("Admin role".to_string()) && perms.len() == 2
            })
            .times(1)
            .returning(move |_, _, _| Ok(expected_role.clone()));

        let service = RbacService::new(Arc::new(mock_repo));
        let result = service
            .create_role(
                "admin".to_string(),
                Some("Admin role".to_string()),
                vec!["read".to_string(), "write".to_string()],
            )
            .await;

        assert!(result.is_ok());
        let role = result.unwrap();
        assert_eq!(role.name, "admin");
        assert_eq!(role.permissions.len(), 2);
    }

    #[tokio::test]
    async fn test_create_role_empty_name() {
        let mock_repo = MockRbacRepository::new();
        let service = RbacService::new(Arc::new(mock_repo));

        let result = service
            .create_role("  ".to_string(), None, vec!["read".to_string()])
            .await;

        assert!(result.is_err());
        match result.unwrap_err() {
            AppError::ValidationError(msg) => assert!(msg.contains("name cannot be empty")),
            _ => panic!("Expected ValidationError"),
        }
    }

    #[tokio::test]
    async fn test_create_role_empty_permissions() {
        let mock_repo = MockRbacRepository::new();
        let service = RbacService::new(Arc::new(mock_repo));

        let result = service.create_role("admin".to_string(), None, vec![]).await;

        assert!(result.is_err());
        match result.unwrap_err() {
            AppError::ValidationError(msg) => assert!(msg.contains("At least one permission")),
            _ => panic!("Expected ValidationError"),
        }
    }

    #[tokio::test]
    async fn test_assign_role_success() {
        let mut mock_repo = MockRbacRepository::new();
        let role_ids = vec![Uuid::new_v4(), Uuid::new_v4()];
        let role_ids_clone = role_ids.clone();

        mock_repo
            .expect_assign_role()
            .withf(move |user_id, ids| user_id == "user-123" && ids == &role_ids_clone)
            .times(1)
            .returning(|_, _| Ok(()));

        let service = RbacService::new(Arc::new(mock_repo));
        let result = service.assign_role("user-123".to_string(), role_ids).await;

        assert!(result.is_ok());
    }

    #[tokio::test]
    async fn test_get_user_permissions_deduplication() {
        let mut mock_repo = MockRbacRepository::new();

        mock_repo
            .expect_get_user_roles_and_permissions()
            .with(mockall::predicate::eq("user-123".to_string()))
            .times(1)
            .returning(|_| {
                Ok(vec![
                    (
                        "admin".to_string(),
                        vec!["read".to_string(), "write".to_string()],
                    ),
                    (
                        "editor".to_string(),
                        vec!["read".to_string(), "edit".to_string()],
                    ),
                ])
            });

        let service = RbacService::new(Arc::new(mock_repo));
        let result = service.get_user_permissions("user-123".to_string()).await;

        assert!(result.is_ok());
        let response = result.unwrap();
        assert_eq!(response.roles.len(), 2);
        // Should have 3 unique permissions: read, write, edit
        assert_eq!(response.permissions.len(), 3);
        assert!(response.permissions.contains(&"read".to_string()));
        assert!(response.permissions.contains(&"write".to_string()));
        assert!(response.permissions.contains(&"edit".to_string()));
    }

    #[tokio::test]
    async fn test_check_permission_allowed() {
        let mut mock_repo = MockRbacRepository::new();

        mock_repo
            .expect_check_permission()
            .with(
                mockall::predicate::eq("user-123".to_string()),
                mockall::predicate::eq("read".to_string()),
            )
            .times(1)
            .returning(|_, _| Ok(true));

        let service = RbacService::new(Arc::new(mock_repo));
        let result = service
            .check_permission("user-123".to_string(), "read".to_string())
            .await;

        assert!(result.is_ok());
        assert_eq!(result.unwrap(), true);
    }

    #[tokio::test]
    async fn test_check_permission_denied() {
        let mut mock_repo = MockRbacRepository::new();

        mock_repo
            .expect_check_permission()
            .with(
                mockall::predicate::eq("user-123".to_string()),
                mockall::predicate::eq("delete".to_string()),
            )
            .times(1)
            .returning(|_, _| Ok(false));

        let service = RbacService::new(Arc::new(mock_repo));
        let result = service
            .check_permission("user-123".to_string(), "delete".to_string())
            .await;

        assert!(result.is_ok());
        assert_eq!(result.unwrap(), false);
    }

    #[tokio::test]
    async fn test_list_roles() {
        let mut mock_repo = MockRbacRepository::new();
        let expected_roles = vec![
            Role {
                id: Uuid::new_v4(),
                name: "admin".to_string(),
                description: Some("Admin role".to_string()),
                permissions: vec!["read".to_string(), "write".to_string()],
                created_at: Utc::now(),
                updated_at: Utc::now(),
            },
            Role {
                id: Uuid::new_v4(),
                name: "editor".to_string(),
                description: Some("Editor role".to_string()),
                permissions: vec!["read".to_string()],
                created_at: Utc::now(),
                updated_at: Utc::now(),
            },
        ];
        let expected_roles_clone = expected_roles.clone();

        mock_repo
            .expect_list_roles()
            .times(1)
            .returning(move || Ok(expected_roles_clone.clone()));

        let service = RbacService::new(Arc::new(mock_repo));
        let result = service.list_roles().await;

        assert!(result.is_ok());
        let roles = result.unwrap();
        assert_eq!(roles.len(), 2);
        assert_eq!(roles[0].name, "admin");
        assert_eq!(roles[1].name, "editor");
    }
}
