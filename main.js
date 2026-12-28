'use strict';

const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { scanExes, defaultName } = require('./lib/scan');
const { readSettings, writeSettings } = require('./lib/settings');
const { createUpdater } = require('./lib/updater');
const { getLinks, isAllowedLink } = require('./lib/links');

let mainWindow = null;
let updater = null;

function libraryFile() {
  return path.join(app.getPath('userData'), 'library.json');
}

function settingsFile() {
  return path.join(app.getPath('userData'), 'settings.json');
}

function sendToWindows(channel, payload) {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) win.webContents.send(channel, payload);
  }
}

function isFile(p) {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

function samePath(a, b) {
  return process.platform === 'win32'
    ? String(a).toLowerCase() === String(b).toLowerCase()
    : String(a) === String(b);
}

function readLibrary() {
  try {
    const data = JSON.parse(fs.readFileSync(libraryFile(), 'utf8'));
    return Array.isArray(data)
      ? data.filter((e) => e && typeof e.exe === 'string' && typeof e.name === 'string')
      : [];
  } catch {
    return [];
  }
}

function writeLibrary(entries) {
  fs.mkdirSync(path.dirname(libraryFile()), { recursive: true });
  fs.writeFileSync(libraryFile(), JSON.stringify(entries, null, 2), 'utf8');
}

/** Add the real .exe icon (on Windows) and a flag that tells if the file is still there. */
async function withStatus(entries) {
  const out = [];
  for (const entry of entries) {
    const exists = isFile(entry.exe);
    let icon = entry.icon || null;
    if (exists && !icon) {
      try {
        icon = (await app.getFileIcon(entry.exe, { size: 'large' })).toDataURL();
      } catch {
        // Keep the colored letter tile instead.
      }
    }
    out.push({
      name: entry.name,
      folder: entry.folder || path.dirname(entry.exe),
      exe: entry.exe,
      icon,
      exists,
    });
  }
  return out;
}

function registerIpc() {
  ipcMain.handle('library:load', () => withStatus(readLibrary()));

  ipcMain.handle('dialog:pick-folder', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Pick the folder that holds the .exe file',
      buttonLabel: 'Use this folder',
      properties: ['openDirectory'],
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    const folder = result.filePaths[0];
    const exes = scanExes(folder).map((exe) => ({
      exe,
      file: path.basename(exe),
      rel: path.relative(folder, exe),
      name: defaultName(exe),
    }));
    return { folder, exes };
  });

  ipcMain.handle('library:add', async (_event, raw) => {
    const entries = readLibrary();
    const exe = typeof raw?.exe === 'string' ? raw.exe : '';
    const folder =
      typeof raw?.folder === 'string' && raw.folder ? raw.folder : path.dirname(exe);
    if (!exe || !isFile(exe)) {
      throw new Error('That .exe file no longer exists.');
    }
    if (entries.some((e) => samePath(e.exe, exe))) {
      throw new Error('That .exe file is already in the library.');
    }
    let icon = null;
    try {
      icon = (await app.getFileIcon(exe, { size: 'large' })).toDataURL();
    } catch {
      // Keep the colored letter tile instead.
    }
    const typed = typeof raw?.name === 'string' ? raw.name.trim() : '';
    entries.push({ name: typed || defaultName(exe), folder, exe, icon });
    writeLibrary(entries);
    return withStatus(entries);
  });

  ipcMain.handle('library:remove', (_event, exe) => {
    const entries = readLibrary().filter((e) => !samePath(e.exe, String(exe)));
    writeLibrary(entries);
    return withStatus(entries);
  });

  ipcMain.handle('app:launch', (_event, exe) => {
    const file = String(exe);
    if (!isFile(file)) {
      return Promise.resolve({ ok: false, error: 'The .exe file was not found.' });
    }
    return new Promise((resolve) => {
      let child;
      try {
        child = spawn(file, [], {
          cwd: path.dirname(file),
          detached: true,
          stdio: 'ignore',
        });
      } catch (error) {
        resolve({ ok: false, error: error.message });
        return;
      }
      child.once('error', (error) => resolve({ ok: false, error: error.message }));
      child.once('spawn', () => {
        child.unref();
        resolve({ ok: true });
      });
    });
  });

  ipcMain.handle('app:open-folder', async (_event, folder) => {
    const dir = String(folder);
    if (!fs.existsSync(dir)) return 'That folder was not found.';
    return shell.openPath(dir);
  });

  ipcMain.handle('links:get', () => getLinks());

  ipcMain.handle('app:open-link', async (_event, url) => {
    const target = String(url);
    if (!isAllowedLink(target)) return 'That link is not in the link list.';
    try {
      await shell.openExternal(target);
      return '';
    } catch (error) {
      return error.message || 'Could not open the link.';
    }
  });

  ipcMain.handle('settings:get', () => ({
    settings: readSettings(settingsFile()),
    version: app.getVersion(),
  }));

  ipcMain.handle('settings:set-auto-update', async (_event, enabled) => {
    const settings = writeSettings(settingsFile(), {
      ...readSettings(settingsFile()),
      autoUpdate: Boolean(enabled),
    });
    updater.applySettings(settings);
    if (settings.autoUpdate && updater.getStatus().state !== 'downloaded') {
      await updater.check();
    }
    return { settings, status: updater.getStatus() };
  });

  ipcMain.handle('update:status', () => updater.getStatus());
  ipcMain.handle('update:check', () => updater.check());
  ipcMain.handle('update:install', () => updater.install());
}

function createWindow() {
  const isWindows = process.platform === 'win32';
  const options = {
    width: 1120,
    height: 740,
    minWidth: 840,
    minHeight: 560,
    backgroundColor: '#090b11',
    show: false,
    title: 'Ankey Launcher',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  };
  if (isWindows) {
    // Custom top bar; the window buttons stay native.
    options.titleBarStyle = 'hidden';
    options.titleBarOverlay = {
      color: '#0b0d14',
      symbolColor: '#a6b0c3',
      height: 46,
    };
  }

  mainWindow = new BrowserWindow(options);
  mainWindow.setMenuBarVisibility(false);
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
  mainWindow.loadFile(path.join(__dirname, 'app', 'index.html'));
}

const gotLock = app.requestSingleInstanceLock();

if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    updater = createUpdater({ app, send: sendToWindows });
    registerIpc();
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
    const settings = readSettings(settingsFile());
    updater.applySettings(settings);
    if (settings.autoUpdate) {
      // Wait a moment so the window opens fast.
      setTimeout(() => updater.check(), 3000);
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
