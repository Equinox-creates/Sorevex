# Sorevex App — Desktop & Mobile Packaging

This folder contains ready-to-compile packaging files to build **Sorevex** as a standalone desktop app (Electron) or mobile app (Capacitor) using the root Vite web bundle (`../dist`).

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

## Compile Desktop App (Electron)

```bash
# Run built app locally
npm run build:web && npm start

# Build installers into ./release
npm run dist:win     # Windows (.exe installer + portable)
npm run dist:mac     # macOS (.dmg + .zip)
npm run dist:linux   # Linux (.AppImage + .deb)
```

## Compile Mobile App (Capacitor)

```bash
# First time setup
npm run cap:add:android   # or npm run cap:add:ios

# Build web assets and sync into native project
npm run cap:sync
```

Then open the generated `android/` or `ios/` folder in Android Studio or Xcode to build and sign your app package.
