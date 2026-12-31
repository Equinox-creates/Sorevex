$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoDir = Join-Path $ScriptDir "krita-src"
$PatchFile = Join-Path $ScriptDir "sorevex.patch"
$OverlayDir = Join-Path $ScriptDir "overlay"

if (-not (Test-Path $RepoDir)) {
  Write-Host "Cloning KDE/krita (shallow) into $RepoDir..."
  git clone --depth 1 https://github.com/kde/krita.git $RepoDir
} else {
  Write-Host "Using existing checkout at $RepoDir"
}

git -C $RepoDir apply --check $PatchFile 2>$null
if ($LASTEXITCODE -eq 0) {
  git -C $RepoDir apply $PatchFile
  Write-Host "Applied sorevex.patch cleanly to $RepoDir"
} else {
  Write-Host "sorevex.patch had context drift — copying overlay files directly..."
  Copy-Item -Path (Join-Path $OverlayDir "*") -Destination $RepoDir -Recurse -Force
  Write-Host "Copied overlay files into $RepoDir"
}

$SorevexDir = Join-Path $RepoDir "sorevex"
New-Item -ItemType Directory -Force -Path $SorevexDir | Out-Null
Copy-Item (Join-Path $ScriptDir "sorevex-overrides.qss") (Join-Path $SorevexDir "sorevex-overrides.qss") -Force
Copy-Item (Join-Path $ScriptDir "kritarc-pixel-defaults") (Join-Path $SorevexDir "kritarc-pixel-defaults") -Force

Write-Host ""
Write-Host "Modified native Krita (Sorevex) source ready in: $RepoDir"
Write-Host "Compile using KDE Craft or CMake + Ninja, then place:"
Write-Host "  sorevex-overrides.qss   -> <portable_dir>\bin\sorevex-overrides.qss"
Write-Host "  kritarc-pixel-defaults  -> <portable_dir>\bin\SorevexData\config\kritarc"
