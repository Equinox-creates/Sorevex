# Sorevex App — Portable Desktop & Mobile Packaging

This folder contains ready-to-compile packaging files to build **Sorevex** as a **portable app** with zero system installation required. All saved projects and settings stay stored right next to the executable in a `SorevexData/` folder (falling back to the OS user folder only if run from read-only storage).

## Prerequisites

- Node.js 20+
- Install root dependencies once from the project root:
  ```bash
  npm install
  ```
- Install packaging dependencies inside this folder:
  ```bash
  cd "Sorevex app"
  npm install
  ```

## Compile Portable Desktop App (Electron)

```bash
# Run locally without installing
npm run build:web && npm start

# Build portable executables into ./release (no installers)
npm run dist:win     # Windows single portable .exe
npm run dist:linux   # Linux single portable .AppImage
npm run dist:mac     # macOS portable .zip bundle
```

## Compile Mobile App (Capacitor)

```bash
# First time setup
npm run cap:add:android   # or npm run cap:add:ios

# Build web assets and sync into native project
npm run cap:sync
```

Then open the generated `android/` or `ios/` folder in Android Studio or Xcode to build and sign your package.
