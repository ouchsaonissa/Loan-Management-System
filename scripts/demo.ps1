param(
    [ValidateSet('start', 'connect', 'stop', 'status')]
    [string]$Action = 'status'
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $projectRoot
$composeArguments = @(
    'compose', '--project-name', 'loan-demo', '--env-file', '.env',
    '-f', 'docker-compose.yml', '-f', 'docker-compose.tunnel.yml'
)

if (-not (Test-Path -LiteralPath '.env' -PathType Leaf)) {
    throw 'Run scripts/setup-local.ps1 first to create local credentials.'
}

function Invoke-DemoCompose([string[]]$ExtraArguments) {
    & docker @composeArguments @ExtraArguments
    if ($LASTEXITCODE -ne 0) {
        throw "Docker Compose failed with exit code $LASTEXITCODE."
    }
}

switch ($Action) {
    'start' {
        Invoke-DemoCompose -ExtraArguments @('up', '-d', '--build', 'mysql', 'backend', 'frontend')
        Write-Host 'Demo app started locally at http://localhost:5175.'
        Write-Host 'The public tunnel is not started. Use connect after configuring Cloudflare.'
    }
    'connect' {
        $tokenPath = Join-Path $projectRoot '.cloudflare/tunnel-token'
        if (-not (Test-Path -LiteralPath $tokenPath -PathType Leaf) -or
                (Get-Item -LiteralPath $tokenPath).Length -eq 0) {
            throw 'Save the Cloudflare tunnel token in .cloudflare/tunnel-token first. Do not put it in chat or Git.'
        }
        $runningServices = & docker @composeArguments ps --status running --services
        if ($LASTEXITCODE -ne 0 -or 'frontend' -notin $runningServices -or 'backend' -notin $runningServices) {
            throw 'Start the local demo first: scripts/demo.ps1 start'
        }
        Invoke-DemoCompose -ExtraArguments @('--profile', 'tunnel', 'up', '-d', '--no-deps', 'cloudflared')
        Write-Host 'Tunnel connector started. Check Cloudflare for Healthy status and the configured public route.'
    }
    'stop' {
        Invoke-DemoCompose -ExtraArguments @('--profile', 'tunnel', 'down')
        Write-Host 'This demo connector and app are stopped. The demo database volume is retained.'
    }
    'status' {
        Invoke-DemoCompose -ExtraArguments @('--profile', 'tunnel', 'ps')
    }
}
