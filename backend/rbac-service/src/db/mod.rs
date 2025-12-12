use sqlx::postgres::{PgPool, PgPoolOptions};
use std::env;
use tracing::info;

/// Establishes a connection pool to the PostgreSQL database and runs migrations.
///
/// This function is the entry point for database interaction. It ensures that
/// the database schema is up-to-date before the application starts serving requests.
pub async fn connect() -> PgPool {
    let db_url = env::var("DATABASE_URL").expect("DATABASE_URL must be set");

    let pool = PgPoolOptions::new()
        .max_connections(5)
        .connect(&db_url)
        .await
        .expect("Failed to connect to database");

    info!(service = "rbac-service", "Connected to database");

    // Run migrations using sqlx::migrate!
    // This will look for SQL files in the "migrations" directory at compile time
    // and embed them into the binary. At runtime, it applies pending migrations.
    sqlx::migrate!()
        .run(&pool)
        .await
        .expect("Failed to run database migrations");

    info!(service = "rbac-service", "Migrations complete!");

    pool
}
