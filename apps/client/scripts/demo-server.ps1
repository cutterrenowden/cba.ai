# YC demo server (PRODUCTION MODE - no dev-worker instability on camera).
#   powershell -File apps/client/scripts/demo-server.ps1
# Requires: cba-layer1-pg container on 5433 (docker start cba-layer1-pg)
# and a one-time build: pnpm --filter @cba/client build
$env:DATABASE_URL = "postgresql://cba:cba@localhost:5433/cba?schema=public"
$env:AUTH_SECRET = "yc-demo-secret-0123456789abcdef-0123456789abcdef"
$env:INTEGRATION_CREDENTIALS_KEY = "yc-demo-integration-key-16"
$env:APP_URL = "http://localhost:3000"
$env:DEMO_JIRA = "1"
$env:RESEND_API_KEY = "demo-local-no-emails"
$env:AUTH_EMAIL_FROM = "architect@meridian-demo.local"
Set-Location (Join-Path $PSScriptRoot "..")
npx next start -p 3000
