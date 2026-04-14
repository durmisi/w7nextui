<#
.SYNOPSIS
Starts the local backend stack via Docker Compose.
#>
Set-StrictMode -Version Latest

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $scriptDir

Write-Host 'Running Docker Compose backend stack (backend-only)...' -ForegroundColor Green
try {
    & docker compose up mysql wordpress phpmyadmin
} catch {
    Write-Error "Docker Compose failed: $_"
    exit 1
}

Write-Host 'Docker Compose backend stack started.' -ForegroundColor Green
