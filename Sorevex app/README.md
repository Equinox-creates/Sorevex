# Sorevex App — Native Windows & Cross-Platform Krita (C++/Qt) Source

This folder contains everything needed to compile **Sorevex** directly on top of the real upstream **`KDE/krita`** C++/Qt source code as a **portable desktop app** — with **zero KDE Craft** and **no Linux dependencies** on Windows.

## Files in This Folder

- **`build-windows-msys2.sh`** — One-command native Windows portable build script for **MSYS2 UCRT64** (installs precompiled Windows Qt6/KF6/Boost/Eigen3/OpenColorIO/etc. packages via `pacman`, applies Sorevex + Windows patches, builds with Ninja/CMake, bundles standalone DLLs, and configures portable mode).
- **`windows-patches/`** — 6 MinGW-w64 / Windows compatibility patches (sourced from MSYS2's `mingw-w64-krita` recipe) that fix Windows header conflicts, `exiv2` Unicode paths, SIP ABI version, missing standard includes, and disable NSIS/MSIX installers.
- **`sorevex.patch`** — Unified diff of Sorevex's modifications against upstream `KDE/krita` (307 lines).
- **`overlay/`** — The 7 modified upstream `KDE/krita` source files in their exact repository paths:
  1. `krita/org.kde.krita.desktop` — Rebrands name and metadata to **Sorevex — Pixel Art and Sprite Animation Studio**.
  2. `krita/main.cc` — Cross-platform **Portable Mode**: uses Windows `GetModuleFileNameW` + `APPDATA`/`LOCALAPPDATA`/`TEMP`/`TMP` under `SorevexData\` on Windows (and `APPIMAGE` + `XDG_*` on Linux/macOS), renames single-instance key to `Sorevex5`, and updates `KAboutData` to **Sorevex**.
  3. `libs/ui/KisApplication.cpp` — Auto-loads `sorevex-overrides.qss` from the executable folder or `share/krita/` at startup.
  4. `libs/ui/KisMainWindow.cpp` — Sets default workspace to **`Animation`** so the timeline starts docked at the bottom.
  5. `libs/ui/KisWelcomePageWidget.cpp` — Adds rounded borders (`border-radius: 10px` / `12px`) to Welcome / Projects cards, buttons, and drop indicator.
  6. `plugins/dockers/animation/KisAnimTimelineFrameDelegate.cpp` — Draws **rounded frame cards** (`6px` radius) and **live miniature frame thumbnails** (full opacity on keyframes, `0.45` opacity on held frames, crisp nearest-neighbor scaling).
  7. `plugins/dockers/animation/KisAnimTimelineFramesView.cpp` — Enlarges timeline cells (`46 × 42 px`) so frame thumbnails are easy to see like the Layers docker.
- **`apply-sorevex-fork.sh`** / **`apply-sorevex-fork.ps1`** — Clones `KDE/krita` (shallow), applies `sorevex.patch` (or copies `overlay/`), and auto-applies `windows-patches/` on Windows.
- **`sorevex-overrides.qss`** — Rounded Breeze Dark Qt stylesheet overrides.
- **`kritarc-pixel-defaults`** — Ready-to-animate pixel art defaults (`Animation` workspace, `1px`/`8px` cyan pixel grid, `Pixel Art` brush tag, `10 fps`, frames `0–15`, onion skin enabled).

## Compile Natively on Windows (No KDE Craft)

1. Install **MSYS2** from `https://www.msys2.org/`.
2. Open the **MSYS2 UCRT64** terminal from the Start menu (important: choose **UCRT64**, not plain MSYS).
3. Update MSYS2 once if freshly installed:
   ```bash
   pacman -Syu
   ```
4. Run the turnkey Sorevex Windows build script (use a short path like `C:\sorevex` to avoid Windows path-length limits):
   ```bash
   cd "/c/path/to/Sorevex app"
   chmod +x build-windows-msys2.sh
   ./build-windows-msys2.sh
   ```

Your standalone portable app will be created at:
```text
Sorevex app\SorevexPortable\bin\krita.exe
```
It runs without MSYS2 installed and keeps all settings, brushes, and caches inside `SorevexData\` next to the executable.

## Optional: Patch Only (Windows PowerShell)

If you prefer to run CMake manually with your own Windows Qt6/KF6 toolchain:
```powershell
cd "Sorevex app"
.\apply-sorevex-fork.ps1
```
Then copy these files next to the compiled executable:
- `sorevex-overrides.qss` -> `<portable_dir>\bin\sorevex-overrides.qss`
- `kritarc-pixel-defaults` -> `<portable_dir>\bin\SorevexData\config\kritarc`
- `kritarc-pixel-defaults` -> `<portable_dir>\bin\SorevexData\data\kritarc`

## Compile on Linux / macOS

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

> License note: Upstream Krita is licensed under `GPL-3.0-or-later`. If you redistribute your compiled Sorevex binary, keep GPLv3 source disclosure requirements in mind.
