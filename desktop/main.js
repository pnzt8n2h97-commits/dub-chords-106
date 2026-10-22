const { app, BrowserWindow, session, dialog, shell, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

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
  // The page has no links and opens no windows; if anything ever tried, refuse, so the backup bridge in the preload is only ever reachable from our own page.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) e.preventDefault(); });
  return win;
}

// Backup of patches, sequencer pattern and MIDI map: ONE small file in iCloud Drive (folder "Dub Chords"), so every Mac signed in to the same iCloud has it.
// Without iCloud Drive it goes to ~/Documents/Dub Chords. DUB_SYNC_DIR overrides the folder (used for tests).
function syncFile() {
  const icloud = path.join(os.homedir(), 'Library', 'Mobile Documents', 'com~apple~CloudDocs');
  const dir = process.env.DUB_SYNC_DIR || (fs.existsSync(icloud) ? path.join(icloud, 'Dub Chords') : path.join(os.homedir(), 'Documents', 'Dub Chords'));
  return { dir, file: path.join(dir, 'dub-chords-backup.json'), label: dir.includes('CloudDocs') ? 'iCloud Drive' : dir.replace(os.homedir(), '~') };
}
ipcMain.handle('dub-sync-load', () => {
  try { const s = syncFile(); return fs.existsSync(s.file) ? { text: fs.readFileSync(s.file, 'utf8'), where: s.label } : null; } catch (e) { return null; }
});
ipcMain.handle('dub-sync-save', (_e, text) => {
  try {
    if (typeof text !== 'string' || text.length > 5e6) return null;
    JSON.parse(text);
    const s = syncFile(); fs.mkdirSync(s.dir, { recursive: true });
    const tmp = s.file + '.tmp'; fs.writeFileSync(tmp, text); fs.renameSync(tmp, s.file);
    return s.label;
  } catch (e) { return null; }
});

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
