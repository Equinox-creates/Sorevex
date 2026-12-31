# Sorevex App — Modified Native Krita (C++/Qt) Source Files

This folder contains only the files you need to apply and compile **Sorevex** directly on top of the real upstream **`KDE/krita`** C++/Qt source code as a portable desktop app (no Electron/web wrapper files).

## Files in This Folder

- **`sorevex.patch`** — Unified diff against upstream `KDE/krita` (286 lines).
- **`overlay/`** — The 7 modified upstream `KDE/krita` source files in their exact repository paths:
  1. `krita/org.kde.krita.desktop` — Rebrands name and metadata to **Sorevex — Pixel Art and Sprite Animation Studio**.
  2. `krita/main.cc` — Adds **Portable Mode** (`SorevexData/{config,data,cache}` next to the executable or Linux `APPIMAGE`), renames single-instance lock key to `Sorevex5`, and updates `KAboutData` to **Sorevex**.
  3. `libs/ui/KisApplication.cpp` — Auto-loads `sorevex-overrides.qss` from the executable folder or `share/krita/` at startup.
  4. `libs/ui/KisMainWindow.cpp` — Sets default workspace to **`Animation`** so the timeline starts docked at the bottom.
  5. `libs/ui/KisWelcomePageWidget.cpp` — Adds rounded borders (`border-radius: 10px` / `12px`) to the Welcome / Projects cards, buttons, and drop indicator.
  6. `plugins/dockers/animation/KisAnimTimelineFrameDelegate.cpp` — Draws **rounded frame cards** (`6px` radius) and **live miniature frame thumbnails** (full opacity on keyframes, `0.45` opacity on held frames, nearest-neighbor sharp pixels).
  7. `plugins/dockers/animation/KisAnimTimelineFramesView.cpp` — Enlarges timeline cells (`46 × 42 px`) so frame thumbnails are easy to see like the Layers docker.
- **`apply-sorevex-fork.sh`** — Clones upstream `KDE/krita` (shallow) and applies `sorevex.patch` (falling back to copying `overlay/` if upstream HEAD drifted).
- **`apply-sorevex-fork.ps1`** — Same script for Windows PowerShell.
- **`sorevex-overrides.qss`** — Rounded Breeze Dark Qt stylesheet overrides.
- **`kritarc-pixel-defaults`** — Ready-to-animate pixel art defaults (`Animation` workspace, `1px`/`8px` cyan pixel grid, `Pixel Art` brush tag, `10 fps`, frames `0–15`, onion skin enabled).

## How to Apply & Compile Yourself

### Linux / macOS / WSL2 / Git Bash
```bash
cd "Sorevex app"
chmod +x apply-sorevex-fork.sh
./apply-sorevex-fork.sh

cmake -S krita-src -B build -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build -j
cmake --install build --prefix SorevexPortable

cp sorevex-overrides.qss SorevexPortable/bin/
mkdir -p SorevexPortable/bin/SorevexData/config
cp kritarc-pixel-defaults SorevexPortable/bin/SorevexData/config/kritarc
```

### Windows (PowerShell + KDE Craft or CMake/Ninja)
```powershell
cd "Sorevex app"
.\apply-sorevex-fork.ps1

cmake -S krita-src -B build -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build -j
cmake --install build --prefix SorevexPortable

Copy-Item sorevex-overrides.qss SorevexPortable\bin\
New-Item -ItemType Directory -Force -Path SorevexPortable\bin\SorevexData\config | Out-Null
Copy-Item kritarc-pixel-defaults SorevexPortable\bin\SorevexData\config\kritarc
```

> License note: Upstream Krita is licensed under `GPL-3.0-or-later`. If you redistribute your compiled Sorevex binary, keep GPLv3 source disclosure requirements in mind.
