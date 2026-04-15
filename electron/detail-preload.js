const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronDetailAPI', {
  onDetailData: (callback) => {
    ipcRenderer.on('detail-data', (_event, data) => callback(data));
  },
});
