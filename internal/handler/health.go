package handler

import (
	"encoding/json"
	"net/http"
	"time"
)

var startTime = time.Now()

func Health(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]any{
		"status":   "ok",
		"uptime_s": int(time.Since(startTime).Seconds()),
	})
}
