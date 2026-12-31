const { app, BrowserWindow, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const isDev = process.env.SOREVEX_DEV === '1';

// Keep all user data (localStorage, saved projects, caches) beside the portable app
function configurePortableDataDir() {
  const baseDir =
    process.env.PORTABLE_EXECUTABLE_DIR ||
    (process.env.APPIMAGE ? path.dirname(process.env.APPIMAGE) : null) ||
    (app.isPackaged ? path.dirname(process.execPath) : __dirname);

  const portableDataPath = path.join(baseDir, 'SorevexData');
  try {
    fs.mkdirSync(portableDataPath, { recursive: true });
    fs.accessSync(portableDataPath, fs.constants.W_OK);
    app.setPath('userData', portableDataPath);
    app.setPath('sessionData', path.join(portableDataPath, 'Session'));
  } catch {
    // Fall back silently to default OS userData if directory is read-only
  }
}

configurePortableDataDir();

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: 'Sorevex (Portable)',
    backgroundColor: '#232629',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  if (isDev) {
    win.loadURL('http://localhost:3000');
  } else {
    const indexPath = app.isPackaged
      ? path.join(__dirname, 'dist', 'index.html')
      : path.join(__dirname, '..', 'dist', 'index.html');
    win.loadFile(indexPath);
  }
}

app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
