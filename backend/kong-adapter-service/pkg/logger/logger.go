package logger

import (
	"encoding/json"
	"fmt"
	"os"
	"time"
)

type Logger struct {
	serviceName string
}

// New creates a new logger instance with the specified service name.
// The logger outputs JSON formatted logs with consistent field ordering:
// level, time, service, message
func New(serviceName string) *Logger {
	return &Logger{serviceName: serviceName}
}

// logJSON writes a log entry with guaranteed field order
func (l *Logger) logJSON(level, message string, fields map[string]interface{}) {
	// Build JSON manually to guarantee field order
	fmt.Fprintf(os.Stdout, `{"level":"%s","time":"%s","service":"%s","message":"%s"`,
		level,
		time.Now().Format(time.RFC3339),
		l.serviceName,
		message,
	)

	// Add extra fields if any
	for k, v := range fields {
		jsonValue, _ := json.Marshal(v)
		fmt.Fprintf(os.Stdout, `,"%s":%s`, k, jsonValue)
	}

	fmt.Fprintln(os.Stdout, "}")
}

func (l *Logger) Info(msg string) {
	l.logJSON("info", msg, nil)
}

func (l *Logger) Warn(msg string) {
	l.logJSON("warn", msg, nil)
}

func (l *Logger) Error(msg string, err error) {
	fields := map[string]interface{}{}
	if err != nil {
		fields["error"] = err.Error()
	}
	l.logJSON("error", msg, fields)
}

func (l *Logger) InfoWithContext(msg string, fields map[string]interface{}) {
	l.logJSON("info", msg, fields)
}
