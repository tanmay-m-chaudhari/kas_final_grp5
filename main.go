package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"time"

	"api-gateway/internal/config"
	"api-gateway/internal/handler"
	"api-gateway/internal/middleware"
	"api-gateway/internal/proxy"
)

func main() {
	cfg := config.Load()

	upstreams := map[string]string{
		"users":    cfg.UsersServiceURL,
		"products": cfg.ProductsServiceURL,
		"orders":   cfg.OrdersServiceURL,
	}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", handler.Health)

	for name, target := range upstreams {
		rp, err := proxy.New(target, cfg.UpstreamTimeoutMs)
		if err != nil {
			fmt.Fprintf(os.Stderr, "proxy init error for %s: %v\n", name, err)
			os.Exit(1)
		}
		captured := name
		mux.Handle(
			"/api/"+captured+"/",
			http.StripPrefix("/api/"+captured, rp),
		)
	}

	mux.HandleFunc("/api/", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusNotFound)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": "unknown service"})
	})

	rl := middleware.NewRateLimiter(cfg.RateLimitRPS, cfg.RateLimitBurst)

	var h http.Handler = mux
	h = middleware.Logger(cfg.LogLevel)(h)
	h = middleware.CORS(cfg.CORSOrigin)(h)
	h = rl.Middleware()(h)

	srv := &http.Server{
		Addr:         ":" + cfg.Port,
		Handler:      h,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: time.Duration(cfg.UpstreamTimeoutMs+5000) * time.Millisecond,
		IdleTimeout:  60 * time.Second,
	}

	if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		fmt.Fprintf(os.Stderr, "server error: %v\n", err)
		os.Exit(1)
	}
}
