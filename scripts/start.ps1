#requires -Version 5.1
<#
  Parkix - one-command local stack for Windows.

  What it does:
    1. Checks for Docker Desktop (installs it via winget if missing).
    2. Starts the frontend, Express API and MySQL containers.
    3. Automatically creates + seeds the MySQL database on first run.
    4. Waits for services to become healthy and opens the dashboard.

  Usage (from the repository root):
    powershell -ExecutionPolicy Bypass -File .\scripts\start.ps1

  Options:
    -ResetData       Recreate the MySQL volume and reload schema + seed data.
    -NoBrowser       Do not open the dashboard automatically.
    -WebPort 8080    Override the dashboard port.
    -ApiPort 4000    Override the API port.
    -DbPort 3307     Override the local MySQL port.
#>

[CmdletBinding()]
param(
  [switch]$ResetData,
  [switch]$NoBrowser,
  [int]$WebPort = 0,
  [int]$ApiPort = 0,
  [int]$DbPort = 0
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if ($WebPort -gt 0) { $env:PARKIX_WEB_PORT = "$WebPort" }
elseif (-not $env:PARKIX_WEB_PORT) { $env:PARKIX_WEB_PORT = '8080' }

if ($ApiPort -gt 0) { $env:PARKIX_API_PORT = "$ApiPort" }
elseif (-not $env:PARKIX_API_PORT) { $env:PARKIX_API_PORT = '4000' }

if ($DbPort -gt 0) { $env:PARKIX_DB_PORT = "$DbPort" }
elseif (-not $env:PARKIX_DB_PORT) { $env:PARKIX_DB_PORT = '3307' }

$webPort = $env:PARKIX_WEB_PORT
$apiPort = $env:PARKIX_API_PORT
$dbPort = $env:PARKIX_DB_PORT
$webUrl = "http://localhost:$webPort"
$apiUrl = "http://localhost:$apiPort"

function Write-Step {
  param([string]$Message)
  Write-Host ""
  Write-Host "==> $Message" -ForegroundColor Cyan
}

function Test-DockerEngine {
  try {
    & docker info --format '{{.ServerVersion}}' 2>$null | Out-Null
    return ($LASTEXITCODE -eq 0)
  } catch {
    return $false
  }
}

function Start-DockerDesktop {
  $candidates = @(
    (Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe'),
    (Join-Path $env:LOCALAPPDATA 'Docker\Docker Desktop.exe')
  )
  $desktop = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
  if (-not $desktop) { return $false }
  Write-Host "Starting Docker Desktop..." -ForegroundColor Yellow
  Start-Process -FilePath $desktop | Out-Null
  return $true
}

function Wait-DockerEngine {
  param([int]$TimeoutSeconds = 180)
  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  while ((Get-Date) -lt $deadline) {
    if (Test-DockerEngine) { return $true }
    Start-Sleep -Seconds 4
    Write-Host "." -NoNewline
  }
  Write-Host ""
  return $false
}

Write-Host "==============================================" -ForegroundColor DarkCyan
Write-Host "  PARKIX - Smart Parking Management System" -ForegroundColor White
Write-Host "  Local one-command stack (frontend + API + MySQL)" -ForegroundColor Gray
Write-Host "==============================================" -ForegroundColor DarkCyan

Write-Step 'Checking Docker Desktop'
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  if (Get-Command winget -ErrorAction SilentlyContinue) {
    Write-Host "Docker was not found. Installing Docker Desktop with winget..." -ForegroundColor Yellow
    winget install --id Docker.DockerDesktop --exact `
      --accept-package-agreements --accept-source-agreements
    $dockerBin = Join-Path $env:ProgramFiles 'Docker\Docker\resources\bin'
    if (Test-Path $dockerBin) { $env:Path = "$env:Path;$dockerBin" }
    Start-DockerDesktop | Out-Null
    if (-not (Wait-DockerEngine -TimeoutSeconds 240)) {
      Write-Host ""
      Write-Host "Docker Desktop is installed but the engine is not ready yet." -ForegroundColor Yellow
      Write-Host "Restart Windows if requested, open Docker Desktop once, then run:" -ForegroundColor Yellow
      Write-Host "  powershell -ExecutionPolicy Bypass -File .\scripts\start.ps1" -ForegroundColor Green
      exit 1
    }
  } else {
    throw 'Docker is required. Install Docker Desktop from https://www.docker.com/products/docker-desktop/ and rerun this script.'
  }
} elseif (-not (Test-DockerEngine)) {
  if (-not (Start-DockerDesktop)) {
    throw 'Docker is installed but not running. Open Docker Desktop and rerun this script.'
  }
  if (-not (Wait-DockerEngine -TimeoutSeconds 180)) {
    throw 'Docker Desktop did not become ready. Open it manually, wait until it says "Engine running", then rerun this script.'
  }
}
Write-Host "Docker engine is ready." -ForegroundColor Green

Write-Step 'Verifying Docker Compose'
& docker compose version | Out-Null
if ($LASTEXITCODE -ne 0) {
  throw 'Docker Compose v2 is required. Update Docker Desktop and rerun this script.'
}

if ($ResetData) {
  Write-Step 'Resetting containers and the MySQL demo volume'
  & docker compose down -v --remove-orphans
  if ($LASTEXITCODE -ne 0) { throw 'Could not reset the Docker stack.' }
}

Write-Step 'Building and starting Parkix'
Write-Host "This may take a few minutes on the first run (downloads Node, Nginx and MySQL images)." -ForegroundColor Gray
& docker compose up -d --build --remove-orphans
if ($LASTEXITCODE -ne 0) {
  Write-Host "Docker Compose failed. Inspect the logs with: docker compose logs" -ForegroundColor Red
  throw 'The Parkix stack could not start.'
}

Write-Step 'Waiting for MySQL, API and dashboard'
$ready = $false
for ($i = 0; $i -lt 100; $i++) {
  try {
    $response = Invoke-WebRequest -Uri "$webUrl/healthz" -UseBasicParsing -TimeoutSec 3
    if ($response.StatusCode -eq 200) {
      $ready = $true
      break
    }
  } catch {
    # Keep polling while containers initialize.
  }
  Start-Sleep -Seconds 2
  Write-Host "." -NoNewline
}
Write-Host ""

if (-not $ready) {
  & docker compose ps
  Write-Host ""
  Write-Host "The dashboard did not become ready. Showing the last 80 log lines:" -ForegroundColor Red
  & docker compose logs --tail 80
  throw 'Startup timed out. Check Docker Desktop resources and port conflicts, then retry.'
}

Write-Step 'Parkix is running'
Write-Host ""
Write-Host "  Dashboard : $webUrl" -ForegroundColor Green
Write-Host "  API health: $apiUrl/api/health" -ForegroundColor Gray
Write-Host "  MySQL     : 127.0.0.1:$dbPort  (database: parkix_db)" -ForegroundColor Gray
Write-Host "  DB user   : parkix_app / parkix_demo_password" -ForegroundColor Gray
Write-Host ""
Write-Host "  Login     : admin@parkix.id  /  admin123" -ForegroundColor White
Write-Host ""
Write-Host "  Stop      : docker compose down" -ForegroundColor Gray
Write-Host "  Reset DB  : powershell -ExecutionPolicy Bypass -File .\scripts\start.ps1 -ResetData" -ForegroundColor Gray
Write-Host ""
Write-Host "The dashboard runs in clearly labelled simulation mode. MySQL is automatically" -ForegroundColor DarkYellow
Write-Host "created, migrated and seeded with the nine Parkix tables." -ForegroundColor DarkYellow

if (-not $NoBrowser) {
  Start-Process $webUrl
}
