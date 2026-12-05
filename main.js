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
  office: 'both',
  // control panel: what runs on its own
  roam: true, officeChat: true, autoSalute: true, reminders: true, habitReminders: true, brief: true, dnd: false,
  prayer: false, prayerMethod: 'uoif',
  view: 'auto', viewPlace: 'paris', viewEvery: 3, viewHeight: 'medium', viewFade: true, viewOpacity: 100, viewTime: 'auto',
  snowIntensity: 'medium', snowWindows: true, snowBalls: true, snowPlow: true,
};
const settingsFile = path.join(app.getPath('userData'), 'settings.json');
let settings = { ...DEFAULTS };
try { Object.assign(settings, JSON.parse(fs.readFileSync(settingsFile, 'utf8'))); } catch {}
// once: older versions saved office 'auto' (one at a time); the new default shows both side by side
if (!settings.officeBothOnce) { if (settings.office === 'auto') settings.office = 'both'; settings.officeBothOnce = true; }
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

// ---------- data (userData/data.json): tasks, focus, habits, reminders, daily log. Both windows share it. ----------
const dataFile = path.join(app.getPath('userData'), 'data.json');
let data = {};
try { data = JSON.parse(fs.readFileSync(dataFile, 'utf8')) || {}; } catch {}
let dataTimer = null;
function saveData() {
  clearTimeout(dataTimer);
  dataTimer = setTimeout(() => {
    try { fs.mkdirSync(path.dirname(dataFile), { recursive: true }); fs.writeFileSync(dataFile + '.tmp', JSON.stringify(data, null, 1)); fs.renameSync(dataFile + '.tmp', dataFile); } catch (e) { console.error(e); }
  }, 250);
}
const DATA_KEYS = ['tasks', 'focus', 'focusRun', 'habits', 'habitLog', 'reminders', 'log', 'brief'];
function patchData(key, value) {
  if (!DATA_KEYS.includes(key)) return;
  data[key] = value; saveData();
  for (const w of [win, panelWin]) if (w && !w.isDestroyed()) w.webContents.send('data', key, value);
}
ipcMain.on('data-patch', (_e, key, value) => patchData(key, value));
ipcMain.handle('get-data', () => data);
process.on('exit', () => { if (dataTimer) { try { fs.writeFileSync(dataFile, JSON.stringify(data, null, 1)); } catch {} } });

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
  tray.on('click', () => togglePanel());
  const act = (name, arg) => () => win && win.webContents.send('action', { name, arg });
  const menu = () => Menu.buildFromTemplate([
    { label: 'Open panel', click: () => togglePanel(null, true) },
    { type: 'separator' },
    { label: 'Talk', click: act('talk') },
    { label: 'Joke', click: act('joke') },
    { label: 'Trick', click: act('trick') },
    { label: `Feed ${NAME}`, click: act('feed') },
    { label: 'Coffee game', click: act('game') },
    { label: 'Sleep', click: act('sleep') },
    { label: 'Focus (start / stop)', click: act('focus') },
    { label: 'Hold a sign...', click: () => openSign() },
    { label: 'Clear sign', click: act('clearSign') },
    { label: 'Invite a buddy', submenu: ['surprise', 'zitouna', 'amal', 'cousin', 'delivery', 'dog', 'pigeon', 'robot'].map((id) => ({ label: id[0].toUpperCase() + id.slice(1), click: act('buddy', id) })) },
    { label: 'Weather in Paris', click: act('weather') },
    { label: 'Raise a fist with the comrades', click: act('salute') },
    { label: 'View', submenu: [['auto', 'Paris (time + season)'], ['travel', 'Travel'], ['off', 'Off']].map(([v, l]) => ({ label: l, type: 'radio', checked: (settings.view || 'auto') === v, click: () => setSetting('view', v, true) })) },
    { label: 'Scene', submenu: [['auto', 'Auto (weather + season)'], ['snow', 'Snow'], ['off', 'Off']].map(([v, l]) => ({ label: l, type: 'radio', checked: (settings.scene || 'auto') === v, click: () => setSetting('scene', v, true) })) },
    { label: 'Snow', submenu: [
      ...[['light', 'Light'], ['medium', 'Medium'], ['blizzard', 'Blizzard']].map(([v, l]) => ({ label: l, type: 'radio', checked: settings.snowIntensity === v, click: () => setSetting('snowIntensity', v, true) })),
      { type: 'separator' },
      { label: 'Snow on my windows', type: 'checkbox', checked: !!settings.snowWindows, click: (item) => setSetting('snowWindows', item.checked, true) },
      { label: 'Snowballs', type: 'checkbox', checked: !!settings.snowBalls, click: (item) => setSetting('snowBalls', item.checked, true) },
      { label: 'Snowplow', type: 'checkbox', checked: !!settings.snowPlow, click: (item) => setSetting('snowPlow', item.checked, true) },
      { type: 'separator' },
      { label: 'Build a snowman', click: act('snowman') },
      { label: 'Snowball fight', click: act('snowball') },
      { label: 'Call the plow', click: act('plow') },
    ] },
    { type: 'separator' },
    { label: `Show ${NAME}`, type: 'checkbox', checked: !!settings.showChar, click: (item) => setSetting('showChar', item.checked, true) },
    { label: 'Notice my apps', type: 'checkbox', checked: !!settings.noticeApps, click: (item) => { setSetting('noticeApps', item.checked, true); appWatcher(); } },
    { label: 'Party offices', submenu: [
      { label: 'Black Panther Party office', type: 'checkbox', checked: officeHas('bpp'), click: () => officeToggle('bpp') },
      { label: 'Parti des Travailleurs office', type: 'checkbox', checked: officeHas('pt'), click: () => officeToggle('pt') },
      { label: 'Take turns, one per hour', type: 'checkbox', checked: settings.office === 'auto', enabled: officeHas('bpp') && officeHas('pt'), click: () => officeToggle('turns') },
    ] },
    { label: 'Sounds', type: 'checkbox', checked: !!settings.sounds, click: (item) => setSetting('sounds', item.checked, true) },
    { label: 'Start at login', type: 'checkbox', checked: !!settings.startAtLogin, click: (item) => setSetting('startAtLogin', item.checked, true) },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]);
  tray.on('right-click', () => tray.popUpContextMenu(menu()));
  if (process.platform !== 'win32') tray.setContextMenu(menu());
}

// settings.office: both | auto (take turns) | bpp | pt | off, shown as one checkbox per office
const officeHas = (id) => { const o = settings.office || 'both'; return o === 'both' || o === 'auto' || o === id; };
function officeToggle(what) {
  const o = settings.office || 'both';
  if (what === 'turns') return setSetting('office', o === 'auto' ? 'both' : 'auto', true);
  const bpp = what === 'bpp' ? !officeHas('bpp') : officeHas('bpp'), pt = what === 'pt' ? !officeHas('pt') : officeHas('pt');
  setSetting('office', bpp && pt ? (o === 'auto' ? 'auto' : 'both') : bpp ? 'bpp' : pt ? 'pt' : 'off', true);
}

function setSetting(key, value, notifyPage) {
  if (!(key in DEFAULTS)) return;
  settings[key] = value;
  saveSettings();
  if (key === 'startAtLogin') applyLoginItem();
  if (key === 'noticeApps') appWatcher();
  if (notifyPage && win) win.webContents.send('settings', settings);
  if (panelWin && !panelWin.isDestroyed()) panelWin.webContents.send('settings', settings);
}

// ---------- control panel: its own small window above the taskbar (the overlay can't take keyboard focus) ----------
let panelWin = null, panelHiddenAt = 0;
const PANEL_W = 470, PANEL_H = 620;
function placePanel(anchorX) {
  const d = screen.getPrimaryDisplay(), wa = d.workArea;
  const cx = anchorX == null ? wa.x + wa.width - PANEL_W / 2 - 16 : d.bounds.x + anchorX;
  const x = Math.round(Math.max(wa.x + 8, Math.min(wa.x + wa.width - PANEL_W - 8, cx - PANEL_W / 2)));
  panelWin.setBounds({ x, y: wa.y + wa.height - PANEL_H - 8, width: PANEL_W, height: PANEL_H });
}
function createPanel() {
  panelWin = new BrowserWindow({
    width: PANEL_W, height: PANEL_H, frame: false, transparent: true, backgroundColor: '#00000000', resizable: false,
    alwaysOnTop: true, skipTaskbar: true, show: false, title: NAME + ' panel', maximizable: false, minimizable: false, fullscreenable: false,
    webPreferences: { preload: path.join(ROOT, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  panelWin.setAlwaysOnTop(true, 'pop-up-menu');
  panelWin.loadFile(path.join(ROOT, 'panel.html'));
  panelWin.on('blur', () => { if (panelWin && panelWin.isVisible() && !process.env.KIMBO_SMOKE) { panelHiddenAt = Date.now(); panelWin.hide(); } });
  panelWin.on('closed', () => { panelWin = null; });
}
function togglePanel(anchorX, forceOpen, tab) {
  if (!panelWin) createPanel();
  if (panelWin.isVisible() && !forceOpen) { panelWin.hide(); return; }
  if (!forceOpen && Date.now() - panelHiddenAt < 300) return;   // the click that blurred it: leave it closed
  placePanel(anchorX);
  const show = () => { panelWin.show(); panelWin.focus(); panelWin.webContents.send('panel-open', tab || null); };
  if (panelWin.webContents.isLoading()) panelWin.webContents.once('did-finish-load', show); else show();
  if (win) win.webContents.send('panel-opened');
}
ipcMain.on('toggle-panel', (_e, anchorX, tab) => togglePanel(anchorX, false, tab));
ipcMain.on('panel-hide', () => panelWin && panelWin.hide());
ipcMain.on('panel-setting', (_e, key, value) => { setSetting(key, value, true); if (key === 'noticeApps') appWatcher(); });
ipcMain.on('panel-action', (_e, name, arg) => {
  if (name === 'sign') return openSign();
  if (win) win.webContents.send('action', { name, arg });
});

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

// ---------- window tops for the snow: one hidden PowerShell, only while it snows (Windows only) ----------
// Lists visible top-level windows in z-order (front first) as [handle, x, y, w, h] in physical pixels,
// and prints the list only when it changes (checked twice a second).
let winWatcher = null;
const WINDOWS_PS = `
$ErrorActionPreference = 'SilentlyContinue'
Add-Type @"
using System; using System.Text; using System.Runtime.InteropServices;
public static class NW {
  public delegate bool EP(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EP cb, IntPtr l);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern int GetWindowTextLength(IntPtr h);
  [DllImport("user32.dll")] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int a, out RECT r, int s);
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int s);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  static StringBuilder sb; static bool first; static uint self;
  static bool One(IntPtr h, IntPtr l) {
    if (!IsWindowVisible(h) || IsIconic(h) || GetWindowTextLength(h) == 0) return true;
    uint pid; GetWindowThreadProcessId(h, out pid); if (pid == self) return true;
    int cloaked; if (DwmGetWindowAttribute(h, 14, out cloaked, 4) == 0 && cloaked != 0) return true;
    if ((GetWindowLong(h, -20) & 0x80) != 0) return true;
    var cn = new StringBuilder(64); GetClassName(h, cn, 64); string c = cn.ToString();
    if (c == "Progman" || c == "WorkerW" || c == "Shell_TrayWnd" || c == "Shell_SecondaryTrayWnd") return true;
    RECT r; if (DwmGetWindowAttribute(h, 9, out r, 16) != 0) return true;
    if (r.R - r.L < 120 || r.B - r.T < 60) return true;
    if (!first) sb.Append(','); first = false;
    sb.Append('[').Append(h.ToInt64()).Append(',').Append(r.L).Append(',').Append(r.T).Append(',').Append(r.R - r.L).Append(',').Append(r.B - r.T).Append(']');
    return true;
  }
  public static string List(uint me) { sb = new StringBuilder("["); first = true; self = me; EnumWindows(One, IntPtr.Zero); return sb.Append(']').ToString(); }
}
"@
[void][NW]::SetProcessDPIAware()
$parent = ${process.pid}
$last = ''; $n = 0
while ($true) {
  if (($n++ % 20) -eq 0 -and -not (Get-Process -Id $parent -ErrorAction SilentlyContinue)) { exit }
  $j = [NW]::List([uint32]$parent)
  if ($j -ne $last) { [Console]::Out.WriteLine($j); [Console]::Out.Flush(); $last = $j }
  Start-Sleep -Milliseconds 500
}`;
function watchWindows(on) {
  if (!on || process.platform !== 'win32') { if (winWatcher) { winWatcher.kill(); winWatcher = null; } return; }
  if (winWatcher) return;
  const encoded = Buffer.from(WINDOWS_PS, 'utf16le').toString('base64');
  winWatcher = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded], { windowsHide: true });
  let buf = '';
  winWatcher.stdout.on('data', (d) => {
    buf += d.toString();
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line || !win) continue;
      let list; try { list = JSON.parse(line); } catch { continue; }
      const b = win.getBounds();
      const out = [];
      for (const [h, x, y, w, ht] of list) {
        const r = screen.screenToDipRect(null, { x, y, width: w, height: ht });
        out.push([String(h), r.x - b.x, r.y - b.y, r.width, r.height]);
      }
      win.webContents.send('windows', out);
    }
  });
  winWatcher.on('exit', () => { winWatcher = null; });
  winWatcher.on('error', () => { winWatcher = null; });
}
ipcMain.on('watch-windows', (_e, on) => watchWindows(!!on));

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
      if (process.env.KIMBO_SMOKE_PANEL) {
        togglePanel(null, true); await new Promise((r) => setTimeout(r, 1500));
        fs.writeFileSync(process.env.KIMBO_SMOKE_PANEL, (await panelWin.webContents.capturePage()).toPNG());
        console.log('PANEL', panelWin.getBounds(), await panelWin.webContents.executeJavaScript('document.querySelectorAll("nav button").length'));
      }
    } catch (e) { console.error('SMOKE FAILED', e); }
    app.quit();
  }, 4000));
}

app.on('second-instance', () => togglePanel(null, true));
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => { if (panelWin && !panelWin.isDestroyed()) panelWin.destroy(); if (watcher) watcher.kill(); if (winWatcher) winWatcher.kill(); });
