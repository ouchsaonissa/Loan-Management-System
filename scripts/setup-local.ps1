# Generate local credentials once. Existing files are never overwritten.
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $projectRoot '.env'
if (Test-Path -LiteralPath $envFile) {
    Write-Host '.env already exists. Keeping current credentials.'
    exit 0
}
function New-LocalSecret {
    $secretBytes = New-Object byte[] 48
    $generator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $generator.GetBytes($secretBytes) } finally { $generator.Dispose() }
    return [Convert]::ToBase64String($secretBytes)
}
$settings = @(
    "MYSQL_ROOT_PASSWORD=$(New-LocalSecret)"
    "DB_PASSWORD=$(New-LocalSecret)"
    "JWT_SECRET=$(New-LocalSecret)"
    'ADMIN_USERNAME=admin'
    "ADMIN_PASSWORD=$(New-LocalSecret)"
)
[System.IO.File]::WriteAllLines($envFile, $settings, (New-Object System.Text.UTF8Encoding($false)))
Write-Host 'Created .env with unique local credentials. Read ADMIN_PASSWORD from that file to sign in.'
Write-Host 'Run docker compose up --build, then open http://localhost:5173.'
