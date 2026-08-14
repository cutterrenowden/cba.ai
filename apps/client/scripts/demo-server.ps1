# YC demo server: the exact environment the recording expects, one command.
#   powershell -File apps/client/scripts/demo-server.ps1
# Requires the cba-layer1-pg container on port 5433 (docker start cba-layer1-pg).
$env:DATABASE_URL = "postgresql://cba:cba@localhost:5433/cba?schema=public"
$env:AUTH_SECRET = "yc-demo-secret-0123456789abcdef"
$env:INTEGRATION_CREDENTIALS_KEY = "yc-demo-integration-key-16"
$env:APP_URL = "http://localhost:3000"
$env:DEMO_JIRA = "1"
Set-Location (Join-Path $PSScriptRoot "..\..\..")
pnpm dev:client
