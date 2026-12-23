#!/usr/bin/env bash
# Copyright (c) 2026 Eta Helix. All Rights Reserved.
# PROPRIETARY & CONFIDENTIAL — DO NOT COPY.

set -euo pipefail
mkdir -p release

echo "Building Go Windows (.exe) and Linux (amd64)..."
GOOS=windows GOARCH=amd64 go build -ldflags="-s -w" -o release/LawExplorer-windows-amd64.exe main.go
GOOS=linux GOARCH=amd64 go build -ldflags="-s -w" -o release/LawExplorer-linux-amd64 main.go

if command -v cargo >/dev/null 2>&1; then
  echo "Building Rust native binary..."
  cargo build --manifest-path rust/Cargo.toml --release
  cp rust/target/release/lawexplorer-rust release/lawexplorer-rust-local || true
else
  echo "cargo not found locally. Use .github/workflows/release.yml for full EXE/Linux/APK/IPA builds."
fi

echo "Release artifacts ready in ./release"
