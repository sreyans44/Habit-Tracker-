$ErrorActionPreference = "Stop"

Set-Location $PSScriptRoot

$bundledNode = Join-Path $env:USERPROFILE ".cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
$systemNode = Get-Command node -ErrorAction SilentlyContinue

if ($systemNode) {
  Write-Host "Starting HabitFlow with system Node.js..."
  & $systemNode.Source server.js
  exit
}

if (Test-Path $bundledNode) {
  Write-Host "Starting HabitFlow with bundled Node.js..."
  & $bundledNode server.js
  exit
}

Write-Host "Node.js was not found."
Write-Host "Please install Node.js from https://nodejs.org/ and run this script again."
Read-Host "Press Enter to close"
