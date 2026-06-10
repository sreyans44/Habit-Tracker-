$ErrorActionPreference = "Stop"

$projectRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$mysqlExe = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
$schemaFile = Join-Path $PSScriptRoot "schema.sql"
$envFile = Join-Path $projectRoot ".env"

if (-not (Test-Path $mysqlExe)) {
  Write-Error "MySQL client was not found at $mysqlExe"
}

$mysqlUser = Read-Host "MySQL username" 
if ([string]::IsNullOrWhiteSpace($mysqlUser)) {
  $mysqlUser = "root"
}

$securePassword = Read-Host "MySQL password" -AsSecureString
$password = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
  [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
)

Write-Host "Creating habitflow_db database and tables..."
Get-Content $schemaFile | & $mysqlExe -u $mysqlUser "-p$password"

@"
PORT=3000
STORAGE_DRIVER=mysql

MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=$mysqlUser
MYSQL_PASSWORD=$password
MYSQL_DATABASE=habitflow_db
MYSQL_CLI_PATH=$mysqlExe
"@ | Set-Content -Path $envFile -Encoding UTF8

Write-Host "MySQL setup completed."
Write-Host "Created: $envFile"

