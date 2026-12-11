# OT Tracking PWA - one-step production build
# Usage:  powershell -ExecutionPolicy Bypass -File build.ps1
$ErrorActionPreference = 'Stop'

$root = $PSScriptRoot
Push-Location (Join-Path $root 'web')
try {
    Write-Host '==> Building Angular/Ionic PWA (production) ...' -ForegroundColor Cyan
    node node_modules\@angular\cli\bin\ng.js build --configuration production
    if ($LASTEXITCODE -ne 0) { throw 'Angular build failed.' }
}
finally {
    Pop-Location
}

$out = Join-Path $root 'dist\ot-tracking'
Write-Host "==> Assembling $out ..." -ForegroundColor Cyan
if (Test-Path $out) { Remove-Item $out -Recurse -Force }
New-Item -ItemType Directory -Path $out -Force | Out-Null

# Angular browser bundle
Copy-Item (Join-Path $root 'web\dist\ot-tracking\browser\*') $out -Recurse -Force

# Backend (never ship config.php with credentials)
Copy-Item (Join-Path $root 'api') (Join-Path $out 'api') -Recurse -Force
$config = Join-Path $out 'api\config.php'
if (Test-Path $config) { Remove-Item $config -Force }

# Database + installer + docs
Copy-Item (Join-Path $root 'db') (Join-Path $out 'db') -Recurse -Force
Copy-Item (Join-Path $root 'install') (Join-Path $out 'install') -Recurse -Force
Copy-Item (Join-Path $root 'deploy-root.htaccess') (Join-Path $out '.htaccess') -Force
Copy-Item (Join-Path $root 'DEPLOY.md') (Join-Path $out 'README.md') -Force

# Zip for upload
$zip = Join-Path $root 'dist\ot-tracking-pwa.zip'
if (Test-Path $zip) { Remove-Item $zip -Force }
Get-ChildItem -LiteralPath $out -Force | Compress-Archive -DestinationPath $zip -Force

$files = (Get-ChildItem $out -Recurse -File | Measure-Object).Count
$size = [math]::Round((Get-ChildItem $out -Recurse -File | Measure-Object Length -Sum).Sum / 1MB, 1)
Write-Host "==> Done: $out ($files files, $size MB)" -ForegroundColor Green
Write-Host "==> Zip:  $zip" -ForegroundColor Green
