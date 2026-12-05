// view.js: the changing view behind Nadhem (art in view-art.js). settings.view: auto (Paris, following the time,
// the season and the real weather) | travel (a new place every few hours) | pick (settings.viewPlace) | off.
// It sits under everything; it fades when the mouse comes near so it never hides what you are working on.
(function () {
  'use strict';
  const N = window.Nadhem, S = N.S, V = window.ViewArt;
  const HEIGHTS = { low: 50, medium: 75, tall: 100 };
  const el = document.createElement('canvas'); el.id = 'view'; document.body.appendChild(el);
  const ctx = el.getContext('2d');
  let key = '', current = null, faded = false;

  const mode = () => S.settings.view || 'auto';
  function placeNow() {
    const m = mode();
    if (m === 'off') return null;
    if (m === 'pick') return V.PLACES[S.settings.viewPlace] ? S.settings.viewPlace : 'paris';
    if (m === 'travel') { const every = (S.settings.viewEvery || 3) * 3600e3, n = V.ORDER.length; return V.ORDER[(Math.floor(Date.now() / every) * 5) % n]; }
    return 'paris';
  }
  function weather(id) {
    if (id !== 'paris') return 'clear';
    if (N.scene && N.scene() === 'snow') return 'snow';
    const w = N.weather || S.weather; return w && w.rain ? 'rain' : w && w.snow ? 'snow' : 'clear';
  }
  function size() { return { W: Math.ceil(((S.geo.workRight || S.geo.width) - (S.geo.workLeft || 0)) / 2), H: HEIGHTS[S.settings.viewHeight] || 75 }; }
  function update(force) {
    const id = S.settings.showChar === false ? null : placeNow();
    if (!id) { el.style.display = 'none'; key = ''; return; }
    el.style.display = '';
    const L = V.light(new Date(), S.settings.viewTime, weather(id));
    L.snowScene = N.scene && N.scene() === 'snow';
    const { W, H } = size();
    const k = [id, L.phase, L.season, L.weather, L.snowScene, Math.round(L.sunF * 40), Math.round(L.moonF * 40), W, H].join('|');
    el.style.opacity = String((S.settings.viewOpacity || 100) / 100 * (faded ? 0.12 : 1));
    if (k === key && !force) return;
    key = k;
    el.width = W; el.height = H;
    el.style.width = W * 2 + 'px'; el.style.height = H * 2 + 'px';
    el.style.transform = `translate(${S.geo.workLeft || 0}px, ${S.geo.floorY - H * 2}px)`;
    V.render(ctx, id, L);
    if (current && current !== id && mode() === 'travel' && !N.quiet() && !N.busyWithSomething()) N.say(`New view: ${V.PLACES[id].name}!`);
    current = id;
  }
  N.on('cursor', (c) => {
    if (S.settings.viewFade === false || el.style.display === 'none') { if (faded) { faded = false; update(); } return; }
    const H = size().H * 2, near = c.y > S.geo.floorY - H - 12 && c.y < S.geo.floorY && !N.inR(c, N.charRect(), 10);
    if (near !== faded) { faded = near; update(); }
  });
  for (const ev of ['settings', 'weather', 'scene']) N.on(ev, () => update());
  window.kimbo.on('geometry', () => setTimeout(() => update(true), 0));
  N.on('start', () => { update(true); setInterval(update, 30000); });
  N.view = { update, placeNow };
})();
