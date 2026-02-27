const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('overlayEnv', {
  isElectron: true
});
