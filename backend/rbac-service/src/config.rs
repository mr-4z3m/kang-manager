use dotenvy::dotenv;
use std::env;
use tracing::info;

#[derive(Clone)]
pub struct Config {
    #[allow(dead_code)]
    pub database_url: String,
    pub port: u16,
    pub allowed_origins: String,
    pub allowed_headers: String,
}

impl Config {
    pub fn from_env() -> Self {
        dotenv().ok();

        let database_url = env::var("DATABASE_URL").expect("DATABASE_URL must be set");
        let port = env::var("PORT")
            .unwrap_or_else(|_| "8082".to_string())
            .parse::<u16>()
            .expect("PORT must be a valid number");

        let allowed_origins = env::var("CORS_ALLOWED_ORIGINS").unwrap_or_else(|_| "*".to_string());
        let allowed_headers = env::var("CORS_ALLOWED_HEADERS").unwrap_or_else(|_| "Content-Type,Authorization".to_string());

        info!("Configuration loaded");

        Self {
            database_url,
            port,
            allowed_origins,
            allowed_headers,
        }
    }
}
