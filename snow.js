// snow.js: Part 4, the snow scene.
// Falling snow (CSS-only layers, no per-frame JS), piles on the taskbar and on the tops of your real windows,
// kicking snow with the mouse, snowballs, snowmen with a dress-up panel, the snowplow, snowball fights.
(function () {
  'use strict';
  const N = window.Nadhem, S = N.S, K = window.kimbo, SA = window.SnowArt;
  const L = window.LINES.snow;
  N.scenes.snow = true;

  const B = 3;                       // pile column width (px)
  const SC = 2;                      // sprite scale
  const FLOOR_CAP = 26, WIN_CAP = 14;
  const RATE = { light: 0.015, medium: 0.04, blizzard: 0.12 };   // chance per column per second to grow 1px
  const MAX_BALLS = 6, MAX_MEN = 4;
  let on = false;

  // ---------- DOM ----------
  const fallEl = document.createElement('div'); fallEl.id = 'snowfall';
  const pileEl = document.createElement('canvas'); pileEl.id = 'snowpile';
  const fxEl = document.createElement('canvas'); fxEl.id = 'snowfx';
  document.body.append(pileEl, fxEl, fallEl);
  const pctx = pileEl.getContext('2d'), fctx = fxEl.getContext('2d');
  function sizeCanvases() {
    for (const c of [pileEl, fxEl]) { c.width = S.geo.width; c.height = S.geo.height; }
    drawPile();
  }

  // ---------- falling snow: tiles that slide down by exactly one tile and loop (GPU only) ----------
  const LAYERS = [
    { size: 256, count: 26, flake: 2, alpha: 0.7, dur: 15, sway: 12, swayDur: 5 },
    { size: 256, count: 14, flake: 3, alpha: 0.9, dur: 9.5, sway: 20, swayDur: 4 },
    { size: 320, count: 7, flake: 4, alpha: 1, dur: 6, sway: 30, swayDur: 3.2 },
  ];
  const tileCache = {};
  function buildFall() {
    fallEl.innerHTML = '';
    const lvl = S.settings.snowIntensity || 'medium';
    let n = lvl === 'light' ? 1 : lvl === 'blizzard' ? 3 : 2;
    if (S.onBattery) n = Math.max(1, n - 1);
    const mult = lvl === 'blizzard' ? 2.2 : lvl === 'light' ? 0.7 : 1;
    const speed = lvl === 'blizzard' ? 0.6 : 1;
    LAYERS.slice(0, n).forEach((l, i) => {
      const key = [i, mult].join(':');
      const tile = tileCache[key] || (tileCache[key] = SA.flakeTile(l.size, Math.round(l.count * mult), l.flake, l.alpha, 7 + i * 31));
      const sway = document.createElement('div'); sway.className = 'sway';
      sway.style.setProperty('--sw', l.sway + 'px'); sway.style.animationDuration = l.swayDur + 's';
      const fl = document.createElement('div'); fl.className = 'flakes';
      fl.style.backgroundImage = `url(${tile})`; fl.style.backgroundSize = `${l.size}px ${l.size}px`;
      fl.style.setProperty('--t', l.size + 'px'); fl.style.top = -l.size + 'px';
      fl.style.animationDuration = l.dur * speed + 's';
      sway.appendChild(fl); fallEl.appendChild(sway);
    });
  }

  // ---------- piles: shelves (floor + window tops), one height per 3px column ----------
  const shelves = new Map();
  let floor = null;
  function makeShelf(id, x, y, w, cap) {
    const n = Math.max(1, Math.floor(w / B));
    const sh = { id, x, y, w: n * B, w0: w, n, cap, h: new Float32Array(n), vis: new Uint8Array(n).fill(1), capAt: new Float32Array(n) };
    for (let i = 0; i < n; i++) sh.capAt[i] = id === 'floor' ? cap : cap * Math.min(1, Math.sqrt((Math.min(i, n - 1 - i) + 0.5) / 7));
    return sh;
  }
  function prefill(sh, frac) { for (let i = 0; i < sh.n; i++) sh.h[i] = Math.floor(sh.capAt[i] * frac * (0.75 + Math.random() * 0.4)); relax(sh); relax(sh); }
  function buildFloor() {
    const old = floor;
    const x = S.geo.workLeft || 0, w = (S.geo.workRight || S.geo.width) - x;
    floor = makeShelf('floor', x, S.geo.floorY, w, FLOOR_CAP);
    if (old) for (let i = 0; i < floor.n; i++) floor.h[i] = old.h[Math.min(old.n - 1, Math.floor(i * old.n / floor.n))];
    else prefill(floor, 0.45);
    shelves.set('floor', floor);
  }
  function relax(sh) {
    const h = sh.h;
    for (let i = 0; i < sh.n - 1; i++) {
      if (!sh.vis[i] || !sh.vis[i + 1]) continue;
      const d = h[i] - h[i + 1];
      if (d > 2) { const m = (d - 2) / 2; h[i] -= m; h[i + 1] += m; } else if (d < -2) { const m = (-d - 2) / 2; h[i] += m; h[i + 1] -= m; }
    }
  }
  function colAt(sh, x) { return Math.floor((x - sh.x) / B); }
  function floorH(x) {
    if (!on || !floor) return 0;
    const i = colAt(floor, x);
    let s = 0, c = 0;
    for (let k = i - 3; k <= i + 3; k++) if (k >= 0 && k < floor.n) { s += floor.h[k]; c++; }
    return c ? Math.round(s / c) : 0;
  }
  function floorAvg() { if (!floor) return 0; let s = 0; for (let i = 0; i < floor.n; i++) s += floor.h[i]; return s / floor.n; }
  function addToFloor(x, amt) {
    if (!floor) return;
    // spread a little so landing snow makes a heap, not a spike
    const i = colAt(floor, x);
    for (let k = -2; k <= 2; k++) {
      const j = Math.max(0, Math.min(floor.n - 1, i + k));
      floor.h[j] = Math.min(FLOOR_CAP * 1.6, floor.h[j] + amt * [0.1, 0.22, 0.36, 0.22, 0.1][k + 2]);
    }
  }

  function deposit() {
    if (!on) return;
    const rate = RATE[S.settings.snowIntensity] || RATE.medium;
    const r = rate * (S.onBattery ? 0.7 : 1);
    let changed = false;
    for (const sh of shelves.values()) {
      for (let i = 0; i < sh.n; i++) if (sh.vis[i] && sh.h[i] < sh.capAt[i] && Math.random() < r) { sh.h[i] += 1; changed = true; }
      relax(sh);
    }
    // anything resting on the floor follows the snow height
    for (const b of balls) if (!b.moving && !b.on && b !== drag?.b) placeBall(b);
    for (const m of men) placeMan(m);
    if (changed) requestDraw(2000);
  }

  let drawTimer = null, drawAt = 0;
  function requestDraw(delay) {
    const t = performance.now() + delay;
    if (drawTimer && drawAt <= t) return;
    clearTimeout(drawTimer); drawAt = t;
    drawTimer = setTimeout(() => { drawTimer = null; drawPile(); }, delay);
  }
  function drawPile() {
    pctx.clearRect(0, 0, pileEl.width, pileEl.height);
    if (!on) return;
    for (const sh of shelves.values()) {
      const top = (i) => (i >= 0 && i < sh.n && sh.vis[i] ? Math.round(sh.h[i]) : 0);
      pctx.fillStyle = '#eef4fb';
      for (let i = 0; i < sh.n; i++) { const hh = top(i); if (hh > 0) pctx.fillRect(sh.x + i * B, sh.y - hh, B, hh); }
      pctx.fillStyle = '#ffffff';
      for (let i = 0; i < sh.n; i++) { const hh = top(i); if (hh > 2) pctx.fillRect(sh.x + i * B, sh.y - hh, B, 2); }
      // outline so it still reads on white windows
      pctx.fillStyle = '#8ea6c4';
      for (let i = 0; i < sh.n; i++) {
        const hh = top(i); if (hh <= 0) continue;
        const x = sh.x + i * B, y = sh.y - hh;
        pctx.fillRect(x, y - 1, B, 1);
        const l = top(i - 1), r = top(i + 1);
        if (l < hh) pctx.fillRect(x - 1, y - 1, 1, hh - l + 1);
        if (r < hh) pctx.fillRect(x + B, y - 1, 1, hh - r + 1);
      }
    }
  }

  // ---------- your windows (Windows: main.js lists them, front first) ----------
  let wins = [], seenWindows = false;
  K.on('windows', (list) => { wins = Array.isArray(list) ? list : []; syncWindows(); });
  function syncWindows() {
    if (!on) return;
    const allow = S.settings.snowWindows !== false;
    const keep = new Set(['floor']);
    if (allow) wins.forEach(([id, x, y, w, h], idx) => {
      if (y < (S.geo.workTop || 0) + 12 || y > S.geo.floorY - 60 || x + w < 20 || x > S.geo.width - 20) return; // maximised / off screen
      id = 'w' + id; keep.add(id);
      let sh = shelves.get(id);
      if (sh && (Math.abs(sh.x - x) > 1 || Math.abs(sh.y - y) > 1 || Math.abs(sh.w0 - w) > 3)) { shake(sh); sh = null; }
      if (!sh) { sh = makeShelf(id, x, y, w, WIN_CAP); if (!seenWindows) prefill(sh, 0.4); shelves.set(id, sh); }
      // hide the parts of the top edge that a window in front covers
      for (let i = 0; i < sh.n; i++) {
        const cx = sh.x + i * B + 1;
        let vis = cx >= 0 && cx < S.geo.width;
        for (let j = 0; j < idx && vis; j++) { const f = wins[j]; if (cx >= f[1] && cx < f[1] + f[3] && y >= f[2] - 2 && y < f[2] + f[4]) vis = false; }
        sh.vis[i] = vis ? 1 : 0;
      }
    });
    for (const [id, sh] of shelves) if (!keep.has(id)) shake(sh);
    seenWindows = true;
    requestDraw(60);
  }
  // window moved / closed / resized: its snow falls down to the floor
  function shake(sh) {
    shelves.delete(sh.id);
    let total = 0;
    for (let i = 0; i < sh.n; i++) {
      if (!sh.vis[i] || sh.h[i] < 1) continue;
      const hh = sh.h[i]; total += hh;
      const k = Math.ceil(hh / 4);
      for (let j = 0; j < k; j++) addPart(sh.x + i * B + Math.random() * B, sh.y - Math.random() * hh, (Math.random() - 0.5) * 1.2, Math.random() * 1.5, hh / k);
    }
    if (total > 400 && Math.random() < 0.2 && !N.me.shown && !S.locked) N.say(N.pick('s-wfall', L.windowFall));
  }

  // ---------- particles (separate canvas, only animated while there are any) ----------
  const parts = [];
  let fxOn = false;
  function addPart(x, y, vx, vy, land) {
    if (parts.length >= (S.onBattery ? 700 : 1600)) { if (land) addToFloor(x, land); return; }
    parts.push({ x, y, vx, vy, land: land || 0 });
    if (!fxOn) { fxOn = true; N.busy.add('snowfx'); N.wake(); }
  }
  function stepParts(f) {
    fctx.clearRect(0, 0, fxEl.width, fxEl.height);
    let landed = false;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vy = Math.min(9, p.vy + 0.32 * f); p.vx *= Math.pow(0.985, f);
      p.x += p.vx * f; p.y += p.vy * f;
      const gy = S.geo.floorY - floorH(p.x);
      if (p.y >= gy || p.y > S.geo.height) {
        if (p.land) { addToFloor(Math.max(floor.x, Math.min(floor.x + floor.w - 1, p.x)), p.land); landed = true; }
        parts.splice(i, 1); continue;
      }
      fctx.fillStyle = '#8ea6c4'; fctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 5, 5);
      fctx.fillStyle = '#ffffff'; fctx.fillRect(Math.round(p.x), Math.round(p.y), 3, 3);
    }
    if (landed) { for (let k = 0; k < 3; k++) relax(floor); requestDraw(250); }
    if (!parts.length) { fxOn = false; N.busy.delete('snowfx'); fctx.clearRect(0, 0, fxEl.width, fxEl.height); }
  }

  // ---------- the mouse kicks snow ----------
  let lastC = null, lastCT = 0, kicks = 0, kickSaid = 0;
  N.on('cursor', (c) => {
    if (!on) return;
    const now = performance.now();
    if (lastC && now - lastCT < 200) {
      const dt = Math.max(8, now - lastCT) / 16.67;
      const vx = (c.x - lastC.x) / dt, vy = (c.y - lastC.y) / dt, sp = Math.hypot(vx, vy);
      if (sp > 2.5) { kickAt(c.x, c.y, vx, vy, sp); bumpBalls(c, vx, vy, sp); }
    }
    lastC = c; lastCT = now;
  });
  function kickAt(x, y, vx, vy, sp) {
    for (const sh of shelves.values()) {
      const i = colAt(sh, x);
      if (i < 0 || i >= sh.n || !sh.vis[i]) continue;
      if (y < sh.y - sh.h[i] - 4 || y > sh.y + 3) continue;
      let took = 0;
      for (let k = i - 2; k <= i + 2; k++) {
        if (k < 0 || k >= sh.n || !sh.vis[k] || sh.h[k] < 1) continue;
        const take = Math.min(sh.h[k], 2 + sp * 0.35);
        sh.h[k] -= take; took += take;
        const n = Math.ceil(take / 2.5);
        for (let j = 0; j < n; j++) addPart(sh.x + k * B + Math.random() * B, sh.y - sh.h[k] - Math.random() * take, vx * 0.45 + (Math.random() - 0.5) * 2.5, -Math.abs(vy) * 0.35 - 2.5 - Math.random() * 3.5, take / n);
      }
      if (took) {
        requestDraw(120);
        // kicking the snow right next to him annoys him a little
        const cx = N.center();
        if (sh === floor && Math.abs(x - cx) < 90 && performance.now() - kickSaid > 60000 && !N.me.shown && !N.busyWithSomething()) { kickSaid = performance.now(); N.say(N.pick('s-kick', L.kick)); }
        if (++kicks % 40 === 0 && N.aura) N.aura.add(5, 'kick');
      }
    }
  }
  // fast cursor polling only right at the snow surface
  N.nearTargets.push((p) => {
    if (!on) return false;
    for (const sh of shelves.values()) {
      if (p.x < sh.x - 10 || p.x > sh.x + sh.w + 10) continue;
      if (sh === floor ? p.y > sh.y - FLOOR_CAP - 50 && p.y < sh.y + 6 : p.y > sh.y - WIN_CAP - 16 && p.y < sh.y + 4) return true;
    }
    return false;
  });

  // ---------- snowballs ----------
  const balls = [];
  const BW = 8 * SC;
  function makeBall(x, y) {
    const el = document.createElement('canvas'); el.className = 'snowball'; el.width = el.height = 8;
    el.style.width = el.style.height = BW + 'px';
    SA.drawSnowball(el.getContext('2d'));
    document.body.appendChild(el);
    const b = { el, x, y, vx: 0, vy: 0, moving: true, on: null };
    el.addEventListener('mousedown', (e) => startDrag(e, b));
    balls.push(b); moveBalls();
    return b;
  }
  function removeBall(b) { const i = balls.indexOf(b); if (i >= 0) balls.splice(i, 1); b.el.remove(); for (const o of balls) if (o.on === b) { o.on = null; o.moving = true; } }
  function placeBall(b) { if (!b.on) b.y = S.geo.floorY - floorH(b.x + BW / 2) + 2; showBall(b); }
  function showBall(b) { b.el.style.transform = `translate(${Math.round(b.x)}px, ${Math.round(b.y - BW)}px)`; }
  function moveBalls() { N.busy.add('balls'); N.wake(); }
  function freeAbove(b) { for (const o of balls) if (o.on === b) { o.on = null; o.moving = true; o.vy = -1; freeAbove(o); } moveBalls(); }
  function stepBalls(f) {
    let any = false;
    for (const b of balls) {
      if (!b.moving || b === drag?.b) continue;
      any = true;
      b.vy = Math.min(14, b.vy + 0.5 * f); b.x += b.vx * f;
      const prevY = b.y; b.y += b.vy * f;
      const lo = (S.geo.workLeft || 0), hi = (S.geo.workRight || S.geo.width) - BW;
      if (b.x < lo) { b.x = lo; b.vx = Math.abs(b.vx) * 0.5; } else if (b.x > hi) { b.x = hi; b.vx = -Math.abs(b.vx) * 0.5; }
      // land on another ball
      let landed = false;
      if (b.vy >= 0) for (const c of balls) {
        if (c === b || c.moving || c === drag?.b) continue;
        const top = c.y - BW + 3;
        if (Math.abs(c.x - b.x) < 11 && prevY <= top + 2 && b.y >= top) {
          b.y = top; b.x = c.x + (b.x - c.x) * 0.3; b.vx = 0; b.vy = 0; b.moving = false; b.on = c; landed = true;
          tone(260);
          checkStack(b);
          break;
        }
      }
      if (landed) { showBall(b); continue; }
      const gy = S.geo.floorY - floorH(b.x + BW / 2) + 2;
      if (b.y >= gy) {
        b.y = gy;
        if (b.vy > 2.5) { b.vy = -b.vy * 0.3; if (Math.abs(b.vx) > 1) splash(b.x + BW / 2, gy, 3); }
        else b.vy = 0;
        b.vx *= Math.pow(0.86, f);
        if (b.vy === 0 && Math.abs(b.vx) < 0.15) { b.vx = 0; b.moving = false; }
      }
      showBall(b);
    }
    if (!any && !drag) N.busy.delete('balls');
  }
  function bumpBalls(c, vx, vy, sp) {
    for (const b of balls) {
      if (b === drag?.b) continue;
      if (c.x >= b.x - 4 && c.x <= b.x + BW + 4 && c.y >= b.y - BW - 4 && c.y <= b.y + 4) {
        freeAbove(b); if (b.on) b.on = null;
        b.moving = true; b.vx = Math.max(-10, Math.min(10, vx * 0.6)); b.vy = Math.min(-2, vy * 0.4 - 2);
        moveBalls();
      }
    }
  }
  function spawnBall(x) {
    if (!on || balls.length >= MAX_BALLS || floorAvg() < 6) return null;
    x = x == null ? floor.x + 60 + Math.random() * (floor.w - 120) : x;
    const i = colAt(floor, x + BW / 2);
    for (let k = i - 2; k <= i + 2; k++) if (k >= 0 && k < floor.n) floor.h[k] = Math.max(0, floor.h[k] - 3);
    requestDraw(200);
    const b = makeBall(x, S.geo.floorY - floorH(x + BW / 2));
    b.vy = -4; return b;
  }
  // three stacked balls become a snowman
  function checkStack(top) {
    const mid = top.on, bot = mid && mid.on;
    if (!mid || !bot) return;
    const x = bot.x + BW / 2 - 16 * SC;
    [top, mid, bot].forEach(removeBall);
    buildMan(x + 0, null, true);
  }

  // drag snowballs with the mouse, throw them
  let drag = null;
  function startDrag(e, b) {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    freeAbove(b); b.on = null;
    drag = { b, dx: e.clientX - b.x, dy: e.clientY - b.y, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, lt: performance.now(), vx: 0, vy: 0, moved: false };
    N.captureAll = true; N.hover(); moveBalls();
  }
  window.addEventListener('mousemove', (e) => {
    if (!drag) return;
    const now = performance.now(), dt = Math.max(8, now - drag.lt) / 16.67;
    drag.vx = (e.clientX - drag.lx) / dt; drag.vy = (e.clientY - drag.ly) / dt;
    drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = now;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 4) drag.moved = true;
    drag.b.x = e.clientX - drag.dx; drag.b.y = e.clientY - drag.dy; showBall(drag.b);
  });
  window.addEventListener('mouseup', () => {
    if (!drag) return;
    const { b, moved, vx, vy } = drag; drag = null;
    N.captureAll = !!panel.open; N.hover();
    b.moving = true;
    if (moved) { b.vx = Math.max(-14, Math.min(14, vx)); b.vy = Math.max(-14, Math.min(14, vy)); }
    else { b.vy = -7; b.vx = (Math.random() - 0.5) * 3; }
    moveBalls();
  });

  // ---------- snowmen ----------
  const men = [];
  const MW = 32 * SC, MH = 48 * SC;
  function randomCfg() { const o = SA.OPTIONS, r = (a) => a[Math.floor(Math.random() * a.length)]; return { hat: r(o.hat), face: r(o.face), body: r(o.body), clothes: r(o.clothes) }; }
  function makeMan(x, cfg) {
    const el = document.createElement('canvas'); el.className = 'snowman'; el.width = 32; el.height = 48;
    el.style.width = MW + 'px'; el.style.height = MH + 'px';
    document.body.appendChild(el);
    const m = { el, x, cfg };
    drawMan(m);
    el.addEventListener('click', (e) => { e.stopPropagation(); openPanel(m); });
    men.push(m); placeMan(m);
    return m;
  }
  function drawMan(m) { const c = m.el.getContext('2d'); c.clearRect(0, 0, 32, 48); SA.drawSnowman(c, m.cfg); }
  function placeMan(m) { m.el.style.transform = `translate(${Math.round(m.x)}px, ${Math.round(S.geo.floorY - floorH(m.x + MW / 2) - MH + 4)}px)`; }
  function saveMen() { N.save('snowmen', men.map((m) => ({ xr: m.x / S.geo.width, cfg: m.cfg }))); }
  function buildMan(x, cfg, celebrate) {
    x = Math.max(floor ? floor.x : 0, Math.min((S.geo.workRight || S.geo.width) - MW, x));
    while (men.length >= MAX_MEN) destroyMan(men[0], 0, true);
    const m = makeMan(x, cfg || randomCfg());
    saveMen();
    splash(x + MW / 2, S.geo.floorY - floorH(x + MW / 2), 14);
    if (celebrate) {
      N.aura && N.aura.count('snowmen');
      if (!N.busyWithSomething()) { N.setState('dance', 2500); N.say(N.pick('s-done', L.snowmanDone)); }
      N.sparkle();
    }
    return m;
  }
  function destroyMan(m, dir, quiet) {
    const i = men.indexOf(m); if (i < 0) return;
    men.splice(i, 1); m.el.remove(); saveMen();
    if (panel.man === m) closePanel();
    if (quiet) return;
    const by = S.geo.floorY - floorH(m.x + MW / 2);
    splash(m.x + MW / 2, by - 40, 24, dir);
    for (let k = 0; k < 3 && balls.length < MAX_BALLS + 2; k++) {
      const b = makeBall(m.x + MW / 2 - BW / 2 + (k - 1) * 6, by - 20 - k * 22);
      b.vx = (dir || (Math.random() - 0.5)) * (3 + Math.random() * 4); b.vy = -3 - Math.random() * 4;
    }
  }
  function splash(x, y, n, dir) {
    for (let k = 0; k < n; k++) addPart(x + (Math.random() - 0.5) * 20, y - Math.random() * 10, (dir || 0) * 3 + (Math.random() - 0.5) * 5, -2 - Math.random() * 5, 0.4);
  }

  // ---------- dress-up panel: "Looking sharp." ----------
  const panel = { el: document.createElement('div'), open: false, man: null, tab: 'hat' };
  panel.el.id = 'dress';
  panel.el.innerHTML = '<div class="dh"><span>Looking sharp.</span><button class="x" title="Close">✕</button></div>' +
    '<div class="tabs"><button data-t="hat">Hat</button><button data-t="face">Face</button><button data-t="body">Body</button><button data-t="clothes">Clothes</button></div>' +
    '<div class="grid"></div><div class="row"><button class="shuffle">🎲 Shuffle</button><button class="knock">Knock over</button></div>';
  document.body.appendChild(panel.el);
  const grid = panel.el.querySelector('.grid');
  panel.el.querySelector('.x').addEventListener('click', () => closePanel());
  panel.el.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => { panel.tab = b.dataset.t; fillPanel(); }));
  panel.el.querySelector('.shuffle').addEventListener('click', () => { const m = panel.man; if (!m) return; m.cfg = randomCfg(); drawMan(m); saveMen(); fillPanel(); dressed(m); });
  panel.el.querySelector('.knock').addEventListener('click', () => { const m = panel.man; closePanel(); if (m) { destroyMan(m, Math.random() < 0.5 ? -1 : 1); N.say(N.pick('s-broken', L.snowmanBroken)); } });
  panel.el.addEventListener('mousedown', (e) => e.stopPropagation());
  document.addEventListener('mousedown', (e) => { if (panel.open && !panel.el.contains(e.target)) closePanel(); }, true);
  function fillPanel() {
    const m = panel.man; if (!m) return;
    panel.el.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === panel.tab));
    grid.innerHTML = '';
    for (const opt of SA.OPTIONS[panel.tab]) {
      const t = document.createElement('button'); t.className = 'tile' + (m.cfg[panel.tab] === opt ? ' on' : '');
      const c = document.createElement('canvas'); c.width = 32; c.height = 48;
      SA.drawSnowman(c.getContext('2d'), Object.assign({}, m.cfg, { [panel.tab]: opt }));
      const l = document.createElement('span'); l.textContent = SA.LABELS[opt];
      t.append(c, l);
      t.addEventListener('click', () => { m.cfg = Object.assign({}, m.cfg, { [panel.tab]: opt }); drawMan(m); saveMen(); fillPanel(); dressed(m); });
      grid.appendChild(t);
    }
    placePanel();
  }
  let dressSaid = 0;
  function dressed(m) {
    if (performance.now() - dressSaid > 20000 && !N.busyWithSomething()) { dressSaid = performance.now(); N.say(N.pick('s-dress', L.dress)); }
    N.aura && N.aura.add(3, 'dress');
  }
  function placePanel() {
    const m = panel.man; if (!m) return;
    const w = panel.el.offsetWidth, h = panel.el.offsetHeight;
    const x = Math.max(8, Math.min(S.geo.width - w - 8, m.x + MW / 2 - w / 2));
    const y = Math.max(8, S.geo.floorY - MH - h - 16);
    panel.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  function openPanel(m) { panel.man = m; panel.open = true; panel.el.classList.add('show'); fillPanel(); N.captureAll = true; N.hover(); }
  function closePanel() { panel.open = false; panel.man = null; panel.el.classList.remove('show'); N.captureAll = !!drag; N.hover(); }

  // clickable things: balls, snowmen, the plow
  N.hitTargets.push(() => {
    if (!on) return null;
    const p = S.cursor; let best = null, bd = 1e9;
    const consider = (r) => { const d = Math.hypot(p.x - (r.x + r.w / 2), p.y - (r.y + r.h / 2)); if (d < bd) { bd = d; best = r; } };
    for (const b of balls) consider({ x: b.x, y: b.y - BW, w: BW, h: BW });
    for (const m of men) consider({ x: m.x + 8, y: S.geo.floorY - floorH(m.x + MW / 2) - MH + 4, w: MW - 16, h: MH });
    return best;
  });

  // ---------- snowplow ----------
  let plow = null;
  const PW = 44 * SC, PH = 24 * SC;
  function tone(freq, d = 0.05, at = 0, vol = 0.02, type) { if (N.tone && S.settings.sounds) N.tone(freq, d, at, vol, type); }
  function honk() { tone(330, 0.12, 0, 0.03, 'square'); tone(330, 0.12, 0.18, 0.03, 'square'); }
  function callPlow() {
    if (!on || plow || (N.game && N.game.on)) return;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const el = document.createElement('canvas'); el.className = 'plow'; el.width = 44; el.height = 24;
    el.style.width = PW + 'px'; el.style.height = PH + 'px';
    document.body.appendChild(el);
    const lo = S.geo.workLeft || 0, hi = S.geo.workRight || S.geo.width;
    plow = { el, dir, x: dir > 0 ? lo - PW - 10 : hi + 10, frame: -1, frameAt: 0, jumped: false, lo, hi };
    honk();
    N.busy.add('plow'); N.wake();
  }
  function stepPlow(f, now) {
    const p = plow;
    const before = p.dir > 0 ? p.x + PW : p.x;
    p.x += p.dir * 4.5 * f;
    const front = p.dir > 0 ? p.x + PW : p.x;
    // clear the columns the blade passed, spray the snow ahead (it lands and gets pushed again: a moving mound)
    const a = colAt(floor, Math.min(before, front)), b = colAt(floor, Math.max(before, front));
    for (let i = Math.max(0, a); i <= Math.min(floor.n - 1, b); i++) {
      const amt = floor.h[i] - 1;
      if (amt <= 0) continue;
      floor.h[i] = 1;
      const n = Math.max(1, Math.ceil(amt / 4));
      for (let k = 0; k < n; k++) addPart(front + p.dir * 4, S.geo.floorY - 6 - Math.random() * 20, p.dir * (4 + Math.random() * 5), -2 - Math.random() * 6, amt / n);
    }
    requestDraw(120);
    // balls in the way get bumped, snowmen get wrecked
    for (const bl of balls) if (!bl.on && bl !== drag?.b && bl.x + BW > Math.min(before, front) - 6 && bl.x < Math.max(before, front) + 6) { freeAbove(bl); bl.moving = true; bl.vx = p.dir * (7 + Math.random() * 3); bl.vy = -5 - Math.random() * 3; moveBalls(); }
    for (const m of men.slice()) if (front > m.x + 14 && front < m.x + MW - 14) { destroyMan(m, p.dir); if (!N.me.shown) N.say(N.pick('s-broken', L.snowmanBroken)); }
    // Nadhem jumps out of the way
    if (!p.jumped && S.settings.showChar !== false && !S.insideHouse && !S.dragging && S.y === 0) {
      const cr = N.charRect();
      const gap = p.dir > 0 ? cr.x - front : front - (cr.x + cr.w);
      if (gap < 26 && gap > -30) {
        p.jumped = true;
        if (S.state === 'sleep') N.setState('idle', 100);
        N.setState('jump', 3000); S.vy = 12.5; S.y = 0.01;
        honk();
        N.say(N.pick('s-plow', L.plow), { hold: 1500 }).then(() => setTimeout(() => { if (!N.me.shown) N.say(N.pick('s-plowA', L.plowAfter)); }, 900));
        N.aura && N.aura.count('plow');
      }
    }
    if (now - p.frameAt > 120) {
      p.frame = p.frame ? 0 : 1; p.frameAt = now;
      const c = p.el.getContext('2d'); c.clearRect(0, 0, 44, 24); SA.drawPlow(c, p.frame);
    }
    p.el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(S.geo.floorY - floorH(p.x + PW / 2) - PH + 2)}px)${p.dir < 0 ? ' scaleX(-1)' : ''}`;
    if ((p.dir > 0 && p.x > p.hi + 20) || (p.dir < 0 && p.x < p.lo - PW - 20)) endPlow();
  }
  function endPlow() { if (!plow) return; plow.el.remove(); plow = null; N.busy.delete('plow'); }

  // ---------- Nadhem in the snow ----------
  let lastFootFrame = -1;
  N.addTicker((f, now) => {
    if (!on) return;
    if (fxOn) stepParts(f);
    if (N.busy.has('balls')) stepBalls(f);
    if (plow) stepPlow(f, now);
    // footprints: each step presses the snow down a little
    if (S.state === 'walk' && S.y === 0 && !S.insideHouse && S.frame !== lastFootFrame) {
      lastFootFrame = S.frame;
      const fx = N.center() + (S.frame ? 7 : -7), i = colAt(floor, fx);
      for (let k = i - 1; k <= i + 1; k++) if (k >= 0 && k < floor.n) floor.h[k] = Math.max(0, floor.h[k] - (k === i ? 2 : 1));
      requestDraw(600);
    }
  });

  async function buildSnowman() {
    if (!on) return N.say('No snow, no snowman. Ask the sky.');
    if (N.busyWithSomething() && S.state !== 'idle') return;
    const tok = ++S.seq;
    const hi = (S.geo.workRight || S.geo.width) - MW - 20;
    let x = N.center() + 50;
    if (x > hi) x = N.center() - 50 - MW;
    await N.say(N.pick('s-sm', ['Snowman time!', 'Watch this. Art.', 'Hold my kahwa.']), { hold: 1200 });
    if (tok !== S.seq) return;
    N.setState('armsUpBrief', 3600, true);
    const bx = x + MW / 2 - BW / 2;
    for (let k = 0; k < 3; k++) {
      const b = makeBall(bx, S.geo.floorY - 360 - k * 40); b.vy = 2;
      splash(bx + BW / 2, S.geo.floorY - floorH(bx), 4);
      await N.sleep(900);
    }
    await N.sleep(800);
    // in case a ball bounced off: finish the job
    const loose = balls.filter((b) => Math.abs(b.x - bx) < 30).slice(0, 3);
    if (loose.length === 3 && !men.some((m) => Math.abs(m.x - x) < 10)) { loose.forEach(removeBall); buildMan(x, null, true); }
    N.unlock();
  }

  // snowball fight: he throws at your cursor, you click him to hit back
  let fight = null;
  N.on('charClick', () => {
    if (!fight) return false;
    fight.you++;
    splash(N.center(), N.charRect().y + 20, 10);
    N.say(N.pick('s-hitme', L.fightHitMe), { hold: 900 });
    S.smileUntil = performance.now() + 900;
    return true;
  });
  function throwBall(tx, ty) {
    const sx = N.center() + 24, sy = N.charRect().y + 30;
    const el = document.createElement('div'); el.className = 'sb-fly';
    document.body.appendChild(el);
    const n = 12, frames = [];
    const lift = Math.min(220, 80 + Math.abs(tx - sx) * 0.25);
    for (let i = 0; i <= n; i++) { const t = i / n; frames.push({ transform: `translate(${sx + (tx - sx) * t - 7}px, ${sy + (ty - sy) * t - lift * 4 * t * (1 - t) - 7}px)` }); }
    tone(700, 0.04);
    return new Promise((res) => { el.animate(frames, { duration: 650, easing: 'linear' }).onfinish = () => { el.remove(); splash(tx, ty, 8); res(); }; });
  }
  async function snowballFight() {
    if (fight || !on) return on ? null : N.say('Snowball fight with what? No snow.');
    const tok = ++S.seq;
    fight = { you: 0, me: 0 };
    N.setState('idle', 25000, true);
    await N.say(L.fightStart, { hold: 2200 });
    const end = performance.now() + 20000;
    while (performance.now() < end && tok === S.seq) {
      N.setState('armsUpBrief', 400, true);
      const tx = S.cursor.x, ty = S.cursor.y;
      await throwBall(tx, ty);
      if (Math.hypot(S.cursor.x - tx, S.cursor.y - ty) < 40) { fight.me++; N.say(N.pick('s-hityou', L.fightHitYou), { hold: 900 }); }
      N.setState('idle', 25000, true);
      await N.sleep(900 + Math.random() * 900);
    }
    const r = fight; fight = null;
    N.unlock();
    if (tok !== S.seq) return;
    N.say(N.pick('s-end', L.fightEnd).replace('{you}', r.you).replace('{me}', r.me));
    N.aura && N.aura.add(20 + r.you * 5, 'snowfight');
    if (r.you > r.me) N.setState('dance', 2500);
  }

  // he wanders over to a snowman: admires it, or "accidentally" kicks it
  async function visitSnowman() {
    const m = men[Math.floor(Math.random() * men.length)];
    if (!m) return;
    const tok = ++S.seq;
    const side = N.center() < m.x + MW / 2 ? -1 : 1;
    await N.goTo(m.x + MW / 2 + side * 70 - 56);
    if (tok !== S.seq || !men.includes(m)) return;
    if (Math.random() < 0.25) {
      N.setState('armsUpBrief', 700);
      destroyMan(m, -side);
      N.say(N.pick('s-kickman', L.snowmanKick));
    } else N.say(N.pick('s-look', L.snowmanLook));
  }

  N.actions.snowman = () => buildSnowman();
  N.actions.snowball = () => snowballFight();
  N.actions.plow = () => (on ? callPlow() : N.say('No snow to plow, sahbi.'));

  // ---------- timers: snowballs appear, the plow passes, he complains about the cold ----------
  let timers = [];
  function every(minMs, maxMs, fn) {
    const t = { id: 0 };
    const go = () => { t.id = setTimeout(() => { try { fn(); } catch (e) { console.error(e); } go(); }, minMs + Math.random() * (maxMs - minMs)); };
    go(); timers.push(t);
  }
  function free() { return !N.busyWithSomething() && !N.me.shown && !N.focusActive?.() && !(N.game && N.game.on); }
  function startTimers() {
    timers.push({ id: setInterval(deposit, 1000) });
    every(90000, 170000, () => { if (S.settings.snowBalls !== false) spawnBall(); });
    every(240000, 480000, () => { if (S.settings.snowPlow !== false && floorAvg() > 10 && !N.focusActive?.()) callPlow(); });
    every(420000, 900000, () => { if (free()) N.say(N.pick('s-cold', L.cold)); });
    every(150000, 300000, () => { if (men.length && free() && S.state === 'idle' && Math.random() < 0.5) visitSnowman(); });
  }
  function stopTimers() { for (const t of timers) { clearTimeout(t.id); clearInterval(t.id); } timers = []; }

  // ---------- turning the scene on and off ----------
  function start() {
    if (on) return;
    on = true; seenWindows = false;
    document.body.classList.add('snowing');
    lastLvl = S.settings.snowIntensity || 'medium'; lastBat = S.onBattery; lastWin = S.settings.snowWindows !== false;
    sizeCanvases(); buildFall(); buildFloor();
    for (const s of N.load('snowmen', [])) if (s && s.cfg) makeMan(s.xr * S.geo.width, s.cfg);
    if (S.settings.snowBalls !== false) setTimeout(() => { spawnBall(); setTimeout(() => spawnBall(), 1500); }, 6000);
    K.send('watch-windows', S.settings.snowWindows !== false);
    N.ground = floorH;
    syncWindows();
    startTimers();
    drawPile();
    setTimeout(() => { if (on && free()) N.say(N.pick('s-start', L.start)); }, 3500);
    S.lastKey = ''; N.wake();
  }
  function stop() {
    if (!on) return;
    on = false;
    document.body.classList.remove('snowing');
    K.send('watch-windows', false);
    stopTimers(); endPlow(); closePanel();
    fallEl.innerHTML = '';
    shelves.clear(); floor = null; parts.length = 0;
    fxOn = false; N.busy.delete('snowfx'); N.busy.delete('balls');
    fctx.clearRect(0, 0, fxEl.width, fxEl.height); drawPile();
    balls.slice().forEach(removeBall);
    men.splice(0).forEach((m) => m.el.remove());   // they stay saved for next time
    N.ground = () => 0;
    N.wake();
  }
  N.on('scene', (sc) => (sc === 'snow' ? start() : stop()));

  let lastLvl = '', lastBat = null, lastWin = null;
  N.on('settings', (s) => {
    if (!on) return;
    const lvl = s.snowIntensity || 'medium';
    if (lvl !== lastLvl || S.onBattery !== lastBat) { lastLvl = lvl; lastBat = S.onBattery; buildFall(); }
    const w = s.snowWindows !== false;
    if (w !== lastWin) { lastWin = w; K.send('watch-windows', w); syncWindows(); }
  });
  K.on('power', () => { if (on && S.onBattery !== lastBat) { lastBat = S.onBattery; buildFall(); } });
  K.on('geometry', () => { if (!on) return; sizeCanvases(); buildFloor(); syncWindows(); men.forEach(placeMan); balls.forEach((b) => { b.moving = true; }); moveBalls(); });

  N.snow = { on: () => on, shelves, balls, men, spawnBall, buildMan, callPlow, floorAvg, openPanel, drawPile, prefill };
})();
