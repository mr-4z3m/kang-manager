package logger

import (
	"os"
	"time"

	"github.com/rs/zerolog"
)

type Logger struct {
	zlog zerolog.Logger
}

type ServiceHook struct {
	ServiceName string
}

func (h ServiceHook) Run(e *zerolog.Event, level zerolog.Level, msg string) {
	e.Str("service", h.ServiceName)
}

func New(serviceName string) *Logger {
	zerolog.TimeFieldFormat = time.RFC3339
	zlog := zerolog.New(os.Stdout).With().
		Timestamp().
		Logger().
		Hook(ServiceHook{ServiceName: serviceName})

	return &Logger{zlog: zlog}
}

func (l *Logger) Info(msg string) {
	l.zlog.Info().Msg(msg)
}

func (l *Logger) Error(msg string, err error) {
	l.zlog.Error().Err(err).Msg(msg)
}

func (l *Logger) InfoWithContext(msg string, fields map[string]interface{}) {
	event := l.zlog.Info()
	for k, v := range fields {
		event.Interface(k, v)
	}
	event.Msg(msg)
}
