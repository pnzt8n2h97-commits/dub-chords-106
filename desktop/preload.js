// The only things the page can ask the Mac app for: how busy it is (CPU, memory), and to keep / read its one backup file (iCloud Drive). Nothing else is exposed.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('dubMetrics', { get: () => ipcRenderer.invoke('dub-metrics') });
contextBridge.exposeInMainWorld('dubSync', { load: () => ipcRenderer.invoke('dub-sync-load'), save: (text) => ipcRenderer.invoke('dub-sync-save', text) });
