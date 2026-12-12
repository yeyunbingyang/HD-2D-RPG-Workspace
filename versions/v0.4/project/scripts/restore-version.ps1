param(
  [Parameter(Mandatory=$true)][string]$Version
)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$SnapshotRoot = Join-Path $Root ("versions/v{0}/project" -f $Version)
if (-not (Test-Path $SnapshotRoot)) { throw "找不到版本快照：$SnapshotRoot" }

$SnapshotModeler = Join-Path $SnapshotRoot "modeler"
if (-not (Test-Path $SnapshotModeler)) {
  # v0.1 was the original standalone app; its project root itself is the modeler.
  $SnapshotModeler = $SnapshotRoot
}
if (-not (Test-Path (Join-Path $SnapshotModeler "index.html"))) { throw "该快照中没有可恢复的模型器 index.html" }

$Stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$Backup = Join-Path $Root ("history/checkpoints/pre-restore-{0}/modeler" -f $Stamp)
New-Item -ItemType Directory -Path (Split-Path -Parent $Backup) -Force | Out-Null
if (Test-Path (Join-Path $Root "modeler")) {
  Copy-Item -LiteralPath (Join-Path $Root "modeler") -Destination $Backup -Recurse -Force
}
$Target = Join-Path $Root "modeler"
if (Test-Path $Target) { Remove-Item -LiteralPath $Target -Recurse -Force }
Copy-Item -LiteralPath $SnapshotModeler -Destination $Target -Recurse -Force

Write-Host "已从 v$Version 恢复工作副本。" -ForegroundColor Green
Write-Host "恢复前的工作副本备份位于：$Backup"
Write-Host "历史快照本身未被修改。"
