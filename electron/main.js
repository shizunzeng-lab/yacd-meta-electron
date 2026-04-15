const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage, session } = require('electron');
const path = require('path');
const fs = require('fs');

app.commandLine.appendSwitch('remote-debugging-port', '9222');

const isDev = !app.isPackaged && !fs.existsSync(path.join(__dirname, '..', 'public', 'index.html'));
let mainWindow = null;
let tray = null;

// --- Config ---

function getConfigPath() {
  const appData = process.env.APPDATA || path.join(require('os').homedir(), 'AppData/Roaming');
  return path.join(appData, 'yacd', 'config.jsonc');
}

function stripJsonc(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  let inStr = false;
  let strCh = '';
  while (i < n) {
    const c = src[i];
    const c2 = src[i + 1];
    if (inStr) {
      out += c;
      if (c === '\\' && i + 1 < n) { out += c2; i += 2; continue; }
      if (c === strCh) inStr = false;
      i++;
      continue;
    }
    if (c === '"' || c === "'") { inStr = true; strCh = c; out += c; i++; continue; }
    if (c === '/' && c2 === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && c2 === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue; }
    out += c;
    i++;
  }
  return out.replace(/,(\s*[}\]])/g, '$1');
}

function loadConfig() {
  const cfgPath = getConfigPath();
  try {
    if (fs.existsSync(cfgPath)) {
      return JSON.parse(stripJsonc(fs.readFileSync(cfgPath, 'utf-8')));
    }
  } catch { /* ignore */ }
  return null;
}

function ensureDefaultConfig() {
  const cfgPath = getConfigPath();
  const cfgDir = path.dirname(cfgPath);
  if (!fs.existsSync(cfgPath)) {
    try {
      fs.mkdirSync(cfgDir, { recursive: true });
      fs.writeFileSync(cfgPath, JSON.stringify({
        baseURL: 'http://127.0.0.1:9090',
        secret: '',
        panelWidth: 320,
      }, null, 2));
    } catch { /* ignore */ }
  }
}

// Copy config.jsonc into public/ so fetch('./config.jsonc') works with loadFile
function syncConfigToPublic() {
  const cfgPath = getConfigPath();
  const publicCfg = path.join(__dirname, '..', 'public', 'config.jsonc');
  try {
    if (fs.existsSync(cfgPath)) {
      fs.copyFileSync(cfgPath, publicCfg);
    }
  } catch { /* ignore */ }
}

// Write API config directly to localStorage format so the app connects immediately
function buildLocalStorageState(config) {
  if (!config || !config.baseURL) return null;
  return JSON.stringify({
    clashAPIConfigs: [
      { baseURL: config.baseURL, secret: config.secret || '', addedAt: Date.now() }
    ],
    selectedClashAPIConfigIndex: 0,
  });
}

// --- Single Instance ---

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.hide();
      } else {
        mainWindow.show();
        mainWindow.focus();
      }
    }
  });
}

// --- Window ---

function getIconPath() {
  if (isDev) return path.join(__dirname, '..', 'assets', 'yacd.ico');
  return path.join(process.resourcesPath, 'yacd.ico');
}

function createWindow() {
  const config = loadConfig();

  mainWindow = new BrowserWindow({
    width: 320,
    height: 600,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    backgroundColor: '#1e1e2e',
    title: 'yacd Panel',
    icon: getIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);

  // Capture renderer console output for debugging
  mainWindow.webContents.on('console-message', (_e, level, message, line, sourceId) => {
    const levels = ['DEBUG', 'INFO', 'WARN', 'ERROR'];
    console.log(`[renderer ${levels[level] || level}] ${message} (${sourceId}:${line})`);
  });

  // Log page errors
  mainWindow.webContents.on('did-fail-load', (_e, code, desc, url) => {
    console.log(`[LOAD FAIL] ${code} ${desc} ${url}`);
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    // Inject config into localStorage before React reads it
    const lsState = buildLocalStorageState(config);
    if (lsState) {
      mainWindow.webContents.on('dom-ready', () => {
        mainWindow.webContents.executeJavaScript(
          `try { localStorage.setItem('yacd.metacubex.one', ${JSON.stringify(lsState)}); } catch(e) {}`
        );
      });
    }

    syncConfigToPublic();
    mainWindow.loadFile(path.join(__dirname, '..', 'public', 'index.html'));
  }

  // Hide to tray instead of closing
  mainWindow.on('close', (e) => {
    if (!app.isQuitting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });
}

// --- Tray ---

function createTray() {
  const iconPath = getIconPath();
  let icon;
  try {
    icon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  } catch {
    icon = nativeImage.createEmpty();
  }

  tray = new Tray(icon);
  tray.setToolTip('yacd Panel');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示/隐藏',
      click: () => {
        if (mainWindow.isVisible()) {
          mainWindow.hide();
        } else {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        app.isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);

  tray.on('click', () => {
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

// --- IPC: Connection Detail ---

function setupIPC() {
  ipcMain.handle('open-connection-detail', (_event, data) => {
    const detailWin = new BrowserWindow({
      width: 360,
      height: 420,
      resizable: false,
      maximizable: false,
      fullscreenable: false,
      backgroundColor: '#1e1e2e',
      title: '连接详情',
      icon: getIconPath(),
      parent: mainWindow,
      webPreferences: {
        preload: path.join(__dirname, 'detail-preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    detailWin.setMenuBarVisibility(false);
    detailWin.loadFile(path.join(__dirname, 'detail.html'));

    detailWin.webContents.on('did-finish-load', () => {
      detailWin.webContents.send('detail-data', data);
    });

    return true;
  });
}

// --- App Lifecycle ---

app.whenReady().then(() => {
  ensureDefaultConfig();
  createWindow();
  createTray();
  setupIPC();
});

app.on('window-all-closed', () => {
  // Keep running in tray
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  } else {
    mainWindow.show();
  }
});
