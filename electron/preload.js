const { contextBridge, ipcRenderer } = require('electron');

// --- Electron API bridge ---

contextBridge.exposeInMainWorld('electronAPI', {
  openConnectionDetail: (data) => ipcRenderer.invoke('open-connection-detail', data),
  isElectron: true,
});
