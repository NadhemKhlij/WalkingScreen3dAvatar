// main.js — main process: overlay window, tray, settings, cursor polling, helpers.
const { app, BrowserWindow, screen, ipcMain, Tray, Menu, nativeImage, powerMonitor } = require('electron');
const path = require('path');
const fs = require('fs');

const ROOT = process.env.KIMBO_ROOT || __dirname;
const NAME = 'Nadhem';

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (process.platform === 'win32') app.setAppUserModelId('com.nadhem.app');
if (!app.requestSingleInstanceLock()) { app.quit(); }
Menu.setApplicationMenu(null);

// ---------- settings (userData/settings.json) ----------
const DEFAULTS = {
  showChar: true, chatty: 'normal', sounds: true, voice: true, localLines: true,
  outfit: 'auto', scene: 'auto', noticeApps: true, breaks: true, buddies: true,
  followCursor: true, battery: true, aura: true, startAtLogin: false, weatherReactions: true,
};
const settingsFile = path.join(app.getPath('userData'), 'settings.json');
let settings = { ...DEFAULTS };
try { Object.assign(settings, JSON.parse(fs.readFileSync(settingsFile, 'utf8'))); } catch {}
let saveTimer = null;
function saveSettings() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { fs.mkdirSync(path.dirname(settingsFile), { recursive: true }); fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2)); } catch (e) { console.error(e); }
  }, 300);
}
function applyLoginItem() {
  if (process.platform === 'linux') return;
  try { app.setLoginItemSettings({ openAtLogin: !!settings.startAtLogin }); } catch {}
}

// ---------- overlay window ----------
let win = null, tray = null;
let clickable = false, pollMode = 'normal', lastCursor = { x: -1, y: -1 }, pollTimer = null;

function geometry() {
  const d = screen.getPrimaryDisplay();
  const b = d.bounds, wa = d.workArea;
  return {
    width: b.width, height: b.height, scaleFactor: d.scaleFactor,
    // floor = bottom of the work area (top of the taskbar), in window coordinates (DIP)
    floorY: wa.y + wa.height - b.y,
    workLeft: wa.x - b.x, workRight: wa.x + wa.width - b.x, workTop: wa.y - b.y,
    origin: { x: b.x, y: b.y },
  };
}

function fitWindow() {
  if (!win) return;
  const g = geometry();
  win.setBounds({ x: g.origin.x, y: g.origin.y, width: g.width, height: g.height });
  win.webContents.send('geometry', g);
}

function createWindow() {
  const g = geometry();
  win = new BrowserWindow({
    x: g.origin.x, y: g.origin.y, width: g.width, height: g.height,
    transparent: true, backgroundColor: '#00000000', frame: false, hasShadow: false,
    focusable: false, skipTaskbar: true, resizable: false, movable: false,
    minimizable: false, maximizable: false, fullscreenable: false, alwaysOnTop: true,
    show: false, title: NAME,
    webPreferences: {
      preload: path.join(ROOT, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      backgroundThrottling: false, spellcheck: false,
    },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile(path.join(ROOT, 'index.html'));
  win.once('ready-to-show', () => { win.showInactive(); fitWindow(); });
  win.webContents.on('did-finish-load', () => {
    win.webContents.send('geometry', geometry());
    // update loaded fine -> clear the "booting" marker (see boot.js)
    const flag = process.env.KIMBO_BOOT_FLAG;
    if (flag) { try { fs.unlinkSync(flag); } catch {} }
  });
  win.on('closed', () => { win = null; });
}

// ---------- cursor polling (the page can't see the mouse while click-through) ----------
function pollDelay() {
  if (!settings.showChar && pollMode !== 'fast') return 1000;
  if (pollMode === 'fast') return 16;
  if (pollMode === 'hidden') return 1000;
  return 125;
}
function pollCursor() {
  pollTimer = null;
  if (win && !win.isDestroyed()) {
    const p = screen.getCursorScreenPoint();
    const b = win.getBounds();
    const x = p.x - b.x, y = p.y - b.y;
    if (x !== lastCursor.x || y !== lastCursor.y) {
      lastCursor = { x, y };
      win.webContents.send('cursor', lastCursor);
    }
  }
  pollTimer = setTimeout(pollCursor, pollDelay());
}
function repoll() { if (pollTimer) clearTimeout(pollTimer); pollTimer = setTimeout(pollCursor, 0); }

// ---------- tray ----------
function trayImage() {
  const p16 = path.join(ROOT, 'assets', 'tray.png');
  const img = nativeImage.createFromPath(p16); // tray@2x.png is picked up automatically
  return img.isEmpty() ? nativeImage.createEmpty() : img;
}
function buildTray() {
  tray = new Tray(trayImage());
  tray.setToolTip(NAME);
  tray.on('click', () => win && win.webContents.send('tray-click'));
  const menu = () => Menu.buildFromTemplate([
    { label: 'Open panel', click: () => win && win.webContents.send('tray-click') },
    { label: `Show ${NAME}`, type: 'checkbox', checked: !!settings.showChar, click: (item) => setSetting('showChar', item.checked, true) },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]);
  tray.on('right-click', () => tray.popUpContextMenu(menu()));
  if (process.platform !== 'win32') tray.setContextMenu(menu());
}

function setSetting(key, value, notifyPage) {
  if (!(key in DEFAULTS)) return;
  settings[key] = value;
  saveSettings();
  if (key === 'startAtLogin') applyLoginItem();
  if (notifyPage && win) win.webContents.send('settings', settings);
}

// ---------- IPC ----------
ipcMain.on('set-clickable', (_e, on) => {
  on = !!on;
  if (!win || on === clickable) return;
  clickable = on;
  win.setIgnoreMouseEvents(!on, { forward: true });
});
ipcMain.on('set-poll', (_e, mode) => {
  if (['fast', 'normal', 'hidden'].includes(mode) && mode !== pollMode) { pollMode = mode; repoll(); }
});
ipcMain.on('set-setting', (_e, key, value) => setSetting(key, value, false));
ipcMain.on('show-char', (_e, on) => setSetting('showChar', !!on, true));
ipcMain.on('quit', () => app.quit());
ipcMain.on('loaded', () => {});
ipcMain.on('log', (_e, ...a) => console.log('[page]', ...a));
ipcMain.handle('get-settings', () => settings);
ipcMain.handle('get-idle', () => powerMonitor.getSystemIdleTime());
ipcMain.handle('get-info', () => ({ version: app.getVersion(), name: NAME, onBattery: powerMonitor.isOnBatteryPower ? powerMonitor.isOnBatteryPower() : false }));

// ---------- lifecycle ----------
app.whenReady().then(() => {
  createWindow();
  buildTray();
  applyLoginItem();
  pollCursor();
  for (const ev of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(ev, fitWindow);
  const sendPower = () => win && win.webContents.send('power', { onBattery: powerMonitor.isOnBatteryPower() });
  powerMonitor.on('on-battery', sendPower);
  powerMonitor.on('on-ac', sendPower);
});
// smoke test: KIMBO_SMOKE=<file.png> captures the overlay after a few seconds, then quits
if (process.env.KIMBO_SMOKE) {
  app.whenReady().then(() => setTimeout(async () => {
    try {
      const img = await win.webContents.capturePage();
      fs.writeFileSync(process.env.KIMBO_SMOKE, img.toPNG());
      const info = await win.webContents.executeJavaScript('JSON.stringify({x: Nadhem.S.x, state: Nadhem.S.state, outfit: Nadhem.S.outfit, floor: Nadhem.S.geo.floorY, bubble: document.querySelector("#bubble .text").textContent})');
      console.log('SMOKE', info, 'clickable', clickable, 'poll', pollMode);
    } catch (e) { console.error('SMOKE FAILED', e); }
    app.quit();
  }, 4000));
}

app.on('second-instance', () => win && win.webContents.send('tray-click'));
app.on('window-all-closed', () => app.quit());
