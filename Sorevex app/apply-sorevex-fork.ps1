$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoDir = Join-Path $ScriptDir "krita-src"
$PatchFile = Join-Path $ScriptDir "sorevex.patch"
$OverlayDir = Join-Path $ScriptDir "overlay"
$WinPatchDir = Join-Path $ScriptDir "windows-patches"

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

# Apply native Windows/MinGW-w64 compatibility patches (no KDE Craft required)
if (Test-Path $WinPatchDir) {
  Get-ChildItem -Path $WinPatchDir -Filter "*.patch" | Sort-Object Name | ForEach-Object {
    git -C $RepoDir apply --check $_.FullName 2>$null
    if ($LASTEXITCODE -eq 0) {
      git -C $RepoDir apply $_.FullName
      Write-Host "Applied Windows patch: $($_.Name)"
    } else {
      git -C $RepoDir apply --reverse --check $_.FullName 2>$null
      if ($LASTEXITCODE -eq 0) {
        Write-Host "Already applied/merged: $($_.Name)"
      } else {
        Write-Host "Warning: skipped $($_.Name) (context drifted on this Krita revision)"
      }
    }
  }
}

$SorevexDir = Join-Path $RepoDir "sorevex"
New-Item -ItemType Directory -Force -Path $SorevexDir | Out-Null
Copy-Item (Join-Path $ScriptDir "sorevex-overrides.qss") (Join-Path $SorevexDir "sorevex-overrides.qss") -Force
Copy-Item (Join-Path $ScriptDir "kritarc-pixel-defaults") (Join-Path $SorevexDir "kritarc-pixel-defaults") -Force

Write-Host ""
Write-Host "Modified native Windows Krita (Sorevex) source ready in: $RepoDir"
Write-Host "To compile on Windows WITHOUT KDE Craft, open 'MSYS2 UCRT64' and run:"
Write-Host "  ./build-windows-msys2.sh"
Write-Host ""
Write-Host "Manual post-install portable files:"
Write-Host "  sorevex-overrides.qss   -> <portable_dir>\bin\sorevex-overrides.qss"
Write-Host "  kritarc-pixel-defaults  -> <portable_dir>\bin\SorevexData\config\kritarc"
Write-Host "  kritarc-pixel-defaults  -> <portable_dir>\bin\SorevexData\data\kritarc"
