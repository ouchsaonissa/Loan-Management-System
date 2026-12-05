$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
foreach ($required in @('MYSQL_ROOT_PASSWORD', 'DB_PASSWORD', 'JWT_SECRET')) {
    if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($required))) { throw "Set $required before deployment." }
}
if ($env:JWT_SECRET.Length -lt 32) { throw 'JWT_SECRET must have at least 32 characters.' }
if ($env:ADMIN_USERNAME -and $env:ADMIN_PASSWORD.Length -lt 12) { throw 'ADMIN_PASSWORD must have at least 12 characters.' }
function Set-DeploymentSecret($name, $values) {
    @{ apiVersion = 'v1'; kind = 'Secret'; metadata = @{ name = $name }; type = 'Opaque'; stringData = $values } |
        ConvertTo-Json -Depth 5 -Compress | kubectl apply -f -
    if ($LASTEXITCODE -ne 0) { throw "Failed to create $name" }
}
$minikubeStatus = minikube status --format '{{.Host}}'
if ($minikubeStatus -ne 'Running') {
    minikube start
    if ($LASTEXITCODE -ne 0) { throw 'Minikube could not start.' }
}
Set-DeploymentSecret 'mysql-secret' @{ 'mysql-root-password' = $env:MYSQL_ROOT_PASSWORD; 'mysql-app-password' = $env:DB_PASSWORD }
Set-DeploymentSecret 'backend-secret' @{ 'jwt-secret' = $env:JWT_SECRET; 'admin-username' = [string]$env:ADMIN_USERNAME; 'admin-password' = [string]$env:ADMIN_PASSWORD }
kubectl apply -f k8s/
if ($LASTEXITCODE -ne 0) { throw 'Failed to apply manifests.' }
foreach ($deployment in @('mysql', 'backend', 'frontend')) {
    kubectl wait --for=condition=available --timeout=300s "deployment/$deployment"
    if ($LASTEXITCODE -ne 0) { throw "$deployment did not become ready." }
}
kubectl get service frontend
Write-Host 'For local access, run: kubectl port-forward service/frontend 5173:80'
Write-Host 'For a LoadBalancer address, run minikube tunnel in a separate terminal if needed.'
