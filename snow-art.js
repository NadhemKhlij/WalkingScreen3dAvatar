// snow-art.js: pixel art for the snow scene. Flake tiles, snowballs, snowmen (with dress-up options), snowplow.
(function (root) {
  'use strict';
  const { R, D } = root.Art;

  // seeded random so tiles look the same every launch
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  // a tile of random white pixel flakes, used as a repeating background
  function flakeTile(size, count, flake, alpha, seed) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'), r = rng(seed);
    for (let i = 0; i < count; i++) {
      const a = alpha * (0.6 + r() * 0.4), fx = Math.floor(r() * (size - flake - 2)) + 1, fy = Math.floor(r() * (size - flake - 2)) + 1;
      x.fillStyle = `rgba(80,100,130,${a * 0.45})`; x.fillRect(fx - 1, fy - 1, flake + 2, flake + 2);
      x.fillStyle = `rgba(255,255,255,${a})`; x.fillRect(fx, fy, flake, flake);
    }
    return c.toDataURL();
  }

  function circle(c, cx, cy, r, col) {
    for (let dy = -Math.floor(r); dy <= Math.floor(r); dy++) {
      const half = Math.floor(Math.sqrt(r * r - dy * dy) + 0.15);
      R(c, cx - half, cy + dy, half * 2 + 1, 1, col);
    }
  }
  function ball(c, cx, cy, r) { // shaded snow ball
    circle(c, cx, cy, r, '#b9cbe0');
    circle(c, cx - 1, cy - 1, r - 1, '#eef4fb');
    D(c, [cx - Math.floor(r / 2), cy - Math.floor(r / 2)], '#ffffff');
  }

  // snowball sprite: 8x8
  const OUTLINE = '#7f97b5';
  function drawSnowball(c) { c.imageSmoothingEnabled = false; circle(c, 4, 4, 3.9, OUTLINE); ball(c, 4, 4, 3.1); }

  // ---------- snowman (32x48) ----------
  const OPTIONS = {
    hat: ['tophat', 'bobble', 'crown', 'cowboy', 'party', 'earmuffs', 'viking', 'santa', 'elf', 'antlers', 'headphones', 'pirate', 'none'],
    face: ['classic', 'shades', 'nadhem', 'moustache', 'beard', 'monocle', 'shocked', 'wink'],
    body: ['stick', 'waving', 'mittens', 'broom', 'gold', 'none'],
    clothes: ['redscarf', 'stripedscarf', 'bowtie', 'tie', 'cape', 'chain', 'none'],
  };
  const LABELS = {
    tophat: 'Top hat', bobble: 'Bobble hat', crown: 'Crown', cowboy: 'Cowboy', party: 'Party hat', earmuffs: 'Earmuffs', viking: 'Viking', santa: 'Santa', elf: 'Elf', antlers: 'Antlers', headphones: 'Headphones', pirate: 'Pirate', none: 'None',
    classic: 'Classic', shades: 'Shades', nadhem: 'Nadhem', moustache: 'Moustache', beard: 'Beard', monocle: 'Monocle', shocked: 'Shocked', wink: 'Wink',
    stick: 'Stick arms', waving: 'Waving', mittens: 'Mittens', broom: 'Broom', gold: 'Gold buttons',
    redscarf: 'Red scarf', stripedscarf: 'Striped scarf', bowtie: 'Bow tie', tie: 'Tie', cape: 'Cape', chain: 'Gold chain',
  };
  const COAL = '#22232a', WOOD = '#6b4a2b', CARROT = '#f08a24', RED = '#d23c3c', GOLD = '#e2c062';
  function line(c, x0, y0, x1, y1, col) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) D(c, [Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n)], col);
  }
  function drawSnowman(c, cfg) {
    cfg = Object.assign({ hat: 'tophat', face: 'classic', body: 'stick', clothes: 'redscarf' }, cfg || {});
    c.imageSmoothingEnabled = false;
    if (cfg.clothes === 'cape') { R(c, 8, 20, 17, 22, '#9b1c2c'); R(c, 7, 30, 19, 12, '#9b1c2c'); R(c, 10, 19, 13, 2, '#7a1622'); }
    // arms behind the body
    const b = cfg.body;
    if (b !== 'none') {
      line(c, 10, 25, 3, 19, WOOD); D(c, [4, 18, 3, 21], WOOD);
      if (b === 'waving') { line(c, 22, 24, 28, 13, WOOD); D(c, [29, 13, 27, 12], WOOD); }
      else if (b !== 'broom') { line(c, 22, 25, 29, 19, WOOD); D(c, [28, 18, 29, 21], WOOD); }
      if (b === 'mittens') { R(c, 2, 17, 3, 3, RED); R(c, b === 'waving' ? 27 : 28, b === 'waving' ? 11 : 17, 3, 3, RED); }
      if (b === 'broom') { R(c, 27, 10, 1, 30, '#8a5f2c'); R(c, 24, 39, 7, 2, '#a8782f'); for (let x = 24; x < 31; x++) R(c, x, 41, 1, 5 + (x % 2), '#d8b04a'); line(c, 22, 25, 27, 24, WOOD); }
    }
    circle(c, 16, 39, 9.4, OUTLINE); circle(c, 16, 26, 7.4, OUTLINE); circle(c, 16, 15, 6.1, OUTLINE);
    ball(c, 16, 39, 8.5);
    ball(c, 16, 26, 6.5);
    ball(c, 16, 15, 5.2);
    // buttons
    const btn = b === 'gold' ? GOLD : COAL;
    D(c, [16, 23, 16, 26, 16, 29, 16, 35, 16, 39], btn);
    // face
    const f = cfg.face;
    const eyes = () => D(c, [14, 13, 18, 13], COAL);
    if (f === 'shades') { R(c, 12, 12, 9, 1, COAL); R(c, 12, 13, 4, 2, COAL); R(c, 17, 13, 4, 2, COAL); D(c, [13, 13, 18, 13], '#5d6a8a'); }
    else if (f === 'nadhem') { // round glasses + beard, like his own face
      for (const gx of [12, 17]) { R(c, gx + 1, 11, 2, 1, COAL); R(c, gx + 1, 15, 2, 1, COAL); R(c, gx, 12, 1, 3, COAL); R(c, gx + 3, 12, 1, 3, COAL); }
      D(c, [16, 12], COAL); D(c, [14, 13, 18, 13], COAL);
      R(c, 12, 17, 9, 2, '#4f3a2d'); R(c, 13, 19, 7, 1, '#4f3a2d'); R(c, 14, 20, 5, 1, '#4f3a2d'); R(c, 14, 17, 5, 1, '#2c1f18');
    } else if (f === 'wink') { D(c, [14, 13], COAL); R(c, 17, 13, 3, 1, COAL); }
    else if (f === 'shocked') { R(c, 13, 12, 2, 2, COAL); R(c, 18, 12, 2, 2, COAL); }
    else if (f === 'monocle') { eyes(); R(c, 17, 11, 3, 1, GOLD); R(c, 17, 15, 3, 1, GOLD); R(c, 16, 12, 1, 3, GOLD); R(c, 20, 12, 1, 3, GOLD); line(c, 20, 15, 21, 21, GOLD); }
    else eyes();
    // carrot nose
    R(c, 16, 15, 3, 1, CARROT); D(c, [19, 15, 16, 16, 17, 16], CARROT); D(c, [20, 15], '#d06a14');
    // mouth
    if (f === 'shocked') R(c, 15, 18, 2, 2, COAL);
    else if (f !== 'nadhem') D(c, [13, 17, 14, 18, 16, 18, 18, 18, 19, 17], COAL);
    if (f === 'moustache') { R(c, 13, 17, 7, 1, '#3a2418'); D(c, [12, 18, 20, 18, 12, 17, 20, 17], '#3a2418'); }
    if (f === 'beard') { R(c, 12, 17, 9, 3, '#e8e8ea'); R(c, 13, 20, 7, 2, '#e8e8ea'); R(c, 14, 22, 5, 1, '#e8e8ea'); D(c, [15, 18, 17, 18], COAL); }
    // clothes
    const cl = cfg.clothes;
    if (cl === 'redscarf' || cl === 'stripedscarf') {
      const col = (x) => cl === 'stripedscarf' ? (x % 2 ? RED : '#ffffff') : RED;
      for (let x = 11; x <= 21; x++) R(c, x, 19, 1, 2, col(x));
      for (let y = 21; y <= 26; y++) R(c, 18, y, 2, 1, col(y));
      D(c, [18, 27, 19, 27], '#9b1c2c');
    } else if (cl === 'bowtie') { R(c, 13, 20, 3, 3, RED); R(c, 17, 20, 3, 3, RED); R(c, 16, 21, 1, 1, '#9b1c2c'); }
    else if (cl === 'tie') { R(c, 15, 20, 3, 1, '#7d1f2b'); R(c, 16, 21, 1, 7, '#7d1f2b'); D(c, [15, 27, 17, 27, 16, 28], '#7d1f2b'); }
    else if (cl === 'chain') { D(c, [11, 21, 12, 22, 13, 23, 14, 24, 15, 24, 16, 25, 17, 24, 18, 24, 19, 23, 20, 22, 21, 21], GOLD); }
    // hats
    const h = cfg.hat;
    if (h === 'tophat') { R(c, 10, 9, 13, 2, COAL); R(c, 12, 1, 9, 8, COAL); R(c, 12, 7, 9, 1, RED); D(c, [13, 2], '#44464f'); }
    else if (h === 'bobble') { R(c, 11, 6, 11, 4, RED); R(c, 12, 5, 9, 1, RED); R(c, 11, 9, 11, 2, '#ffffff'); R(c, 15, 2, 3, 3, '#ffffff'); for (let x = 12; x < 22; x += 2) R(c, x, 6, 1, 3, '#a82222'); }
    else if (h === 'crown') { R(c, 11, 6, 11, 4, GOLD); D(c, [11, 5, 11, 4, 14, 5, 16, 4, 16, 3, 18, 5, 21, 5, 21, 4], GOLD); D(c, [13, 7, 16, 7, 19, 7], RED); D(c, [16, 3], '#5dbbff'); }
    else if (h === 'cowboy') { R(c, 7, 9, 19, 2, '#8a5a34'); D(c, [6, 8, 26, 8], '#8a5a34'); R(c, 12, 3, 9, 6, '#8a5a34'); R(c, 12, 7, 9, 1, '#5b3a22'); D(c, [16, 3], '#6a4226'); }
    else if (h === 'party') { for (let i = 0; i < 9; i++) R(c, 16 - Math.floor(i / 2), 1 + i, 1 + Math.floor(i / 2) * 2, 1, i % 3 === 0 ? '#5dbbff' : i % 3 === 1 ? '#ffd84a' : '#ff5d8a'); R(c, 15, 0, 3, 2, '#ffffff'); }
    else if (h === 'earmuffs') { R(c, 12, 8, 9, 1, '#555'); D(c, [11, 9, 21, 9], '#555'); R(c, 9, 12, 3, 4, '#ff8fb8'); R(c, 21, 12, 3, 4, '#ff8fb8'); }
    else if (h === 'viking') { R(c, 11, 6, 11, 4, '#9aa0aa'); R(c, 12, 5, 9, 1, '#9aa0aa'); R(c, 11, 9, 11, 1, '#7d838d'); D(c, [16, 6, 16, 8], '#7d838d'); R(c, 8, 4, 2, 3, '#f4f0e6'); D(c, [7, 2, 7, 3], '#f4f0e6'); R(c, 23, 4, 2, 3, '#f4f0e6'); D(c, [25, 2, 25, 3], '#f4f0e6'); }
    else if (h === 'santa') { R(c, 11, 6, 11, 4, RED); R(c, 13, 4, 8, 2, RED); R(c, 19, 3, 5, 2, RED); R(c, 23, 4, 2, 4, RED); R(c, 23, 8, 3, 3, '#ffffff'); R(c, 10, 9, 13, 2, '#ffffff'); }
    else if (h === 'elf') { R(c, 11, 6, 11, 4, '#2f9a4a'); R(c, 13, 3, 7, 3, '#2f9a4a'); R(c, 17, 1, 6, 2, '#2f9a4a'); D(c, [23, 2, 24, 3], '#2f9a4a'); D(c, [25, 4], '#ffd84a'); R(c, 10, 9, 13, 2, RED); }
    else if (h === 'antlers') { line(c, 12, 10, 8, 2, '#8a5a34'); line(c, 10, 6, 7, 6, '#8a5a34'); line(c, 20, 10, 24, 2, '#8a5a34'); line(c, 22, 6, 25, 6, '#8a5a34'); D(c, [8, 1, 24, 1], '#8a5a34'); }
    else if (h === 'headphones') { R(c, 12, 8, 9, 1, COAL); D(c, [11, 9, 21, 9, 10, 10, 22, 10], COAL); R(c, 9, 12, 3, 5, COAL); R(c, 21, 12, 3, 5, COAL); D(c, [10, 13, 22, 13], RED); }
    else if (h === 'pirate') { R(c, 9, 7, 15, 3, COAL); R(c, 11, 4, 11, 3, COAL); D(c, [8, 6, 24, 6], COAL); D(c, [16, 5, 15, 6, 17, 6], '#ffffff'); }
  }

  // ---------- snowplow (44x24), facing right ----------
  function drawPlow(c, frame) {
    c.imageSmoothingEnabled = false;
    const Y = '#f2c230', YD = '#c99a1c';
    R(c, 4, 9, 30, 10, Y); R(c, 4, 17, 30, 2, YD); R(c, 2, 11, 3, 6, YD);
    R(c, 10, 2, 13, 8, Y); R(c, 12, 3, 9, 5, '#9cc3e6'); D(c, [13, 4, 14, 4], '#ffffff'); R(c, 16, 3, 1, 5, YD);
    R(c, 15, 0, 3, 2, frame ? '#ff8a1a' : '#ffd84a');
    R(c, 26, 11, 6, 3, '#2a2b31'); D(c, [27, 12, 29, 12], '#55575f');                 // grille
    R(c, 34, 8, 2, 13, '#7d838d'); R(c, 36, 9, 5, 12, '#9aa0aa'); R(c, 41, 11, 2, 10, '#7d838d'); R(c, 36, 20, 7, 1, '#5d6370'); // blade
    R(c, 33, 13, 2, 2, '#3a3a3a');
    for (const wx of [11, 26]) {
      circle(c, wx, 20, 3.5, '#1b1b20');
      D(c, frame ? [wx, 19, wx + 1, 21] : [wx + 1, 19, wx, 21], '#8a8f99');
    }
    D(c, [33, 9], '#ffffff');
  }

  root.SnowArt = { flakeTile, drawSnowball, drawSnowman, drawPlow, OPTIONS, LABELS };
})(window);
