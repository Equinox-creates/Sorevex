const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('sorevexApp', {
  platform: process.platform,
  version: '1.0.0',
  isDesktop: true,
  isPortable: true,
});
