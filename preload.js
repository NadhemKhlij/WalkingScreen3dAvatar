// preload.js — the only bridge between the page and the main process. Allow-listed channels only.
const { contextBridge, ipcRenderer } = require('electron');

const SEND = ['set-clickable', 'set-poll', 'set-setting', 'show-char', 'quit', 'loaded', 'log', 'open-sign', 'sign-submit', 'sign-cancel', 'watch-windows', 'data-patch', 'toggle-panel', 'panel-hide', 'panel-setting', 'panel-action'];
const INVOKE = ['get-settings', 'get-idle', 'get-info', 'get-data'];
const ON = ['geometry', 'cursor', 'power', 'tray-click', 'settings', 'show-char', 'action', 'app', 'windows', 'data', 'panel-open', 'panel-opened'];

contextBridge.exposeInMainWorld('kimbo', {
  send(ch, ...args) { if (SEND.includes(ch)) ipcRenderer.send(ch, ...args); },
  invoke(ch, ...args) { return INVOKE.includes(ch) ? ipcRenderer.invoke(ch, ...args) : Promise.reject(new Error('blocked channel ' + ch)); },
  on(ch, fn) { if (ON.includes(ch)) ipcRenderer.on(ch, (_e, ...args) => fn(...args)); },
  platform: process.platform,
});
