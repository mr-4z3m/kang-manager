use crate::error::AppError;
use crate::models::Role;
use async_trait::async_trait;
use sqlx::PgPool;
use uuid::Uuid;

#[cfg_attr(test, mockall::automock)]
#[async_trait]
pub trait RbacRepository: Send + Sync {
    async fn create_role(
        &self,
        name: String,
        description: Option<String>,
        permissions: Vec<String>,
    ) -> Result<Role, AppError>;
    async fn list_roles(&self) -> Result<Vec<Role>, AppError>;
    async fn assign_role(&self, user_id: String, role_ids: Vec<Uuid>) -> Result<(), AppError>;
    async fn get_user_roles_and_permissions(
        &self,
        user_id: String,
    ) -> Result<Vec<(String, Vec<String>)>, AppError>;
    async fn check_permission(&self, user_id: String, permission: String)
        -> Result<bool, AppError>;
}

pub struct RbacRepositoryImpl {
    pool: PgPool,
}

impl RbacRepositoryImpl {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl RbacRepository for RbacRepositoryImpl {
    /// Creates a new role with parameterized query (safe from SQL injection)
    async fn create_role(
        &self,
        name: String,
        description: Option<String>,
        permissions: Vec<String>,
    ) -> Result<Role, AppError> {
        let role = sqlx::query_as::<_, Role>(
            r#"
            INSERT INTO roles (name, description, permissions)
            VALUES ($1, $2, $3)
            RETURNING id, name, description, permissions, created_at, updated_at
            "#,
        )
        .bind(name)
        .bind(description)
        .bind(&permissions)
        .fetch_one(&self.pool)
        .await?;

        Ok(role)
    }

    /// Lists all roles
    async fn list_roles(&self) -> Result<Vec<Role>, AppError> {
        let roles = sqlx::query_as::<_, Role>(
            r#"
            SELECT id, name, description, permissions, created_at, updated_at
            FROM roles
            ORDER BY created_at DESC
            "#,
        )
        .fetch_all(&self.pool)
        .await?;

        Ok(roles)
    }

    /// Assigns roles to a user with parameterized query (safe from SQL injection)
    async fn assign_role(&self, user_id: String, role_ids: Vec<Uuid>) -> Result<(), AppError> {
        let mut tx = self.pool.begin().await?;

        for role_id in role_ids {
            sqlx::query(
                r#"
                INSERT INTO user_roles (user_id, role_id)
                VALUES ($1, $2)
                ON CONFLICT (user_id, role_id) DO NOTHING
                "#,
            )
            .bind(&user_id)
            .bind(role_id)
            .execute(&mut *tx)
            .await?;
        }

        tx.commit().await?;
        Ok(())
    }

    /// Retrieves user roles and permissions with parameterized query
    async fn get_user_roles_and_permissions(
        &self,
        user_id: String,
    ) -> Result<Vec<(String, Vec<String>)>, AppError> {
        #[derive(sqlx::FromRow)]
        struct PermissionRow {
            name: String,
            permissions: Vec<String>,
        }

        let rows = sqlx::query_as::<_, PermissionRow>(
            r#"
            SELECT r.name, r.permissions
            FROM roles r
            JOIN user_roles ur ON r.id = ur.role_id
            WHERE ur.user_id = $1
            "#,
        )
        .bind(user_id)
        .fetch_all(&self.pool)
        .await?;

        Ok(rows.into_iter().map(|r| (r.name, r.permissions)).collect())
    }

    /// Checks if user has permission with parameterized query
    async fn check_permission(
        &self,
        user_id: String,
        permission: String,
    ) -> Result<bool, AppError> {
        #[derive(sqlx::FromRow)]
        struct ExistsRow {
            #[allow(dead_code)]
            exists: Option<i32>,
        }

        let result = sqlx::query_as::<_, ExistsRow>(
            r#"
            SELECT 1 as exists
            FROM roles r
            JOIN user_roles ur ON r.id = ur.role_id
            WHERE ur.user_id = $1 AND $2 = ANY(r.permissions)
            LIMIT 1
            "#,
        )
        .bind(user_id)
        .bind(permission)
        .fetch_optional(&self.pool)
        .await?;

        Ok(result.is_some())
    }
}
