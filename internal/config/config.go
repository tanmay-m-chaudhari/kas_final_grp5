package config

import (
	"os"
	"strconv"
)

type Config struct {
	Port               string
	UpstreamTimeoutMs  int
	RateLimitRPS       int
	RateLimitBurst     int
	LogLevel           string
	CORSOrigin         string
	UsersServiceURL    string
	ProductsServiceURL string
	OrdersServiceURL   string
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func getEnvInt(key string, fallback int) int {
	if v := os.Getenv(key); v != "" {
		if n, err := strconv.Atoi(v); err == nil {
			return n
		}
	}
	return fallback
}

func Load() *Config {
	return &Config{
		Port:               getEnv("PORT", "8080"),
		UpstreamTimeoutMs:  getEnvInt("UPSTREAM_TIMEOUT_MS", 5000),
		RateLimitRPS:       getEnvInt("RATE_LIMIT_RPS", 50),
		RateLimitBurst:     getEnvInt("RATE_LIMIT_BURST", 100),
		LogLevel:           getEnv("LOG_LEVEL", "info"),
		CORSOrigin:         getEnv("CORS_ORIGIN", "*"),
		UsersServiceURL:    getEnv("USERS_SERVICE_URL", "http://localhost:4001"),
		ProductsServiceURL: getEnv("PRODUCTS_SERVICE_URL", "http://localhost:4002"),
		OrdersServiceURL:   getEnv("ORDERS_SERVICE_URL", "http://localhost:4003"),
	}
}
