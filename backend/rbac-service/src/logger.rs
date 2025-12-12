use chrono::Local;
use tracing::{Event, Subscriber};
use tracing_subscriber::fmt::{format::Writer, FmtContext, FormatEvent, FormatFields};
use tracing_subscriber::registry::LookupSpan;

pub struct CustomJsonFormatter;

impl<S, N> FormatEvent<S, N> for CustomJsonFormatter
where
    S: Subscriber + for<'a> LookupSpan<'a>,
    N: for<'a> FormatFields<'a> + 'static,
{
    fn format_event(
        &self,
        _ctx: &FmtContext<'_, S, N>,
        mut writer: Writer<'_>,
        event: &Event<'_>,
    ) -> std::fmt::Result {
        let metadata = event.metadata();
        let level = metadata.level().to_string().to_lowercase();

        // Format time without nanoseconds: 2025-11-27T22:55:43+07:00
        let time = Local::now().format("%Y-%m-%dT%H:%M:%S%:z").to_string();

        // Extract fields
        let mut service = String::from("rbac-service");
        let mut message = String::new();
        let mut extra_fields = Vec::new();

        let mut visitor = JsonVisitor {
            service: &mut service,
            message: &mut message,
            extra_fields: &mut extra_fields,
        };

        event.record(&mut visitor);

        // Manually construct JSON string to guarantee order
        write!(
            writer,
            r#"{{"level":"{}","time":"{}","service":"{}","message":"{}""#,
            level, time, service, message
        )?;

        // Add extra fields
        for (k, v) in extra_fields {
            write!(writer, r#","{}":"{}""#, k, v)?;
        }

        writeln!(writer, "}}")?;
        Ok(())
    }
}

struct JsonVisitor<'a> {
    service: &'a mut String,
    message: &'a mut String,
    extra_fields: &'a mut Vec<(String, String)>,
}

impl<'a> tracing::field::Visit for JsonVisitor<'a> {
    fn record_debug(&mut self, field: &tracing::field::Field, value: &dyn std::fmt::Debug) {
        let name = field.name();
        let value_str = format!("{:?}", value);

        match name {
            "service" => {
                *self.service = value_str.trim_matches('"').to_string();
            }
            "message" => {
                *self.message = value_str.trim_matches('"').to_string();
            }
            _ => {
                self.extra_fields
                    .push((name.to_string(), value_str.trim_matches('"').to_string()));
            }
        }
    }

    fn record_str(&mut self, field: &tracing::field::Field, value: &str) {
        let name = field.name();
        match name {
            "service" => {
                *self.service = value.to_string();
            }
            "message" => {
                *self.message = value.to_string();
            }
            _ => {
                self.extra_fields
                    .push((name.to_string(), value.to_string()));
            }
        }
    }

    fn record_i64(&mut self, field: &tracing::field::Field, value: i64) {
        if field.name() != "service" && field.name() != "message" {
            self.extra_fields
                .push((field.name().to_string(), value.to_string()));
        }
    }

    fn record_u64(&mut self, field: &tracing::field::Field, value: u64) {
        if field.name() != "service" && field.name() != "message" {
            self.extra_fields
                .push((field.name().to_string(), value.to_string()));
        }
    }

    fn record_bool(&mut self, field: &tracing::field::Field, value: bool) {
        if field.name() != "service" && field.name() != "message" {
            self.extra_fields
                .push((field.name().to_string(), value.to_string()));
        }
    }
}
