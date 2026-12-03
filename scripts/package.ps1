$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$manifest = Get-Content (Join-Path $root "manifest.json") -Raw | ConvertFrom-Json
$version = $manifest.version

$distDir = Join-Path $root "dist"
New-Item -ItemType Directory -Force -Path $distDir | Out-Null

$zipName = "quick-filter-automationedge-requests-v$version.zip"
$zipPath = Join-Path $distDir $zipName
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }

$stageDir = Join-Path $distDir "_stage"
if (Test-Path $stageDir) { Remove-Item $stageDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path $stageDir | Out-Null

$includeFiles = @(
  "manifest.json",
  "page_bridge.js",
  "content.js",
  "styles.css",
  "popup.html",
  "popup.js"
)

foreach ($f in $includeFiles) {
  Copy-Item (Join-Path $root $f) (Join-Path $stageDir $f)
}
Copy-Item (Join-Path $root "icons") (Join-Path $stageDir "icons") -Recurse

Compress-Archive -Path (Join-Path $stageDir "*") -DestinationPath $zipPath -CompressionLevel Optimal
Remove-Item $stageDir -Recurse -Force

Write-Output "Created package: $zipPath"
Get-Item $zipPath | Select-Object Name, Length
