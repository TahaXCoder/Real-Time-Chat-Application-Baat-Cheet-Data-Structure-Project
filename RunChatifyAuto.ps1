# RunChatifyAuto.ps1 - BaatCheet launcher with Cloudflare tunnels

# Use paths relative to this script so renaming the parent folder is safe
$scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendPath = Join-Path $scriptRoot "server"
$frontendPath = Join-Path $scriptRoot "frontend"

Write-Host "=== BaatCheet Auto Launcher ===" -ForegroundColor Cyan

# Find cloudflared
$cloudflared = "C:\Program Files (x86)\cloudflared\cloudflared.exe"

if (-not (Test-Path $cloudflared)) {
    Write-Host "ERROR: cloudflared not found at $cloudflared" -ForegroundColor Red
    exit 1
}

Write-Host "Found cloudflared: $cloudflared" -ForegroundColor Green

# Function to find free port
function Get-FreePort {
    param([int]$startPort)
    $port = $startPort
    while ($port -lt 9000) {
        try {
            $tcpConn = Get-NetTCPConnection -LocalPort $port -ErrorAction Stop 2>$null
            $port++
        }
        catch {
            return $port
        }
    }
    return $startPort
}

# Get free ports
$backendPort = Get-FreePort 5001
$frontendPort = Get-FreePort 3000

Write-Host "Backend will run on: localhost:$backendPort" -ForegroundColor Yellow
Write-Host "Frontend will run on: localhost:$frontendPort" -ForegroundColor Yellow

# Cleanup function
function Cleanup {
    Write-Host "Shutting down services..." -ForegroundColor Magenta
    Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force
    Get-Process cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force
    Write-Host "Done." -ForegroundColor Green
}

trap { Cleanup; exit 1 }

# Start Backend Server
Write-Host "[1/5] Starting backend server..." -ForegroundColor Cyan
$backendCmd = "cd '$backendPath'; npm start"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $backendCmd -PassThru | Out-Null
Start-Sleep -Seconds 6
Write-Host "Backend started on port $backendPort" -ForegroundColor Green

# Start Backend Tunnel
Write-Host "[2/5] Starting backend tunnel..." -ForegroundColor Cyan
Write-Host "Open the window that appears and copy the tunnel URL (https://...)" -ForegroundColor Yellow
$backendTunnelScript = "cd '$backendPath'; & '$cloudflared' tunnel --no-autoupdate --url http://localhost:$backendPort"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $backendTunnelScript -PassThru | Out-Null

Start-Sleep -Seconds 8

# Ask user for backend tunnel URL
$backendURL = Read-Host "Paste backend tunnel URL"

if (-not $backendURL.StartsWith("https://")) {
    Write-Host "ERROR: Invalid URL" -ForegroundColor Red
    Cleanup
    exit 1
}

Write-Host "Backend tunnel: $backendURL" -ForegroundColor Green

# Create frontend .env
Write-Host "[3/5] Configuring frontend .env..." -ForegroundColor Cyan
$envFile = "$frontendPath\.env"
$envContent = "PORT=$frontendPort`nREACT_APP_SOCKET_URL=$backendURL"
Set-Content -Path $envFile -Value $envContent -Encoding UTF8
Write-Host ".env created" -ForegroundColor Green

# Start Frontend
Write-Host "[4/5] Starting frontend server..." -ForegroundColor Cyan
$frontendCmd = "cd '$frontendPath'; npm start"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $frontendCmd -PassThru | Out-Null
Start-Sleep -Seconds 8
Write-Host "Frontend started on port $frontendPort" -ForegroundColor Green

# Start Frontend Tunnel
Write-Host "[5/5] Starting frontend tunnel..." -ForegroundColor Cyan
Write-Host "Open the window that appears and copy the tunnel URL (https://...)" -ForegroundColor Yellow
$frontendTunnelScript = "cd '$frontendPath'; & '$cloudflared' tunnel --no-autoupdate --url http://localhost:$frontendPort"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $frontendTunnelScript -PassThru | Out-Null

Start-Sleep -Seconds 8

# Ask user for frontend tunnel URL
$frontendURL = Read-Host "Paste frontend tunnel URL"

if (-not $frontendURL.StartsWith("https://")) {
    Write-Host "ERROR: Invalid URL" -ForegroundColor Red
    Cleanup
    exit 1
}

Write-Host "Frontend tunnel: $frontendURL" -ForegroundColor Green

# Success
Write-Host "" -ForegroundColor Green
Write-Host "=====================================================" -ForegroundColor Green
Write-Host "BAATCHEET IS RUNNING!" -ForegroundColor Green
Write-Host "=====================================================" -ForegroundColor Green

Write-Host "" -ForegroundColor Cyan
Write-Host "SHARE THIS URL WITH YOUR FRIEND:" -ForegroundColor Cyan
Write-Host "$frontendURL" -ForegroundColor Yellow

Write-Host "" -ForegroundColor Cyan
Write-Host "LOCAL URLS:" -ForegroundColor Cyan
Write-Host "  Backend:  http://localhost:$backendPort" -ForegroundColor White
Write-Host "  Frontend: http://localhost:$frontendPort" -ForegroundColor White

Write-Host "" -ForegroundColor Cyan
Write-Host "TUNNEL URLS:" -ForegroundColor Cyan
Write-Host "  Backend:  $backendURL" -ForegroundColor White
Write-Host "  Frontend: $frontendURL" -ForegroundColor White

Write-Host "" -ForegroundColor Magenta
Write-Host "Press Ctrl+C in main window to stop all services." -ForegroundColor Magenta
Write-Host "" -ForegroundColor Magenta

# Keep running
while ($true) {
    Start-Sleep -Seconds 60
}