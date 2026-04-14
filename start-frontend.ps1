<#
.SYNOPSIS
Starts the Next.js frontend app from the ui folder.
#>
Set-StrictMode -Version Latest

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$uiDir = Join-Path $scriptDir 'ui'
if (-not (Test-Path $uiDir)) {
    Write-Error 'UI folder not found. Ensure the repository contains a ui directory.'
    exit 1
}

Set-Location $uiDir
if (-not (Test-Path 'package.json')) {
    Write-Error 'package.json not found in ui directory. Cannot start frontend.'
    exit 1
}

if (-not (Test-Path 'node_modules')) {
    Write-Host 'Installing frontend dependencies...' -ForegroundColor Cyan
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Error 'npm install failed. Fix dependency issues before starting the frontend.'
        exit $LASTEXITCODE
    }
}

Write-Host 'Starting Next.js development server...' -ForegroundColor Green
npm run dev
