// amal-art.js: Amal (from her sprite sheet): her look, her outfits, and the rides she arrives in.
(function (root) {
  'use strict';
  const { R, D, OUTFITS } = root.Art;
  const cur = () => root.Art.cur();

  const AMAL = {
    skin: '#e6b48f', skinShade: '#cf9874', skinLight: '#f2caa8', skinDark: '#b07a5a',
    hair: '#24170f', hairHi: '#3e2a1c', hairStyle: 'wavy',
    brow: '#2a1a10', browStyle: 'thin', lashes: true, blush: '#e98f8a',
    iris: '#3a2416', lip: '#d0646a', mouth: '#5a1f22', teeth: '#fbf7f0',
    beardStyle: 'none', earringStyle: 'goldhoop', necklace: '#e2b43c',
    glasses: '#141418', glassesStyle: 'square', glassesOn: true,
  };

  const GOLD = '#e2b43c';
  const add = (k, o) => { OUTFITS[k] = o; };
  add('a_tee', {
    label: 'T-shirt oversize', top: '#f6f3ec', topShade: '#ddd8cc', sleeve: '#f6f3ec', sleeveShade: '#ddd8cc', short: true,
    pants: '#25386a', pantsShade: '#1b2a52', shoes: '#f4f4f4', shoesShade: '#cfcfcf',
    detail(c, g) { const y = g.ty; R(c, 19, y + 3, 3, 2, '#3a62b8'); D(c, [20, y + 3], '#d23c3c'); R(c, 15, y + 11, 18, 1, '#e6e1d6'); },
  });
  add('a_hoodie', {
    label: 'Hoodie', top: '#8fae8b', topShade: '#759472', sleeve: '#8fae8b', sleeveShade: '#759472',
    pants: '#1e1e22', pantsShade: '#141417', shoes: '#f4f4f4', shoesShade: '#cfcfcf',
    detail(c, g) { const y = g.ty; R(c, 19, y - 1, 11, 2, '#7d9c79'); D(c, [22, y + 1, 22, y + 2, 26, y + 1, 26, y + 2], '#f0f0f0'); R(c, 19, y + 7, 11, 4, '#82a17e'); },
  });
  add('a_floral', {
    label: "Robe d'été fleurie", top: '#f5a7c0', topShade: '#e48aa8', sleeve: '#f5a7c0', sleeveShade: '#e48aa8', short: true,
    shoes: '#c98a4e', shoesShade: '#a86f3a', flipflops: true,
    skirt: { col: '#f5a7c0', shade: '#e48aa8', len: 7, detail(c, y, n) { for (let x = 13; x < 36; x += 2) D(c, [x, y + n - 1], '#ffd0de'); D(c, [17, y + 2, 22, y + 4, 28, y + 1, 31, y + 4, 25, y + 5], '#ffffff'); } },
    detail(c, g) { const y = g.ty; D(c, [18, y + 3, 23, y + 6, 28, y + 2, 30, y + 8, 20, y + 9, 26, y + 10], '#ffffff'); D(c, [21, y + 4, 27, y + 7], '#ffd84a'); R(c, 20, y, 9, 2, cur().skin); },
  });
  add('a_satin', {
    label: 'Robe de soirée satin', top: '#9fc3ea', topShade: '#7fa8d6', sleeve: null,
    shoes: '#eef0f6', shoesShade: '#c8ccd8',
    skirt: { col: '#9fc3ea', shade: '#7fa8d6', len: 7, detail(c, y, n) { for (let x = 15; x < 34; x += 3) R(c, x, y, 1, n, '#b8d4f2'); } },
    detail(c, g) { const y = g.ty; R(c, 17, y, 15, 2, cur().skin); D(c, [18, y, 30, y], '#7fa8d6'); for (let x = 17; x < 32; x += 3) R(c, x, y + 3, 1, 8, '#b8d4f2'); },
  });
  add('a_offshoulder', {
    label: 'Pull épaules nues + jupe plissée', top: '#17171b', topShade: '#0d0d10', sleeve: '#17171b', sleeveShade: '#0d0d10',
    shoes: '#17171b', shoesShade: '#2a2a30',
    skirt: { col: '#d9c3a0', shade: '#bca684', len: 6, detail(c, y, n) { for (let x = 14; x < 35; x += 2) R(c, x, y + 1, 1, n - 1, '#bca684'); } },
    detail(c, g) { const y = g.ty; R(c, 15, y, 18, 2, cur().skin); R(c, 15, y + 2, 18, 1, '#2a2a30'); for (let x = 16; x < 32; x += 2) R(c, x, y + 3, 1, 8, '#26262c'); },
  });
  add('a_trench', {
    label: 'Trench court + jean', top: '#c49a5c', topShade: '#a68048', sleeve: '#c49a5c', sleeveShade: '#a68048',
    pants: '#25386a', pantsShade: '#1b2a52', shoes: '#141416', shoesShade: '#2c2c30',
    detail(c, g) { const y = g.ty; R(c, 21, y, 7, 11, '#f6f3ec'); R(c, 19, y, 2, 6, '#b48a50'); R(c, 28, y, 2, 6, '#b48a50'); R(c, 15, y + 8, 18, 1, '#8a6a3a'); D(c, [19, y + 5, 29, y + 5], '#6b4a2b'); },
  });
  add('a_cardigan', {
    label: 'Jupe rose + cardigan', top: '#fbe3ea', topShade: '#f0c6d2', sleeve: '#fbe3ea', sleeveShade: '#f0c6d2',
    shoes: '#f4f4f4', shoesShade: '#cfcfcf',
    skirt: { col: '#f19ab4', shade: '#d97c98', len: 5, detail(c, y, n) { for (let x = 14; x < 35; x += 2) D(c, [x, y + n - 1], '#ffffff'); } },
    detail(c, g) { const y = g.ty; R(c, 22, y, 5, 11, '#ffffff'); D(c, [21, y + 2, 21, y + 5, 21, y + 8], GOLD); R(c, 15, y + 10, 18, 1, '#f0c6d2'); },
  });
  add('a_tweed', {
    label: 'Tailleur tweed & perles', top: '#efe7d6', topShade: '#d6cbb2', sleeve: '#efe7d6', sleeveShade: '#d6cbb2',
    shoes: '#17171b', shoesShade: '#2a2a30',
    skirt: { col: '#efe7d6', shade: '#d6cbb2', len: 5, detail(c, y, n) { for (let x = 14; x < 34; x += 3) D(c, [x, y + 1, x + 1, y + 3], '#b9ad94'); R(c, 13, y + n - 1, 23, 1, '#17171b'); } },
    detail(c, g) { const y = g.ty; for (let x = 16; x < 32; x += 3) D(c, [x, y + 2, x + 1, y + 5, x, y + 8], '#b9ad94'); R(c, 15, y, 18, 1, '#17171b'); R(c, 24, y, 1, 11, '#17171b'); D(c, [20, y + 1, 21, y + 2, 22, y + 3, 26, y + 3, 27, y + 2, 28, y + 1], '#ffffff'); },
  });
  add('a_gala', {
    label: 'Robe de gala noire', top: '#141417', topShade: '#0b0b0d', sleeve: null,
    shoes: GOLD, shoesShade: '#b8902a',
    skirt: { col: '#141417', shade: '#26262c', len: 7, flare: 3, detail(c, y, n) { for (let x = 13; x < 36; x += 3) R(c, x, y + 2, 1, n - 2, '#26262c'); } },
    detail(c, g) { const y = g.ty; R(c, 15, y, 18, 2, cur().skin); D(c, [17, y, 31, y], '#141417'); D(c, [17, y - 1, 31, y - 1], '#141417'); },
  });
  add('a_pajama', {
    label: 'Pyjama', top: '#bcdcf4', topShade: '#9cc4e4', sleeve: '#bcdcf4', sleeveShade: '#9cc4e4',
    pants: '#bcdcf4', pantsShade: '#9cc4e4', shoes: '#ffffff', shoesShade: '#d8d8e0',
    detail(c, g) { const y = g.ty; D(c, [18, y + 3, 22, y + 7, 27, y + 4, 30, y + 9, 19, y + 10], '#ffffff'); R(c, 24, y, 1, 11, '#9cc4e4'); },
    legDetail(c, l) { D(c, [l.x + 2, l.y + 2], '#ffffff'); },
    hat(c, g) { const y = g.hy; R(c, 15, y + 6, 19, 7, '#bcdcf4'); R(c, 16, y + 4, 17, 2, '#bcdcf4'); R(c, 15, y + 12, 19, 1, '#9cc4e4'); for (let x = 16; x < 33; x += 3) D(c, [x, y + 7, x + 1, y + 9], '#ffffff'); },
  });
  add('a_coat', {
    label: "Manteau d'hiver", top: '#5a3b26', topShade: '#462d1c', sleeve: '#5a3b26', sleeveShade: '#462d1c', longCoat: true,
    pants: '#1e1e22', pantsShade: '#141417', shoes: '#2b1d14', shoesShade: '#1d130c', boots: true,
    detail(c, g) { const y = g.ty; R(c, 24, y, 1, 15, '#3a2518'); D(c, [22, y + 3, 22, y + 7, 22, y + 11], '#d9b98a'); R(c, 18, y - 1, 13, 3, '#e9e1d2'); },
    hat(c, g) { const y = g.hy; R(c, 16, y + 6, 17, 7, '#7a2232'); R(c, 18, y + 5, 13, 1, '#7a2232'); R(c, 16, y + 11, 17, 2, '#611a27'); for (let x = 17; x < 33; x += 2) R(c, x, y + 7, 1, 3, '#8c2a3c'); },
  });
  add('a_raincoat', {
    label: 'Imperméable', top: '#f6c92e', topShade: '#d9ab18', sleeve: '#f6c92e', sleeveShade: '#d9ab18', longCoat: true,
    pants: '#2f8a46', pantsShade: '#246b36', shoes: '#2f8a46', shoesShade: '#246b36', boots: true,
    hood: '#f6c92e', hoodShade: '#d9ab18',
    detail(c, g) { const y = g.ty; R(c, 24, y, 1, 15, '#d9ab18'); D(c, [22, y + 3, 22, y + 7, 22, y + 11], '#ffffff'); },
  });
  add('a_linen', {
    label: 'Vacances, lin blanc & chapeau', top: '#fbfaf6', topShade: '#e6e2d8', sleeve: '#fbfaf6', sleeveShade: '#e6e2d8', short: true,
    pants: '#fbfaf6', pantsShade: '#e6e2d8', shoes: '#c98a4e', shoesShade: '#a86f3a', flipflops: true,
    detail(c, g) { const y = g.ty; R(c, 21, y, 7, 3, cur().skin); R(c, 15, y + 10, 18, 1, '#c98a4e'); },
    hat(c, g) { const y = g.hy; R(c, 10, y + 11, 29, 2, '#e6c98a'); R(c, 16, y + 4, 17, 7, '#e6c98a'); R(c, 16, y + 9, 17, 2, '#17171b'); for (let x = 17; x < 33; x += 3) D(c, [x, y + 5], '#c9aa66'); },
  });

  const LIST = ['a_tee', 'a_hoodie', 'a_floral', 'a_satin', 'a_offshoulder', 'a_trench', 'a_cardigan', 'a_tweed', 'a_gala', 'a_coat', 'a_raincoat', 'a_linen', 'a_pajama'];
  // what she wears today: weather and time first, then a girly fit
  function pickOutfit(ctx) {
    ctx = ctx || {};
    const h = new Date().getHours();
    if (h >= 23 || h < 6) return 'a_pajama';
    if (ctx.scene === 'snow' || ctx.cold) return 'a_coat';
    if (ctx.raining || ctx.scene === 'rain') return 'a_raincoat';
    if (ctx.scene === 'beach') return 'a_linen';
    const pool = ['a_tee', 'a_hoodie', 'a_floral', 'a_satin', 'a_offshoulder', 'a_trench', 'a_cardigan', 'a_tweed', 'a_gala'];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function pickGlasses() { const r = Math.random(); return r < 0.45 ? { glassesOn: true, glassesStyle: 'square' } : r < 0.65 ? { glassesOn: true, glassesStyle: 'pink' } : r < 0.8 ? { glassesOn: true, glassesStyle: 'shades' } : { glassesOn: false }; }

  // ---------- rides ----------
  // a person cut-out (head + shoulders) for sitting in a car or a helicopter
  const tmp = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  function bust(look, outfit, pose, rows) {
    tmp.width = 48; tmp.height = 54;
    const t = tmp.getContext('2d'); t.clearRect(0, 0, 48, 54);
    root.Art.drawPerson(t, look, outfit, pose);
    return { img: tmp, rows };
  }
  const SIZES = { scooter: { w: 48, h: 62 }, car: { w: 88, h: 40 }, heli: { w: 96, h: 50 }, jet: { w: 168, h: 56 } };
  function circle(c, cx, cy, r, col) { for (let dy = -r; dy <= r; dy++) { const h = Math.floor(Math.sqrt(r * r - dy * dy)); R(c, cx - h, cy + dy, h * 2 + 1, 1, col); } }
  function wheel(c, cx, cy, r, f) { circle(c, cx, cy, r, '#16161a'); circle(c, cx, cy, r - 2, '#9aa0aa'); circle(c, cx, cy, r - 4, '#c8ccd4'); D(c, f ? [cx - 1, cy - 1, cx + 1, cy + 1] : [cx + 1, cy - 1, cx - 1, cy + 1], '#5d6370'); }

  // scooter: she stands on the deck (draw her first at offset, then the scooter)
  function drawScooter(c, look, outfit, pose) {
    if (look) c.drawImage(bust(look, outfit, pose).img, 0, 0);
    R(c, 6, 54, 34, 3, '#2a2b31'); R(c, 6, 54, 34, 1, '#55575f');
    R(c, 36, 26, 2, 29, '#9aa0aa'); R(c, 32, 25, 9, 2, '#2a2b31'); R(c, 40, 24, 3, 3, '#ff5d8a');
    wheel(c, 9, 58, 3, pose.frame); wheel(c, 38, 58, 3, pose.frame);
  }
  // convertible, burgundy, she drives with the top down (faces right)
  function drawCar(c, look, outfit, pose) {
    if (look) c.drawImage(bust(look, outfit, Object.assign({}, pose, { name: 'stand' })).img, 0, 0, 48, 40, 30, -12, 48, 40);         // only head + shoulders show
    R(c, 6, 20, 76, 10, '#7a1f2b'); R(c, 4, 22, 80, 8, '#7a1f2b'); R(c, 4, 28, 80, 2, '#5e1620');
    R(c, 10, 18, 26, 3, '#7a1f2b'); R(c, 60, 18, 18, 3, '#7a1f2b');
    R(c, 6, 23, 76, 1, '#f2e6e6'); R(c, 50, 15, 1, 6, '#c8ccd4'); R(c, 51, 14, 6, 1, '#9cc3e6');   // chrome line, windscreen
    R(c, 82, 23, 3, 3, '#ffe28a'); R(c, 3, 23, 2, 3, '#e23c3c');
    R(c, 42, 18, 12, 3, '#3a1018'); D(c, [56, 18], '#c8ccd4');                                  // seat + mirror
    wheel(c, 20, 31, 7, pose.frame); wheel(c, 68, 31, 7, pose.frame);
  }
  // helicopter: black, gold stripe, she waves from the cockpit (faces right)
  function drawHeli(c, look, outfit, pose) {
    const f = pose.frame || 0;
    const b = look ? bust(look, outfit, Object.assign({}, pose, { name: 'stand' })) : null;
    R(c, 2, 16, 34, 4, '#141417'); R(c, 0, 12, 6, 10, '#141417'); D(c, [2, 14], '#55575f');      // tail
    R(c, 32, 12, 46, 24, '#141417'); R(c, 36, 10, 38, 2, '#141417'); R(c, 76, 16, 6, 18, '#141417');
    R(c, 32, 30, 50, 2, GOLD);
    R(c, 40, 15, 10, 9, '#9cc3e6'); R(c, 52, 15, 6, 9, '#9cc3e6');
    if (b) { c.save(); c.beginPath(); c.rect(60, 14, 18, 14); c.clip(); c.drawImage(b.img, 0, 8, 48, 28, 50, 12, 36, 21); c.restore(); } else R(c, 60, 15, 14, 9, '#9cc3e6');
    R(c, 74, 15, 6, 10, 'rgba(156,195,230,0.55)');
    R(c, 54, 4, 4, 6, '#2a2b31');
    if (f) { R(c, 16, 2, 80, 2, '#2a2b31'); } else { R(c, 30, 2, 52, 2, '#2a2b31'); R(c, 6, 1, 18, 1, 'rgba(40,40,46,0.5)'); }
    R(c, 42, 36, 2, 8, '#8a8f99'); R(c, 68, 36, 2, 8, '#8a8f99'); R(c, 34, 44, 46, 2, '#8a8f99'); D(c, [80, 43], '#8a8f99');
  }
  // private jet (faces left: it lands coming from the right)
  function drawJet(c) {
    R(c, 18, 22, 132, 14, '#f4f4f6'); R(c, 10, 25, 10, 9, '#f4f4f6'); R(c, 4, 28, 8, 5, '#f4f4f6'); D(c, [3, 30], '#f4f4f6');
    R(c, 18, 34, 132, 2, '#d8dbe2'); R(c, 8, 30, 140, 1, GOLD);
    R(c, 8, 26, 6, 3, '#1d2433');                                         // cockpit window
    for (let x = 30; x < 120; x += 9) R(c, x, 25, 4, 3, '#1d2433');
    R(c, 128, 4, 18, 18, '#1d2a4a'); R(c, 122, 14, 8, 8, '#1d2a4a'); R(c, 140, 2, 10, 4, '#1d2a4a'); R(c, 134, 10, 8, 1, GOLD);
    R(c, 112, 18, 20, 6, '#c8ccd4'); R(c, 112, 18, 20, 1, '#e8eaee');      // engine
    R(c, 54, 34, 44, 4, '#c8ccd4');                                       // wing
    R(c, 26, 36, 2, 12, '#55575f'); R(c, 100, 36, 2, 12, '#55575f');
    circle(c, 27, 50, 4, '#16161a'); circle(c, 101, 50, 4, '#16161a'); D(c, [27, 50, 101, 50], '#8a8f99');
    R(c, 36, 23, 8, 12, '#1d2433');                                       // open door
  }
  function drawStairs(c) { for (let i = 0; i < 6; i++) R(c, 28 + i * 2, 36 + i * 3, 10, 2, '#c8ccd4'); R(c, 26, 35, 1, 20, '#9aa0aa'); }

  root.AmalArt = { AMAL, LIST, pickOutfit, pickGlasses, SIZES, drawScooter, drawCar, drawHeli, drawJet, drawStairs };
})(window);
