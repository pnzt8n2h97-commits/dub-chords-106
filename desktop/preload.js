// The only thing the page can ask the Mac app for: how busy it is (CPU, memory). Nothing else is exposed.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('dubMetrics', { get: () => ipcRenderer.invoke('dub-metrics') });
