#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="${SCRIPT_DIR}/krita-src"

if [[ ! -d "${REPO_DIR}" ]]; then
  echo "Cloning KDE/krita (shallow) into ${REPO_DIR}..."
  git clone --depth 1 https://github.com/kde/krita.git "${REPO_DIR}"
else
  echo "Using existing checkout at ${REPO_DIR}"
fi

# Apply real Sorevex C++/Qt source modifications
if git -C "${REPO_DIR}" apply --check "${SCRIPT_DIR}/sorevex.patch" 2>/dev/null; then
  git -C "${REPO_DIR}" apply "${SCRIPT_DIR}/sorevex.patch"
  echo "Applied sorevex.patch cleanly to ${REPO_DIR}"
else
  echo "sorevex.patch had context drift against HEAD — copying modified overlay files directly..."
  cp -rf "${SCRIPT_DIR}/overlay/"* "${REPO_DIR}/"
  echo "Copied overlay files into ${REPO_DIR}"
fi

# Apply Windows/MinGW-w64 compatibility patches (automatic on MSYS2/MinGW or when APPLY_WINDOWS_PATCHES=1)
IS_WIN=0
case "$(uname -s)" in
  MINGW*|MSYS*|CYGWIN*) IS_WIN=1 ;;
esac
if [[ "${APPLY_WINDOWS_PATCHES:-$IS_WIN}" == "1" && -d "${SCRIPT_DIR}/windows-patches" ]]; then
  for wp in "${SCRIPT_DIR}/windows-patches/"*.patch; do
    [[ -f "${wp}" ]] || continue
    if git -C "${REPO_DIR}" apply --check "${wp}" 2>/dev/null; then
      git -C "${REPO_DIR}" apply "${wp}"
      echo "Applied Windows patch: $(basename "${wp}")"
    elif git -C "${REPO_DIR}" apply --reverse --check "${wp}" 2>/dev/null; then
      echo "Already applied/merged: $(basename "${wp}")"
    else
      echo "Warning: skipped $(basename "${wp}") (context drifted on this Krita revision)"
    fi
  done
fi

# Stage rounded QSS & pixel-art defaults
mkdir -p "${REPO_DIR}/sorevex"
cp "${SCRIPT_DIR}/sorevex-overrides.qss" "${REPO_DIR}/sorevex/sorevex-overrides.qss"
cp "${SCRIPT_DIR}/kritarc-pixel-defaults" "${REPO_DIR}/sorevex/kritarc-pixel-defaults"

echo ""
echo "Ready to compile your modified native Krita (Sorevex) fork!"
echo "  On Windows (no KDE Craft): run ./build-windows-msys2.sh inside MSYS2 UCRT64"
echo "  On Linux/macOS:"
echo "    cmake -S \"${REPO_DIR}\" -B \"${SCRIPT_DIR}/build\" -G Ninja -DCMAKE_BUILD_TYPE=Release"
echo "    cmake --build \"${SCRIPT_DIR}/build\" -j"
echo "    cmake --install \"${SCRIPT_DIR}/build\" --prefix \"${SCRIPT_DIR}/SorevexPortable\""
echo ""
echo "After installing, copy QSS & defaults next to the portable executable:"
echo "  cp \"${SCRIPT_DIR}/sorevex-overrides.qss\" \"${SCRIPT_DIR}/SorevexPortable/bin/\""
echo "  mkdir -p \"${SCRIPT_DIR}/SorevexPortable/bin/SorevexData/config\" \"${SCRIPT_DIR}/SorevexPortable/bin/SorevexData/data\""
echo "  cp \"${SCRIPT_DIR}/kritarc-pixel-defaults\" \"${SCRIPT_DIR}/SorevexPortable/bin/SorevexData/config/kritarc\""
echo "  cp \"${SCRIPT_DIR}/kritarc-pixel-defaults\" \"${SCRIPT_DIR}/SorevexPortable/bin/SorevexData/data/kritarc\""
