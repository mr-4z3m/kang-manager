use axum::{
    extract::Request,
    middleware::{self, Next},
    response::IntoResponse,
    routing::{get, post},
    Router,
};
use std::net::SocketAddr;
use std::sync::Arc;
use std::time::Instant;
use tracing::info;
use tracing_subscriber::EnvFilter;
use axum::http;

mod config;
mod db;
mod error;
mod handlers;
mod logger;
mod models;
mod repositories;
mod response;
mod services;

use config::Config;
use repositories::RbacRepositoryImpl;
use services::RbacService;

#[tokio::main]
async fn main() {
    // Initialize Logger with custom JSON formatter
    tracing_subscriber::fmt()
        .event_format(logger::CustomJsonFormatter)
        .with_env_filter(
            EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info")),
        )
        .init();

    // Load Config
    let config = Config::from_env();

    // Connect to Database
    let pool = db::connect().await;

    // Initialize Layers
    let repo = Arc::new(RbacRepositoryImpl::new(pool));
    let service = Arc::new(RbacService::new(repo));

    let app = Router::new()
        .route("/health", get(health_check))
        .route(
            "/api/v1/rbac/roles",
            post(handlers::create_role).get(handlers::list_roles),
        )
        .route(
            "/api/v1/rbac/users/:user_id/roles",
            post(handlers::assign_role),
        )
        .route(
            "/api/v1/rbac/users/:user_id/permissions",
            get(handlers::get_user_permissions),
        )
        .route("/api/v1/rbac/check", post(handlers::check_permission))
        .with_state(service)
        .layer(middleware::from_fn(logging_middleware))
        .layer(
            tower_http::cors::CorsLayer::new()
                .allow_origin(tower_http::cors::Any) // For simplicity, allowing Any for now, or implement parsing
                .allow_methods([
                    http::Method::GET,
                    http::Method::POST,
                    http::Method::PUT,
                    http::Method::DELETE,
                    http::Method::OPTIONS,
                ])
                .allow_headers(tower_http::cors::Any),
        );

    let addr = SocketAddr::from(([0, 0, 0, 0], config.port));
    info!(
        service = "rbac-service",
        "RBAC Service listening on port {}", config.port
    );

    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}

async fn health_check() -> impl IntoResponse {
    response::success("RBAC Service is healthy", None::<serde_json::Value>)
}

async fn logging_middleware(req: Request, next: Next) -> impl IntoResponse {
    let method = req.method().clone();
    let path = req.uri().path().to_string();
    let start = Instant::now();

    let response = next.run(req).await;

    let duration = start.elapsed();
    let status = response.status().as_u16();

    info!(
        service = "rbac-service",
        method = %method,
        path = %path,
        status = status,
        duration_ms = duration.as_millis(),
        "Request processed"
    );

    response
}
