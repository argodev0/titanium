module github.com/titanium-trading/backend

go 1.23

require (
	github.com/gofiber/fiber/v3 v3.0.0-beta.4
	github.com/gorm.io/driver/postgres v1.5.11
	github.com/gorm.io/gorm v1.25.12
	github.com/redis/go-redis/v9 v9.7.0
	github.com/spf13/viper v1.19.0
	github.com/google/uuid v1.6.0
	github.com/rs/cors v1.11.1
	go.uber.org/zap v1.27.0
	nhooyr.io/websocket v1.8.17
	go.opentelemetry.io/otel v1.33.0
	go.opentelemetry.io/otel/trace v1.33.0
	go.opentelemetry.io/otel/exporters/otlp/otlptrace v1.33.0
	go.opentelemetry.io/otel/sdk v1.33.0
	github.com/stretchr/testify v1.10.0
)
