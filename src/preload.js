const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  fetchInfo: (data) => ipcRenderer.invoke('api:info', data),
  getToolStatus: (preferred) => ipcRenderer.invoke('tools:status', preferred),
  installTools: () => ipcRenderer.invoke('tools:install'),
  updateYtDlp: () => ipcRenderer.invoke('tools:update'),
  onToolProgress: (callback) => {
    const handler = (_event, value) => callback(value);
    ipcRenderer.on('tool-progress', handler);
    return () => ipcRenderer.removeListener('tool-progress', handler);
  },
  startDownload: (data) => ipcRenderer.invoke('api:download', data),
  onDownloadProgress: (callback) => {
    const handler = (_event, value) => callback(value);
    ipcRenderer.on('download-progress', handler);
    return () => ipcRenderer.removeListener('download-progress', handler);
  },
  onYtDlpError: (callback) => {
    const handler = (_event, value) => callback(value);
    ipcRenderer.on('ytdlp-error', handler);
    return () => ipcRenderer.removeListener('ytdlp-error', handler);
  },
});
