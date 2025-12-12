use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde::Serialize;
use serde_json::Value;

#[derive(Serialize)]
pub struct ApiResponse<T, E> {
    pub success: bool,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub data: Option<T>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<E>,
}

pub fn success<T: Serialize>(message: &str, data: Option<T>) -> Response {
    (
        StatusCode::OK,
        Json(ApiResponse {
            success: true,
            message: message.to_string(),
            data,
            error: None::<Value>,
        }),
    )
        .into_response()
}

#[allow(dead_code)]
pub fn error<E: Serialize>(code: StatusCode, message: &str, err: Option<E>) -> Response {
    (
        code,
        Json(ApiResponse {
            success: false,
            message: message.to_string(),
            data: None::<Value>,
            error: err,
        }),
    )
        .into_response()
}
