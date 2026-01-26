package logger

import (
	"context"

	"go.uber.org/zap"
	"go.uber.org/zap/zapcore"
)

var globalLogger *zap.SugaredLogger

// Initialize creates and configures the global logger
func Initialize(logLevel string) error {
	var config zap.Config

	switch logLevel {
	case "debug":
		config = zap.NewDevelopmentConfig()
		config.Level = zap.NewAtomicLevelAt(zapcore.DebugLevel)
	case "info":
		config = zap.NewProductionConfig()
		config.Level = zap.NewAtomicLevelAt(zapcore.InfoLevel)
	case "warn":
		config = zap.NewProductionConfig()
		config.Level = zap.NewAtomicLevelAt(zapcore.WarnLevel)
	case "error":
		config = zap.NewProductionConfig()
		config.Level = zap.NewAtomicLevelAt(zapcore.ErrorLevel)
	default:
		config = zap.NewProductionConfig()
	}

	config.Encoding = "json"
	config.EncoderConfig.EncodeTime = zapcore.ISO8601TimeEncoder
	config.EncoderConfig.EncodeDuration = zapcore.StringDurationEncoder
	config.EncoderConfig.EncodeCaller = zapcore.ShortCallerEncoder
	config.DisableCaller = false
	// Only show stacktrace for error level and above
	config.DisableStacktrace = true
	config.OutputPaths = []string{"stdout"}
	config.ErrorOutputPaths = []string{"stderr"}

	logger, err := config.Build(
		zap.AddStacktrace(zapcore.ErrorLevel),
	)
	if err != nil {
		return err
	}

	globalLogger = logger.Sugar()
	return nil
}

// Get returns the global logger
func Get() *zap.SugaredLogger {
	if globalLogger == nil {
		Initialize("info")
	}
	return globalLogger
}

// Sync flushes any buffered log entries
func Sync() error {
	if globalLogger != nil {
		return globalLogger.Sync()
	}
	return nil
}

// WithContext returns a logger with context fields
func WithContext(ctx context.Context) *zap.SugaredLogger {
	return Get()
}

// Info logs an info level message
func Info(msg string, fields ...interface{}) {
	Get().Infow(msg, fields...)
}

// Debug logs a debug level message
func Debug(msg string, fields ...interface{}) {
	Get().Debugw(msg, fields...)
}

// Warn logs a warning level message
func Warn(msg string, fields ...interface{}) {
	Get().Warnw(msg, fields...)
}

// Error logs an error level message
func Error(msg string, fields ...interface{}) {
	Get().Errorw(msg, fields...)
}

// Fatal logs a fatal level message and exits
func Fatal(msg string, fields ...interface{}) {
	Get().Fatalw(msg, fields...)
}
