// browser-stub.js — lets index.html run in a normal browser for previews and tests.
// Inside Electron, preload.js already provides window.kimbo and this file does nothing.
(function () {
  if (window.kimbo && typeof window.kimbo.send === 'function') return;
  const handlers = {};
  const emit = (ch, ...a) => (handlers[ch] || []).forEach((fn) => fn(...a));
  let settings = { showChar: true, chatty: 'normal', sounds: false, voice: false, localLines: true, outfit: 'auto' };
  try { Object.assign(settings, JSON.parse(localStorage.getItem('stub-settings') || '{}')); } catch {}
  let data = {};
  try { data = JSON.parse(localStorage.getItem('stub-data') || '{}'); } catch {}
  window.kimbo = {
    stub: true, platform: 'browser',
    send(ch, ...a) {
      if (ch === 'set-setting' || ch === 'panel-setting') { settings[a[0]] = a[1]; try { localStorage.setItem('stub-settings', JSON.stringify(settings)); } catch {} }
      if (ch === 'panel-setting') emit('settings', Object.assign({}, settings));
      if (ch === 'data-patch') { data[a[0]] = a[1]; try { localStorage.setItem('stub-data', JSON.stringify(data)); } catch {} setTimeout(() => emit('data', a[0], a[1]), 0); }
      if (ch === 'panel-action') emit('action', { name: a[0], arg: a[1] });
      if (ch === 'toggle-panel') window.stubPanelToggles = (window.stubPanelToggles || 0) + 1;
    },
    invoke(ch) {
      if (ch === 'get-settings') return Promise.resolve(settings);
      if (ch === 'get-data') return Promise.resolve(JSON.parse(JSON.stringify(data)));
      if (ch === 'get-idle') return Promise.resolve(0);
      if (ch === 'get-info') return Promise.resolve({ version: 'dev', name: 'Nadhem', onBattery: false });
      return Promise.reject(new Error('no ' + ch));
    },
    on(ch, fn) { (handlers[ch] = handlers[ch] || []).push(fn); },
    emit,
  };
  const geo = () => ({ width: innerWidth, height: innerHeight, floorY: innerHeight - 48, workLeft: 0, workRight: innerWidth, workTop: 0, scaleFactor: devicePixelRatio });
  addEventListener('load', () => emit('geometry', geo()));
  addEventListener('resize', () => emit('geometry', geo()));
  addEventListener('mousemove', (e) => emit('cursor', { x: e.clientX, y: e.clientY }));
})();
