# Copyright (c) 2026 Eta Helix. All Rights Reserved.
# PROPRIETARY & CONFIDENTIAL — DO NOT COPY.

$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path release | Out-Null

Write-Host "Building Go Windows (.exe)..."
$env:GOOS = "windows"
$env:GOARCH = "amd64"
go build -ldflags="-s -w" -o release/LawExplorer-windows-amd64.exe main.go

Write-Host "Building Go Linux (amd64)..."
$env:GOOS = "linux"
$env:GOARCH = "amd64"
go build -ldflags="-s -w" -o release/LawExplorer-linux-amd64 main.go

if (Get-Command cargo -ErrorAction SilentlyContinue) {
    Write-Host "Building Rust native binary..."
    cargo build --manifest-path rust/Cargo.toml --release
    if (Test-Path "rust/target/release/lawexplorer-rust.exe") {
        Copy-Item "rust/target/release/lawexplorer-rust.exe" "release/lawexplorer-rust-windows-amd64.exe" -Force
    }
} else {
    Write-Warning "Rust (cargo) not installed locally. Use GitHub Actions Release workflow for Rust Windows/Linux/APK/IPA builds."
}

Write-Host "Release artifacts ready in ./release"
