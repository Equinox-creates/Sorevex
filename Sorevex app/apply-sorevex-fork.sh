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

# Stage rounded QSS & pixel-art defaults
mkdir -p "${REPO_DIR}/sorevex"
cp "${SCRIPT_DIR}/sorevex-overrides.qss" "${REPO_DIR}/sorevex/sorevex-overrides.qss"
cp "${SCRIPT_DIR}/kritarc-pixel-defaults" "${REPO_DIR}/sorevex/kritarc-pixel-defaults"

echo ""
echo "Ready to compile your modified native Krita (Sorevex) fork!"
echo "  cmake -S \"${REPO_DIR}\" -B \"${SCRIPT_DIR}/build\" -G Ninja -DCMAKE_BUILD_TYPE=Release"
echo "  cmake --build \"${SCRIPT_DIR}/build\" -j"
echo "  cmake --install \"${SCRIPT_DIR}/build\" --prefix \"${SCRIPT_DIR}/SorevexPortable\""
echo ""
echo "After installing, copy QSS & defaults next to the portable executable:"
echo "  cp \"${SCRIPT_DIR}/sorevex-overrides.qss\" \"${SCRIPT_DIR}/SorevexPortable/bin/\""
echo "  mkdir -p \"${SCRIPT_DIR}/SorevexPortable/bin/SorevexData/config\""
echo "  cp \"${SCRIPT_DIR}/kritarc-pixel-defaults\" \"${SCRIPT_DIR}/SorevexPortable/bin/SorevexData/config/kritarc\""
