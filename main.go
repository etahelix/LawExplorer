// Copyright (c) 2026 Eta Helix. All Rights Reserved.
// PROPRIETARY & CONFIDENTIAL — DO NOT COPY, REDISTRIBUTE, OR MODIFY WITHOUT WRITTEN PERMISSION.

package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"strings"
)

type UpdateManifest struct {
	AppName       string   `json:"appName"`
	LatestVersion string   `json:"latestVersion"`
	MinVersion    string   `json:"minVersion"`
	ForceUpdate   bool     `json:"forceUpdate"`
	ApkURL        string   `json:"apkUrl"`
	ApkSizeLabel  string   `json:"apkSizeLabel,omitempty"`
	PublishedAt   string   `json:"publishedAt"`
	ReleaseNotes  []string `json:"releaseNotes"`
	Source        string   `json:"source"`
}

func envOrDefault(key, fallback string) string {
	val := strings.TrimSpace(os.Getenv(key))
	if val == "" {
		return fallback
	}
	return val
}

func parseReleaseNotes() []string {
	raw := strings.TrimSpace(os.Getenv("APP_RELEASE_NOTES"))
	if raw == "" {
		return []string{
			"Redesigned mobile layout and dark language menu",
			"Added Beauty of India gallery and 28 States & 8 UTs atlas",
			"Added Gemini-powered LawExplorer Guide helper",
		}
	}
	parts := strings.Split(raw, "|")
	notes := make([]string, 0, len(parts))
	for _, p := range parts {
		if trimmed := strings.TrimSpace(p); trimmed != "" {
			notes = append(notes, trimmed)
		}
	}
	return notes
}

func setCORSHeaders(w http.ResponseWriter) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
}

func handleHealth(w http.ResponseWriter, r *http.Request) {
	setCORSHeaders(w)
	fmt.Fprintf(w, "LawExplorer Go service is running (%s/%s) | © 2026 Eta Helix — DO NOT COPY\n", runtime.GOOS, runtime.GOARCH)
}

func handleAppUpdate(w http.ResponseWriter, r *http.Request) {
	setCORSHeaders(w)
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusNoContent)
		return
	}
	if r.Method != http.MethodGet {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusMethodNotAllowed)
		_ = json.NewEncoder(w).Encode(map[string]any{
			"success": false,
			"message": "Method Not Allowed",
		})
		return
	}

	latest := envOrDefault("APP_LATEST_VERSION", "1.0.0")
	minVer := envOrDefault("APP_MIN_VERSION", "1.0.0")
	force := strings.EqualFold(envOrDefault("APP_FORCE_UPDATE", "false"), "true")
	apkURL := envOrDefault("APP_APK_URL", "/api/app-update/download")
	apkSize := strings.TrimSpace(os.Getenv("APP_APK_SIZE_LABEL"))
	publishedAt := envOrDefault("APP_RELEASE_DATE", "2026-12-23")

	manifest := UpdateManifest{
		AppName:       "LawExplorer",
		LatestVersion: latest,
		MinVersion:    minVer,
		ForceUpdate:   force,
		ApkURL:        apkURL,
		ApkSizeLabel:  apkSize,
		PublishedAt:   publishedAt,
		ReleaseNotes:  parseReleaseNotes(),
		Source:        "go-server",
	}

	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	_ = json.NewEncoder(w).Encode(manifest)
}

func handleApkDownload(w http.ResponseWriter, r *http.Request) {
	setCORSHeaders(w)
	if r.Method != http.MethodGet {
		http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
		return
	}

	externalURL := strings.TrimSpace(os.Getenv("APP_APK_URL"))
	if externalURL != "" && (strings.HasPrefix(externalURL, "https://") || strings.HasPrefix(externalURL, "http://")) {
		http.Redirect(w, r, externalURL, http.StatusFound)
		return
	}

	apkPath := envOrDefault("APP_APK_PATH", filepath.Join("release", "LawExplorer.apk"))
	if info, err := os.Stat(apkPath); err == nil && !info.IsDir() {
		w.Header().Set("Content-Type", "application/vnd.android.package-archive")
		w.Header().Set("Content-Disposition", `attachment; filename="LawExplorer.apk"`)
		http.ServeFile(w, r, apkPath)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusNotFound)
	_ = json.NewEncoder(w).Encode(map[string]any{
		"success": false,
		"message": "No APK file found. Place LawExplorer.apk in release/ or set APP_APK_URL on the Go server.",
	})
}

func main() {
	port := envOrDefault("PORT", "8080")
	if !strings.HasPrefix(port, ":") {
		port = ":" + port
	}

	http.HandleFunc("/health", handleHealth)
	http.HandleFunc("/api/app-update", handleAppUpdate)
	http.HandleFunc("/api/app-update/download", handleApkDownload)

	fmt.Printf("LawExplorer Go service listening on %s (%s/%s)\n", port, runtime.GOOS, runtime.GOARCH)
	fmt.Println("Notice: © 2026 Eta Helix. All Rights Reserved. DO NOT COPY.")
	if err := http.ListenAndServe(port, nil); err != nil {
		panic(err)
	}
}
