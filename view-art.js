// view-art.js: the changing views behind Nadhem, all drawn in code (pixel art, 1 art px = 2 screen px).
// Shared by the overlay (view.js) and the panel (thumbnails). Each place draws into a W x H canvas given a
// light context: phase (dawn/day/dusk/night), season, weather. Sun and moon follow the real Paris times.
(function () {
  'use strict';
  // ---------- colors ----------
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const toHex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  const SKY = {
    day: ['#4f96e0', '#bfe3f7'], dawn: ['#5f6fb8', '#f8c49a'], dusk: ['#3e3a86', '#f2875a'], night: ['#08122b', '#1f2f58'],
    grey: ['#8794a6', '#c6cdd6'], greyNight: ['#151a24', '#2e3644'],
  };
  const TINT = { day: null, dawn: ['#4a3f6a', 0.25], dusk: ['#4a2440', 0.32], night: ['#0b1430', 0.62] };

  // light context: what time of day it looks like, where the sun is
  function light(now = new Date(), override, weather) {
    const W = window.Work, pt = W.prayerTimes(now);
    const toMin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
    const rise = toMin(pt.sunrise), set = toMin(pt.maghrib), t = now.getHours() * 60 + now.getMinutes();
    let phase = t < rise - 40 || t > set + 50 ? 'night' : t < rise + 40 ? 'dawn' : t > set - 50 ? 'dusk' : 'day';
    if (override && override !== 'auto') phase = override;
    const sunF = override && override !== 'auto' ? { dawn: 0.04, day: 0.45, dusk: 0.95, night: 0.5 }[phase] : (t - rise) / (set - rise);
    const nightLen = 1440 - (set - rise), moonF = override && override !== 'auto' ? 0.4 : ((t - set + 1440) % 1440) / nightLen;
    const m = now.getMonth(), season = m === 11 || m < 2 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn';
    return { phase, sunF, moonF, season, weather: weather || 'clear', night: phase === 'night' };
  }

  // drawing kit bound to a canvas + light
  function kit(c, W, H, L) {
    const sky = L.weather !== 'clear' ? (L.night ? SKY.greyNight : SKY.grey) : SKY[L.phase];
    const tint = TINT[L.phase];
    const shade = (col, depth = 0) => {
      let out = depth ? mix(col, sky[1], depth * 0.55) : col;
      if (tint) out = mix(out, tint[0], tint[1] + (L.weather !== 'clear' ? 0.08 : 0));
      else if (L.weather !== 'clear') out = mix(out, '#8a929e', 0.18);
      return out;
    };
    const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const P = (x, y, col) => R(x, y, 1, 1, col);
    const disc = (cx, cy, r, col, top) => { for (let dy = -r; dy <= (top ? 0 : r); dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy + r * 0.8)); R(cx - w, cy + dy, w * 2 + 1, 1, col); } };
    const lit = (r, p = 0.45) => (L.night || L.phase === 'dusk' && r() < 0.5) && r() < p;
    const winCol = (r, day) => (lit(r) ? (r() < 0.8 ? '#f6d77a' : '#ffe9a8') : shade(day || '#3a4656'));
    return { c, W, H, L, R, P, disc, shade, sky, lit, winCol, mix };
  }

  function drawSky(k, opts = {}) {
    const { R, W, H, L, sky } = k;
    const bands = 7;
    for (let i = 0; i < bands; i++) R(0, Math.floor((i * H) / bands), W, Math.ceil(H / bands) + 1, mix(sky[0], sky[1], i / (bands - 1)));
    // dithered seams between bands
    for (let i = 1; i < bands; i++) { const y = Math.floor((i * H) / bands); for (let x = (i % 2); x < W; x += 2) R(x, y - 1, 1, 1, mix(sky[0], sky[1], i / (bands - 1))); }
    const r = rng(7);
    if (L.night && L.weather === 'clear') for (let i = 0; i < W / 6; i++) { const x = r() * W, y = r() * H * 0.6; R(x, y, 1, 1, r() < 0.2 ? '#ffffff' : '#b9c6e6'); }
    if (L.weather === 'clear' && !opts.noSun) {
      if (!L.night && L.sunF > -0.05 && L.sunF < 1.05) {
        const x = W * (0.08 + 0.84 * L.sunF), y = H * 0.92 - Math.sin(Math.PI * Math.max(0, Math.min(1, L.sunF))) * H * 0.75;
        k.disc(x, y, 6, L.phase === 'day' ? '#fff3b0' : '#ffd27a'); k.disc(x, y, 4, L.phase === 'day' ? '#fffbe0' : '#ffe2a0');
      } else if (L.night) {
        const f = Math.max(0, Math.min(1, L.moonF)), x = W * (0.1 + 0.8 * f), y = H * 0.85 - Math.sin(Math.PI * f) * H * 0.7;
        k.disc(x, y, 5, '#f2f0e0'); k.disc(x + 3, y - 1, 4, sky[0]);
      }
    }
    // a few flat pixel clouds
    const cr = rng(11), cloud = L.night ? mix(sky[0], '#ffffff', 0.12) : L.weather !== 'clear' ? '#aeb6c2' : mix('#ffffff', sky[1], L.phase === 'day' ? 0.1 : 0.45);
    const n = L.weather !== 'clear' ? Math.ceil(W / 45) : Math.ceil(W / 140);
    for (let i = 0; i < n; i++) { const x = cr() * W, y = 3 + cr() * H * 0.3, w = 14 + cr() * 26; R(x, y + 2, w, 3, cloud); R(x + 4, y, w - 10, 3, cloud); R(x + w * 0.4, y - 2, w * 0.35, 3, cloud); }
  }
  const tree = (k, x, base, h, season, depth = 0) => {
    const { R, shade } = k;
    R(x, base - h, 2, h, shade('#5a3a24', depth));
    if (season === 'winter') { R(x - 3, base - h + 2, 3, 1, shade('#5a3a24', depth)); R(x + 2, base - h + 4, 3, 1, shade('#5a3a24', depth)); return; }
    const col = { spring: '#e9a7c0', summer: '#4f8f3a', autumn: '#d9822b' }[season], col2 = { spring: '#7fb354', summer: '#3d7430', autumn: '#b5541e' }[season];
    R(x - 5, base - h - 6, 12, 7, shade(col2, depth)); R(x - 3, base - h - 9, 8, 4, shade(col, depth)); R(x - 4, base - h - 5, 6, 3, shade(col, depth));
  };
  const palm = (k, x, base, h, depth = 0) => {
    const { R, shade } = k, tr = shade('#7a5a3a', depth), lf = shade('#3f8a3a', depth), lf2 = shade('#2f6a2c', depth);
    for (let i = 0; i < h; i++) R(x + Math.round(Math.sin(i / 6) * 1.5), base - i, 2, 1, tr);
    const tx = x + Math.round(Math.sin(h / 6) * 1.5), ty = base - h;
    [[-1, 0], [1, 0], [-1, 1], [1, 1], [0, -1]].forEach(([dx, dy]) => { for (let i = 1; i <= 7; i++) R(tx + dx * i, ty + dy * (i < 4 ? 0 : i - 3) + (dy === -1 ? -i / 2 : 0), 2, 1, i % 2 ? lf : lf2); });
  };
  // silhouette range from a height function
  const range = (k, fn, col) => { for (let x = 0; x < k.W; x++) { const h = fn(x); k.R(x, k.H - h, 1, h, col); } };

  // ---------- places ----------
  const PLACES = {};
  PLACES.paris = {
    name: 'Paris', sub: 'Rooftops + the Eiffel Tower',
    draw(k) {
      const { R, W, H, L, shade } = k, r = rng(21), snow = L.weather === 'snow' || L.season === 'winter' && L.snowScene;
      drawSky(k);
      // far rooftops + Sacré-Cœur
      range(k, (x) => 14 + Math.round(Math.sin(x / 9) * 2 + (x % 23 < 6 ? 4 : 0)), shade('#8a8fa6', 0.75));
      const sc = Math.round(W * 0.2); k.disc(sc, H - 26, 6, shade('#f0ece0', 0.6), true); R(sc - 7, H - 26, 15, 8, shade('#f0ece0', 0.6)); R(sc - 1, H - 35, 2, 4, shade('#f0ece0', 0.6));
      // Eiffel tower
      const ex = Math.round(W * 0.72), top = Math.max(2, H - Math.round(H * 0.95)), base = H - 10, ec = shade('#6b5a4a', 0.35);
      for (let y = top; y < base; y++) {
        const f = (y - top) / (base - top), half = Math.round(1 + Math.pow(f, 2.4) * 14);
        R(ex - half, y, 2, 1, ec); R(ex + half - 1, y, 2, 1, ec);
        if (y % 3 === 0 && f > 0.15) for (let x = ex - half + 2; x < ex + half - 2; x += 2) R(x, y, 1, 1, ec);
      }
      const plat = (f, w) => { const y = Math.round(top + f * (base - top)); R(ex - w, y, w * 2, 2, ec); };
      plat(0.38, 5); plat(0.66, 9); R(ex - 1, top - 3, 2, 3, ec);
      if (L.night) { P2(k, ex, top - 4, '#ffe9a8'); for (let i = 0; i < 18; i++) { const f = r(); const y = Math.round(top + f * (base - top)), half = Math.round(1 + Math.pow(f, 2.4) * 14); R(ex + (r() < 0.5 ? -half : half - 1), y, 1, 1, '#f6c45a'); } }
      // Haussmann row
      let x = -r() * 20;
      while (x < W) {
        const w = 30 + Math.floor(r() * 22), h = Math.round(H * (0.34 + r() * 0.16)), y = H - h;
        const face = shade(r() < 0.5 ? '#e8dcc4' : '#ddd0b4'), roof = shade('#6f7f92'), roofD = shade('#58677a');
        R(x, y + 7, w, h - 7, face);
        R(x + 2, y + 2, w - 4, 6, roof); R(x + 1, y + 6, w - 2, 2, roofD);
        if (snow) R(x + 2, y + 1, w - 4, 2, '#f4f8fc');
        for (let cx = x + 4; cx < x + w - 4; cx += 9 + Math.floor(r() * 6)) { R(cx, y - 2, 3, 4, shade('#c77a4a')); if (snow) R(cx, y - 3, 3, 1, '#f4f8fc'); }
        for (let dx = x + 5; dx < x + w - 6; dx += 8) { R(dx, y + 3, 3, 3, shade('#e8dcc4')); R(dx + 1, y + 4, 1, 2, k.winCol(r)); }
        for (let wy = y + 11; wy < H - 6; wy += 7) {
          R(x + 2, wy + 4, w - 4, 1, shade('#2a2a30'));            // wrought iron balcony line
          for (let wx = x + 4; wx < x + w - 5; wx += 6) R(wx, wy, 3, 4, k.winCol(r));
        }
        R(x, H - 5, w, 5, shade('#cbbd9e')); R(x + Math.floor(w / 2) - 2, H - 5, 4, 5, shade('#4a3424'));
        x += w + 1;
      }
      // trees + lamps along the street
      for (let tx = 18 + r() * 30; tx < W; tx += 55 + r() * 40) {
        tree(k, Math.round(tx), H, 10 + Math.round(r() * 5), L.season);
        const lx = Math.round(tx + 22); R(lx, H - 13, 1, 13, shade('#2a2a30')); R(lx - 1, H - 15, 3, 2, L.night || L.phase === 'dusk' ? '#ffe29a' : shade('#2a2a30'));
      }
      R(0, H - 1, W, 1, shade('#4a4a52'));
    },
  };
  const P2 = (k, x, y, col) => k.R(x, y, 1, 1, col);

  PLACES.medina = {
    name: 'Tunis medina', sub: 'Domes, Zitouna minaret, Bou Kornine',
    draw(k) {
      const { R, W, H, L, shade, disc } = k, r = rng(33);
      drawSky(k);
      // Bou Kornine: the two horns
      const bx = W * 0.62;
      range(k, (x) => { const d1 = Math.abs(x - bx), d2 = Math.abs(x - bx - 30); return Math.max(10, Math.round(H * 0.62 - Math.min(d1, d2) * 0.9), Math.round(H * 0.45 - Math.abs(x - bx - 15) * 0.35)); }, shade('#7d8a9e', 0.7));
      // houses
      let x = -r() * 10;
      const white = shade('#f4f1ea'), whiteD = shade('#dcd8cf'), blue = shade('#2a6fb5'), green = shade('#2f8a5a');
      while (x < W) {
        const w = 16 + Math.floor(r() * 20), h = Math.round(H * (0.18 + r() * 0.22)), y = H - h;
        R(x, y, w, h, r() < 0.7 ? white : whiteD); R(x, y, w, 1, whiteD);
        if (r() < 0.3) disc(x + w / 2, y, Math.min(6, w / 3), white, true);
        if (r() < 0.6) { const dx = x + 3 + Math.floor(r() * (w - 8)); R(dx, H - 8, 5, 8, r() < 0.75 ? blue : green); R(dx + 1, H - 9, 3, 1, r() < 0.75 ? blue : green); }
        if (h > 14) for (let i = 0; i < 2; i++) { const wx = x + 2 + Math.floor(r() * (w - 5)); R(wx, y + 4, 3, 4, k.winCol(r, '#2a6fb5')); R(wx - 1, y + 8, 5, 1, shade('#4a4a52')); }
        x += w;
      }
      // Zitouna minaret: square tower, crenellations, lantern
      const mx = Math.round(W * 0.33), mh = Math.round(H * 0.78), my = H - mh, sand = shade('#d8c08e'), sandD = shade('#b89e6c');
      R(mx, my + 6, 14, mh - 6, sand); R(mx + 11, my + 6, 3, mh - 6, sandD);
      for (let yy = my + 12; yy < H - 4; yy += 9) { R(mx + 3, yy, 8, 1, sandD); R(mx + 5, yy + 2, 4, 4, sandD); }
      for (let i = 0; i < 14; i += 3) R(mx + i, my + 4, 2, 2, sand);
      R(mx + 4, my, 6, 4, sand); R(mx + 5, my - 4, 4, 4, shade('#3f8a5a')); R(mx + 6, my - 7, 2, 3, shade('#e2c062'));
      if (L.night) R(mx + 6, my + 1, 2, 2, '#ffe9a8');
      // palms
      for (let i = 0; i < 3; i++) palm(k, Math.round(W * (0.12 + i * 0.35) + r() * 20), H, 18 + Math.round(r() * 8));
      R(0, H - 1, W, 1, shade('#b8a888'));
    },
  };

  PLACES.sidibou = {
    name: 'Sidi Bou Said', sub: 'White and blue over the sea',
    draw(k) {
      const { R, W, H, L, shade } = k, r = rng(44);
      drawSky(k);
      const sea = H * 0.62, seaC = shade(L.phase === 'dusk' ? '#4a5a9a' : '#2f7fc0'), seaL = shade('#5aa6dc');
      R(0, sea, W, H - sea, seaC);
      for (let i = 0; i < W / 3; i++) R(r() * W, sea + 2 + r() * (H - sea - 2), 3 + r() * 4, 1, seaL);
      if (L.phase === 'dusk' || L.phase === 'dawn') for (let y = sea + 1; y < H; y += 2) R(W * (0.08 + 0.84 * Math.max(0, Math.min(1, L.sunF))) - 3, y, 6, 1, '#f6b16a');
      // boats
      for (let i = 0; i < 3; i++) { const bx = r() * W, by = sea + 3 + r() * 6; R(bx, by, 7, 2, shade('#ffffff')); R(bx + 3, by - 5, 1, 5, shade('#ffffff')); R(bx + 4, by - 5, 2, 4, shade('#f2f0ea')); }
      // hill rising on the left with stacked houses
      const hill = (x) => Math.max(4, Math.round(H * 0.85 - (x / W) * H * 0.75));
      range(k, (x) => (x < W * 0.75 ? hill(x) : 0), shade('#c9b48a'));
      const white = shade('#f6f4ee'), blue = shade('#1f63b8'), pink = shade('#d8457e'), pink2 = shade('#b43266');
      for (let x = 0; x < W * 0.72;) {
        const w = 10 + Math.floor(r() * 12), top = H - hill(x), rows = Math.max(1, Math.floor((H - top) / 10));
        for (let j = 0; j < rows; j++) {
          const y = top + j * 10 - 2; if (y > H - 4) break;
          R(x, y, w - 1, 9, white); R(x + 2, y + 2, 3, 4, k.winCol(r, '#1f63b8')); R(x + 1, y + 2, 1, 4, blue); R(x + 5, y + 2, 1, 4, blue);
          if (r() < 0.35) { R(x + w - 6, y + 4, 3, 5, blue); }
          if (r() < 0.3) { R(x + w - 4, y - 2, 5, 3, pink); R(x + w - 2, y + 1, 3, 3, pink2); }
        }
        x += w;
      }
      // the lighthouse / minaret on top
      const lx = Math.round(W * 0.08), ly = H - hill(lx) - 18;
      R(lx, ly, 5, 18, white); R(lx - 1, ly - 3, 7, 3, blue); R(lx + 1, ly - 6, 3, 3, white); if (L.night) R(lx + 1, ly - 5, 3, 1, '#ffe9a8');
    },
  };

  PLACES.beach = {
    name: 'Hammamet beach', sub: 'Sea, sand, palms, parasols',
    draw(k) {
      const { R, W, H, L, shade } = k, r = rng(55);
      drawSky(k);
      const hz = Math.round(H * 0.5), sand = Math.round(H * 0.78);
      R(0, hz, W, sand - hz, shade('#2d8ac8')); R(0, hz, W, 1, shade('#6fb6e6'));
      for (let i = 0; i < W / 3; i++) R(r() * W, hz + 2 + r() * (sand - hz - 3), 3 + r() * 5, 1, shade('#6fb6e6'));
      for (let x = 0; x < W; x += 1) { const y = sand + Math.round(Math.sin(x / 7) * 1.2); R(x, y - 1, 1, 2, shade('#e8f4fb')); }
      R(0, sand + 1, W, H - sand, shade('#ecd49a')); for (let i = 0; i < W / 5; i++) R(r() * W, sand + 2 + r() * (H - sand), 1, 1, shade('#d8bc7c'));
      // far boat + yacht
      R(W * 0.4, hz - 2, 10, 2, shade('#ffffff', 0.4)); R(W * 0.4 + 3, hz - 4, 4, 2, shade('#ffffff', 0.4));
      for (let x = 20 + r() * 40; x < W; x += 70 + r() * 70) {
        if (r() < 0.55) palm(k, Math.round(x), H, 22 + Math.round(r() * 10));
        else { // parasol + towel
          const cols = r() < 0.5 ? ['#d9433f', '#f4f1ea'] : ['#2a6fb5', '#ffd84a'];
          R(x, H - 14, 1, 14, shade('#6b5a4a')); for (let i = -7; i <= 7; i++) R(x + i, H - 15 - Math.round(3 - Math.abs(i) * 0.4), 1, 2, shade(cols[Math.abs(i) % 4 < 2 ? 0 : 1]));
          R(x + 3, H - 3, 9, 2, shade(cols[0]));
        }
      }
    },
  };

  PLACES.desert = {
    name: 'Douz, Sahara', sub: 'Dunes, oasis, a caravan',
    draw(k) {
      const { R, W, H, L, shade } = k, r = rng(66);
      drawSky(k);
      range(k, (x) => Math.round(H * 0.36 + Math.sin(x / 40) * 6 + Math.sin(x / 13) * 2), shade('#d9a868', 0.6));
      for (let i = 0; i < 4; i++) palm(k, Math.round(W * 0.7 + i * 9 + r() * 4), H - Math.round(H * 0.3), 12 + Math.round(r() * 6), 0.4);
      range(k, (x) => Math.round(H * 0.22 + Math.sin(x / 26 + 1) * 5 + Math.sin(x / 9) * 1.5), shade('#e8b874', 0.2));
      // shaded faces of the near dunes
      for (let x = 0; x < W; x++) { const h = Math.round(H * 0.22 + Math.sin(x / 26 + 1) * 5 + Math.sin(x / 9) * 1.5); if (Math.cos(x / 26 + 1) < 0) R(x, H - h, 1, 3, shade('#c8945a', 0.2)); }
      // caravan
      const cy = H - Math.round(H * 0.22) - 2, cx0 = Math.round(W * 0.25), camel = shade('#3a2a20', 0.15);
      for (let i = 0; i < 4; i++) {
        const x = cx0 + i * 16, y = cy + Math.round(Math.sin((x) / 26 + 1) * -5);
        R(x, y - 6, 8, 3, camel); R(x + 2, y - 8, 3, 2, camel); R(x + 7, y - 9, 2, 4, camel); R(x + 8, y - 10, 3, 2, camel);
        for (const lx of [x + 1, x + 6]) R(lx, y - 3, 1, 4, camel);
      }
    },
  };

  PLACES.mountains = {
    name: 'Mountains', sub: 'Snowy peaks, pine forest, a chalet',
    draw(k) {
      const { R, W, H, L, shade } = k, r = rng(77);
      drawSky(k);
      const peaks = [];
      for (let x = -20; x < W + 40; x += 50 + r() * 50) peaks.push([x, H * (0.6 + r() * 0.32)]);
      const hAt = (x) => Math.max(...peaks.map(([px, ph]) => ph - Math.abs(x - px) * 0.9));
      for (let x = 0; x < W; x++) {
        const h = Math.round(hAt(x)); R(x, H - h, 1, h, shade('#6e7d96', 0.5));
        const snowLine = L.season === 'summer' ? 10 : L.season === 'winter' ? h : 18;
        R(x, H - h, 1, Math.min(h, snowLine * (h / H) + (L.season === 'winter' ? H * 0.25 : 2)), shade('#f2f6fb', 0.35));
      }
      range(k, (x) => Math.round(H * 0.32 + Math.sin(x / 30) * 5 + Math.sin(x / 11) * 2), shade('#4f6a4a', 0.25));
      const pine = (x, base, h) => { for (let i = 0; i < h; i++) { const w = Math.max(1, Math.round((i / h) * 5)); R(x - w, base - h + i, w * 2 + 1, 1, shade(i % 3 ? '#2f5a36' : '#26492c')); } R(x, base, 1, 2, shade('#4a3424')); if (L.season === 'winter') R(x - 1, base - h + 1, 3, 1, '#f4f8fc'); };
      for (let x = 4 + r() * 8; x < W; x += 6 + r() * 10) pine(Math.round(x), H - 2, 10 + Math.round(r() * 8));
      // chalet with a lit window
      const cx = Math.round(W * 0.58), wood = shade('#8a5a34');
      R(cx, H - 12, 20, 12, wood); for (let i = 0; i < 12; i++) R(cx - 2 + i, H - 13 - i * 0.6, 24 - i * 2, 1, shade(L.season === 'winter' ? '#f2f6fb' : '#6a3a24'));
      R(cx + 4, H - 9, 4, 4, k.lit(rng(3), 0.95) ? '#ffd27a' : shade('#3a4656')); R(cx + 12, H - 8, 4, 8, shade('#4a2a18'));
      R(0, H - 2, W, 2, shade(L.season === 'winter' ? '#eef4fb' : '#4f7a3a'));
    },
  };

  const ORDER = ['paris', 'medina', 'sidibou', 'beach', 'desert', 'mountains'];
  // render a place into a canvas (W x H art px)
  function render(c, id, L) {
    const p = PLACES[id] || PLACES.paris, W = c.canvas.width, H = c.canvas.height;
    c.imageSmoothingEnabled = false; c.clearRect(0, 0, W, H);
    p.draw(kit(c, W, H, L));
  }
  window.ViewArt = { PLACES, ORDER, render, light, mix };
})();
