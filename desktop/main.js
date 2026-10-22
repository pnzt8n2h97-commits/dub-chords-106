const { app, BrowserWindow, session, dialog, shell, ipcMain } = require('electron');
const path = require('path');

// Only MIDI is needed from the page; everything else (camera, mic, notifications...) is refused.
const ALLOWED_PERMISSIONS = new Set(['midi', 'midiSysex']);

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: 'Dub Chords 106',
    backgroundColor: '#1b1b1b',
    fullscreen: true,         // opens full screen
    acceptFirstMouse: true,   // macOS: the click that focuses the window also presses the button under it
    webPreferences: { contextIsolation: true, sandbox: true, preload: path.join(__dirname, 'preload.js'), autoplayPolicy: 'no-user-gesture-required' },
  });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  return win;
}

// CPU and memory of the whole app (window, audio and helper processes together), for the little readout next to the level meter
ipcMain.handle('dub-metrics', () => {
  const m = app.getAppMetrics();
  return { cpu: m.reduce((a, p) => a + p.cpu.percentCPUUsage, 0), memMB: m.reduce((a, p) => a + p.memory.workingSetSize, 0) / 1024, cores: require('os').cpus().length };
});

app.whenReady().then(() => {
  const ses = session.defaultSession;

  ses.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(ALLOWED_PERMISSIONS.has(permission));
  });
  // 'media' is answered "yes" to a permission *check* only so Chromium shows the names of the audio output devices (for the output picker).
  // Requests stay denied above, so the page still cannot open the microphone: getUserMedia is refused.
  ses.setPermissionCheckHandler((_wc, permission) => permission === 'media' || ALLOWED_PERMISSIONS.has(permission));

  // The patch-bank download is a blob: link. Without a handler Electron drops it, so ask where to save.
  ses.on('will-download', (_event, item) => {
    const win = BrowserWindow.getFocusedWindow();
    const target = dialog.showSaveDialogSync(win, { defaultPath: item.getFilename() });
    if (!target) return item.cancel();
    item.setSavePath(target);
    item.once('done', (_e, state) => {
      if (state === 'completed') shell.showItemInFolder(target);
    });
  });

  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
