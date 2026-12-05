// main.js — main process: overlay window, tray, settings, cursor polling, helpers.
const { app, BrowserWindow, screen, ipcMain, Tray, Menu, nativeImage, powerMonitor } = require('electron');
const { spawn } = require('child_process');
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
  showHouse: true, houseRoof: 'terracotta', houseWall: 'cream', housePlant: true, houseLights: true, houseFlag: true,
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
  const act = (name, arg) => () => win && win.webContents.send('action', { name, arg });
  const menu = () => Menu.buildFromTemplate([
    { label: 'Open panel', click: () => win && win.webContents.send('tray-click') },
    { type: 'separator' },
    { label: 'Talk', click: act('talk') },
    { label: 'Joke', click: act('joke') },
    { label: 'Trick', click: act('trick') },
    { label: `Feed ${NAME}`, click: act('feed') },
    { label: 'Coffee game', click: act('game') },
    { label: 'Sleep', click: act('sleep') },
    { label: 'Focus 25m (start / stop)', click: act('focus') },
    { label: 'Hold a sign...', click: () => openSign() },
    { label: 'Clear sign', click: act('clearSign') },
    { label: 'Invite a buddy', submenu: ['surprise', 'zitouna', 'cousin', 'friend', 'delivery', 'dog', 'pigeon', 'robot'].map((id) => ({ label: id[0].toUpperCase() + id.slice(1), click: act('buddy', id) })) },
    { label: 'Weather in Paris', click: act('weather') },
    { type: 'separator' },
    { label: `Show ${NAME}`, type: 'checkbox', checked: !!settings.showChar, click: (item) => setSetting('showChar', item.checked, true) },
    { label: 'Notice my apps', type: 'checkbox', checked: !!settings.noticeApps, click: (item) => { setSetting('noticeApps', item.checked, true); appWatcher(); } },
    { label: 'Sounds', type: 'checkbox', checked: !!settings.sounds, click: (item) => setSetting('sounds', item.checked, true) },
    { label: 'Start at login', type: 'checkbox', checked: !!settings.startAtLogin, click: (item) => setSetting('startAtLogin', item.checked, true) },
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
  if (key === 'noticeApps') appWatcher();
  if (notifyPage && win) win.webContents.send('settings', settings);
}

// ---------- small text prompt window for the to-do sign ----------
let signWin = null;
function openSign() {
  if (signWin) { signWin.focus(); return; }
  const wa = screen.getPrimaryDisplay().workArea;
  signWin = new BrowserWindow({
    width: 380, height: 150, x: Math.round(wa.x + (wa.width - 380) / 2), y: Math.round(wa.y + wa.height / 3),
    frame: false, transparent: true, backgroundColor: '#00000000', resizable: false, alwaysOnTop: true,
    skipTaskbar: true, show: false, title: 'Hold a sign',
    webPreferences: { preload: path.join(ROOT, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  signWin.setAlwaysOnTop(true, 'screen-saver');
  signWin.loadFile(path.join(ROOT, 'sign.html'));
  signWin.once('ready-to-show', () => { signWin.show(); signWin.focus(); });
  signWin.on('blur', () => signWin && signWin.close());
  signWin.on('closed', () => { signWin = null; });
}
ipcMain.on('open-sign', openSign);
ipcMain.on('sign-submit', (_e, text) => {
  text = String(text || '').trim().slice(0, 60);
  if (text && win) win.webContents.send('action', { name: 'todo', arg: text });
  if (signWin) signWin.close();
});
ipcMain.on('sign-cancel', () => signWin && signWin.close());

// ---------- noticing apps: one long-running hidden PowerShell (Windows only) ----------
let watcher = null;
const WATCH_PS = `
$ErrorActionPreference = 'SilentlyContinue'
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class FG {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
}
"@
$parent = ${process.pid}
while ($true) {
  if (-not (Get-Process -Id $parent -ErrorAction SilentlyContinue)) { exit }
  $h = [FG]::GetForegroundWindow(); $p = [uint32]0
  [void][FG]::GetWindowThreadProcessId($h, [ref]$p)
  $n = ''
  try { $n = (Get-Process -Id $p -ErrorAction Stop).ProcessName } catch {}
  [Console]::Out.WriteLine($n); [Console]::Out.Flush()
  Start-Sleep -Seconds 10
}`;
function appWatcher() {
  const want = process.platform === 'win32' && settings.noticeApps;
  if (!want) { if (watcher) { watcher.kill(); watcher = null; } return; }
  if (watcher) return;
  const encoded = Buffer.from(WATCH_PS, 'utf16le').toString('base64');
  watcher = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded], { windowsHide: true });
  let buf = '';
  watcher.stdout.on('data', (d) => {
    buf += d.toString();
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const name = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (win && name && name.toLowerCase() !== 'nadhem' && name.toLowerCase() !== 'electron') win.webContents.send('app', name);
    }
  });
  watcher.on('exit', () => { watcher = null; });
  watcher.on('error', () => { watcher = null; });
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
  appWatcher();
  for (const ev of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(ev, fitWindow);
  const sendPower = () => win && win.webContents.send('power', { onBattery: powerMonitor.isOnBatteryPower() });
  powerMonitor.on('on-battery', sendPower);
  powerMonitor.on('on-ac', sendPower);
});
// smoke test: KIMBO_SMOKE=<file.png> captures the overlay after a few seconds, then quits
if (process.env.KIMBO_SMOKE) {
  app.whenReady().then(() => win && win.webContents.on('console-message', (e) => { if (e.level === 'error' || e.level === 3) console.log('PAGE', e.message); }));
  app.whenReady().then(() => setTimeout(async () => {
    try {
      const img = await win.webContents.capturePage();
      fs.writeFileSync(process.env.KIMBO_SMOKE, img.toPNG());
      const info = await win.webContents.executeJavaScript('JSON.stringify({x: Nadhem.S.x, state: Nadhem.S.state, outfit: Nadhem.S.outfit, floor: Nadhem.S.geo.floorY, bubble: Nadhem.me.text.textContent, aura: Nadhem.aura.data.today, house: !!document.getElementById("house").style.transform})');
      console.log('SMOKE', info, 'clickable', clickable, 'poll', pollMode);
    } catch (e) { console.error('SMOKE FAILED', e); }
    app.quit();
  }, 4000));
}

app.on('second-instance', () => win && win.webContents.send('tray-click'));
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => { if (watcher) watcher.kill(); });
