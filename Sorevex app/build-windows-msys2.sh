#!/usr/bin/env bash
# Native Windows Portable Build Script for Sorevex (KDE/krita fork)
# Uses MSYS2 UCRT64 precompiled packages — NO KDE Craft, NO Linux required.
#
# Usage: Open the "MSYS2 UCRT64" terminal on Windows, then run:
#   cd "/c/path/to/Sorevex app"
#   chmod +x build-windows-msys2.sh
#   ./build-windows-msys2.sh

set -euo pipefail

if [[ -z "${MINGW_PREFIX:-}" || "${MSYSTEM:-}" == "MSYS" ]]; then
  echo "ERROR: Run this script inside the 'MSYS2 UCRT64' terminal (not plain MSYS/PowerShell)."
  echo "Install MSYS2 from https://www.msys2.org/ and open 'MSYS2 UCRT64' from the Start menu."
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="${SCRIPT_DIR}/krita-src"
BUILD_DIR="${SCRIPT_DIR}/build-win"
PORTABLE_DIR="${SCRIPT_DIR}/SorevexPortable"
P="${MINGW_PACKAGE_PREFIX}"

echo "=== [1/5] Installing native Windows dependencies via MSYS2 pacman (${P}) ==="
pacman -S --needed --noconfirm \
  git \
  "${P}-angleproject" \
  "${P}-boost" \
  "${P}-cc" \
  "${P}-cmake" \
  "${P}-eigen3" \
  "${P}-exiv2" \
  "${P}-extra-cmake-modules" \
  "${P}-fftw" \
  "${P}-fontconfig" \
  "${P}-freetype" \
  "${P}-fribidi" \
  "${P}-giflib" \
  "${P}-gsl" \
  "${P}-harfbuzz" \
  "${P}-hicolor-icon-theme" \
  "${P}-icoutils" \
  "${P}-imath" \
  "${P}-immer" \
  "${P}-karchive" \
  "${P}-kcolorscheme" \
  "${P}-kcompletion" \
  "${P}-kconfig" \
  "${P}-kcoreaddons" \
  "${P}-kcrash" \
  "${P}-kdoctools" \
  "${P}-kguiaddons" \
  "${P}-ki18n" \
  "${P}-kitemmodels" \
  "${P}-kitemviews" \
  "${P}-kseexpr" \
  "${P}-kwidgetsaddons" \
  "${P}-lager" \
  "${P}-lcms2" \
  "${P}-libheif" \
  "${P}-libjpeg-turbo" \
  "${P}-libjxl" \
  "${P}-libmypaint" \
  "${P}-libpng" \
  "${P}-libtiff" \
  "${P}-libunibreak" \
  "${P}-libwebp" \
  "${P}-mlt" \
  "${P}-ninja" \
  "${P}-opencolorio" \
  "${P}-openexr" \
  "${P}-openjpeg2" \
  "${P}-pkgconf" \
  "${P}-poppler-qt6" \
  "${P}-python" \
  "${P}-python-pyqt6" \
  "${P}-qt6-5compat" \
  "${P}-qt6-base" \
  "${P}-qt6-declarative" \
  "${P}-qt6-svg" \
  "${P}-qt6-tools" \
  "${P}-quazip" \
  "${P}-sip" \
  "${P}-xsimd" \
  "${P}-zlib" \
  "${P}-zug"

echo "=== [2/5] Fetching KDE/krita source and applying Sorevex + Windows patches ==="
APPLY_WINDOWS_PATCHES=1 bash "${SCRIPT_DIR}/apply-sorevex-fork.sh"

echo "=== [3/5] Configuring native Windows build (Qt6 / Ninja, no installer) ==="
MSYS2_ARG_CONV_EXCL="-DCMAKE_INSTALL_PREFIX=" \
cmake \
  -Wno-author \
  -G Ninja \
  -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_INSTALL_PREFIX="${PORTABLE_DIR}" \
  -DCMAKE_INSTALL_DATAROOTDIR=share \
  -DBUILD_TESTING=OFF \
  -DBUILD_WITH_QT6=ON \
  -DALLOW_UNSTABLE=QT6 \
  -DENABLE_UPDATERS=OFF \
  -S "${REPO_DIR}" \
  -B "${BUILD_DIR}"

echo "=== [4/5] Compiling Sorevex ==="
cmake --build "${BUILD_DIR}" --parallel "$(nproc)"
cmake --install "${BUILD_DIR}"

echo "=== [5/5] Bundling portable DLLs, QSS theme, and pixel-art defaults ==="
BIN_DIR="${PORTABLE_DIR}/bin"
mkdir -p "${BIN_DIR}/SorevexData/config" "${BIN_DIR}/SorevexData/data" "${BIN_DIR}/SorevexData/cache"

if command -v windeployqt6 >/dev/null 2>&1 && [[ -f "${BIN_DIR}/krita.exe" ]]; then
  windeployqt6 --no-translations --no-opengl-sw "${BIN_DIR}/krita.exe" || true
fi

# Copy runtime DLL dependencies from MINGW_PREFIX/bin so the folder runs standalone without MSYS2
if command -v ldd >/dev/null 2>&1 && [[ -f "${BIN_DIR}/krita.exe" ]]; then
  for target in "${BIN_DIR}"/*.exe "${BIN_DIR}"/*.dll "${PORTABLE_DIR}/lib/kritaplugins/"*.dll; do
    [[ -f "${target}" ]] || continue
    ldd "${target}" 2>/dev/null | awk -v prefix="${MINGW_PREFIX}/bin/" 'index($3, prefix) == 1 { print $3 }' | sort -u | while IFS= read -r dll; do
      dest="${BIN_DIR}/$(basename "${dll}")"
      [[ -f "${dest}" ]] || cp -n "${dll}" "${dest}"
    done
  done
fi

cp "${SCRIPT_DIR}/sorevex-overrides.qss" "${BIN_DIR}/sorevex-overrides.qss"
cp "${SCRIPT_DIR}/kritarc-pixel-defaults" "${BIN_DIR}/SorevexData/config/kritarc"
cp "${SCRIPT_DIR}/kritarc-pixel-defaults" "${BIN_DIR}/SorevexData/data/kritarc"

echo ""
echo "Done! Your standalone portable Windows build is ready at:"
echo "  ${PORTABLE_DIR}\\bin\\krita.exe"
echo "All settings and caches stay inside SorevexData\\ right next to the executable."
