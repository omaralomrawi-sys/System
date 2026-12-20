// ID Print – Electron shell: gives the web app full access to the computer's files (Desktop, Documents, drives…).
const { app, BrowserWindow, ipcMain, session, dialog } = require('electron');
const os = require('os');
const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');

const FILE_RE = /\.(jpe?g|png|webp|bmp|gif|tiff?|pdf)$/i;

function createWindow() {
  const win = new BrowserWindow({
    width: 1500, height: 920, minWidth: 1000, minHeight: 640,
    title: 'ID Print', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  // The page asks to confirm leaving when there are unsaved images (beforeunload). Electron silently cancels
  // the close in that case, so show an explicit dialog instead.
  win.webContents.on('will-prevent-unload', (event) => {
    const choice = dialog.showMessageBoxSync(win, {
      type: 'question', buttons: ['إغلاق البرنامج / Close', 'رجوع / Stay'], defaultId: 1, cancelId: 1,
      title: 'ID Print', message: 'توجد تغييرات غير محفوظة. هل تريد الإغلاق؟',
      detail: 'Unsaved changes will be lost. Close anyway?'
    });
    if (choice === 0) event.preventDefault(); // ignore the page's veto and let the window close
  });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
}

// Privacy: the app never needs the network. Block every request that is not a local file/blob/data URL.
function blockNetwork() {
  session.defaultSession.webRequest.onBeforeRequest((details, cb) => {
    const u = details.url;
    cb({ cancel: !(/^(file|blob|data|devtools|chrome-extension):/i.test(u)) });
  });
}

// Windows scanner import through WIA (Windows Image Acquisition) with the system's own scanner dialog.
// NOTE: needs a real scanner on Windows; it could not be tested in the Linux build environment.
ipcMain.handle('scan', async () => {
  if (process.platform !== 'win32') return { ok: false, error: 'Scanner import is only available on Windows (WIA).' };
  const out = path.join(os.tmpdir(), 'idprint-scan-' + Date.now() + '.png');
  const ps = `$ErrorActionPreference='Stop';$d=New-Object -ComObject WIA.CommonDialog;` +
    `$i=$d.ShowAcquireImage(1,1,0x20000,'{B96B3CAF-0728-11D3-9D7B-0000F81EF32E}',$false,$true,$false);` +
    `if($i -eq $null){exit 3};$i.SaveFile('${out.replace(/'/g, "''")}')`;
  return await new Promise(resolve => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', ps], { timeout: 300000 }, async (err) => {
      try {
        if (err) return resolve({ ok: false, error: err.code === 3 ? 'cancelled' : String(err.message || err) });
        const buf = await fs.promises.readFile(out);
        fs.promises.unlink(out).catch(() => {});
        resolve({ ok: true, files: [{ name: 'scan-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.png', mime: 'image/png', base64: buf.toString('base64') }] });
      } catch (e) { resolve({ ok: false, error: String(e.message || e) }); }
    });
  });
});

ipcMain.handle('places', () => {
  const out = [];
  for (const key of ['desktop', 'documents', 'downloads', 'pictures', 'home']) {
    try { out.push({ key, path: app.getPath(key) }); } catch (e) {}
  }
  if (process.platform === 'win32') {
    for (let c = 67; c <= 90; c++) { // C: … Z:
      const d = String.fromCharCode(c) + ':\\';
      try { if (fs.existsSync(d)) out.push({ name: d, path: d, drive: true }); } catch (e) {}
    }
  }
  return out;
});

ipcMain.handle('chain', (_e, p) => {
  const parts = [];
  let cur = path.resolve(p);
  for (let i = 0; i < 64; i++) {
    parts.unshift({ name: path.basename(cur) || cur, path: cur });
    const up = path.dirname(cur);
    if (up === cur) break;
    cur = up;
  }
  return parts;
});

ipcMain.handle('list', async (_e, p) => {
  const dirs = [], files = [];
  for (const d of await fs.promises.readdir(p, { withFileTypes: true })) {
    if (d.name.startsWith('.')) continue;
    const full = path.join(p, d.name);
    if (d.isDirectory()) dirs.push({ name: d.name, path: full });
    else if (d.isFile() && FILE_RE.test(d.name)) files.push({ name: d.name, path: full });
    else if (d.isSymbolicLink()) {
      try { const st = await fs.promises.stat(full); if (st.isDirectory()) dirs.push({ name: d.name, path: full }); else if (FILE_RE.test(d.name)) files.push({ name: d.name, path: full }); } catch (e) {}
    }
  }
  return { dirs, files };
});

ipcMain.handle('read', async (_e, p) => {
  if (!FILE_RE.test(p)) throw new Error('unsupported file type');
  return await fs.promises.readFile(p); // Buffer -> Uint8Array in the renderer
});

app.whenReady().then(() => {
  blockNetwork();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
