param(
  [Parameter(Mandatory=$true)][string]$Version,
  [Parameter(Mandatory=$true)][string]$Title,
  [Parameter(Mandatory=$true)][string]$Summary,
  [string[]]$Changes = @()
)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
if ($Version -notmatch '^\d+\.\d+(\.\d+)?$') { throw "版本号格式应为 0.3 或 0.3.1" }

$VersionDir = Join-Path $Root ("versions/v{0}" -f $Version)
if (Test-Path $VersionDir) { throw "版本目录已存在，拒绝覆盖：$VersionDir" }
$ProjectSnapshot = Join-Path $VersionDir "project"
New-Item -ItemType Directory -Path $ProjectSnapshot -Force | Out-Null

# Update the root manifest first so the new immutable snapshot records itself as current.
$ManifestPath = Join-Path $Root "version-manifest.json"
$Manifest = Get-Content -LiteralPath $ManifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
foreach ($entry in $Manifest.versions) {
  if ($entry.id -eq $Manifest.currentVersion) { $entry.status = "archived" }
}
$NewEntry = [pscustomobject]@{
  id = $Version
  title = $Title
  date = (Get-Date -Format "yyyy-MM-dd")
  status = "current"
  summary = $Summary
  modelerPath = "./versions/v$Version/project/modeler/index.html"
  packagePath = "./releases/v$Version.zip"
  snapshotPath = "./versions/v$Version/project/"
  changes = @($Changes)
}
$Manifest.versions = @($Manifest.versions) + @($NewEntry)
$Manifest.currentVersion = $Version
$Manifest | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $ManifestPath -Encoding UTF8

# Record the change before copying the project into its immutable snapshot.
$ChangeLogPath = Join-Path $Root "CHANGELOG.md"
$OldLog = Get-Content -LiteralPath $ChangeLogPath -Raw -Encoding UTF8
$FirstVersion = $OldLog.IndexOf("## v")
if ($FirstVersion -lt 0) { throw "CHANGELOG.md 中缺少历史版本记录，停止发布以避免覆盖日志。" }
$ChangeLines = ($Changes | ForEach-Object { "- [变更] $_" }) -join "`n"
$Entry = @"
## v$Version — $Title（$(Get-Date -Format "yyyy-MM-dd")）

$Summary

$ChangeLines

"@
$Header = "# 版本变更日志`n`n所有版本均保留独立快照。禁止覆盖历史版本。`n`n"
Set-Content -LiteralPath $ChangeLogPath -Value ($Header + $Entry + $OldLog.Substring($FirstVersion)) -Encoding UTF8

# Snapshot all current project files except the version tree and generated release archives.
$ExcludeFromSnapshot = @("versions", "releases", "history", ".git", ".hd2d", "backups", "node_modules", "__pycache__")
Get-ChildItem -LiteralPath $Root -Force |
  Where-Object { $ExcludeFromSnapshot -notcontains $_.Name } |
  ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination $ProjectSnapshot -Recurse -Force
  }

# Inside a snapshot, current modeler path is local; older snapshots are addressed relative to /versions/vX/project.
$SnapshotManifestPath = Join-Path $ProjectSnapshot "version-manifest.json"
$SnapshotManifest = Get-Content -LiteralPath $SnapshotManifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
foreach ($entry in $SnapshotManifest.versions) {
  if ($entry.id -eq $Version) {
    $entry.modelerPath = "./modeler/index.html"
  } elseif ($entry.id -eq "0.1") {
    $entry.modelerPath = "../../v0.1/project/index.html"
  } else {
    $entry.modelerPath = "../../v$($entry.id)/project/modeler/index.html"
  }
  $entry.packagePath = "../../../releases/v$($entry.id).zip"
}
$SnapshotManifest | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $SnapshotManifestPath -Encoding UTF8

$SnapshotMeta = [ordered]@{
  version = $Version
  title = $Title
  created = (Get-Date -Format "yyyy-MM-dd HH:mm:ss")
  snapshot_type = "immutable-release"
  summary = $Summary
  changes = $Changes
}
$SnapshotMeta | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath (Join-Path $ProjectSnapshot "snapshot.json") -Encoding UTF8

# Build a full workspace release containing the new snapshot and all previous snapshots.
# Use a staging directory so the archive never includes itself or stale ZIPs.
$ReleaseDir = Join-Path $Root "releases"
New-Item -ItemType Directory -Path $ReleaseDir -Force | Out-Null
$ZipPath = Join-Path $ReleaseDir ("v{0}.zip" -f $Version)
if (Test-Path $ZipPath) { throw "版本包已存在，拒绝覆盖：$ZipPath" }
$Stage = Join-Path $env:TEMP ("hd2d-release-{0}-{1}" -f $Version, [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $Stage -Force | Out-Null
$ExcludeFromPackage = @("history", ".git", ".hd2d", "backups", "node_modules", "__pycache__")
Get-ChildItem -LiteralPath $Root -Force |
  Where-Object { $ExcludeFromPackage -notcontains $_.Name } |
  ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination $Stage -Recurse -Force
  }
Compress-Archive -Path (Join-Path $Stage "*") -DestinationPath $ZipPath -CompressionLevel Optimal
Remove-Item -LiteralPath $Stage -Recurse -Force

Write-Host "已发布 v$Version" -ForegroundColor Green
Write-Host "不可变快照：$VersionDir"
Write-Host "完整工作区版本包：$ZipPath"
Write-Host "版本中心索引和 CHANGELOG 已更新。"
