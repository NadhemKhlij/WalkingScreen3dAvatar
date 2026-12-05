// art.js — every character is drawn in code with rectangles.
// People are 32x44 bodies on a 48x54 canvas (room above for umbrella / jumps), shown at 2x.
(function (root) {
  'use strict';

  const W = 48, H = 54;

  // ---------- Nadhem's look (from the selfies) ----------
  const LOOK = {
    skin: '#dca684', skinShade: '#bf8865', skinLight: '#ebbd9d', skinDark: '#9c6a4c',
    hair: '#1f1714', hairHi: '#3b2c25', hairDeep: '#140e0c',
    beard: '#4f3a2d', beardHi: '#6a5040', beardGrey: '#9a9088', stache: '#2c1f18', teeth: '#f7f3ec', earring: '#26262b',
    brow: '#1c130f',
    eyeWhite: '#efe6dc', iris: '#7c8a55',
    glasses: '#141826', glassesHi: '#36405e', lens: '#d7b292',
    lip: '#b4635a', mouth: '#4a1f1c',
    chain: '#d9dce2', chainShade: '#9aa0aa',
    glassesOn: false, // glasses only sometimes: the brain flips pose.glasses now and then
  };

  let CUR = LOOK; // the look being drawn right now (Nadhem or a buddy)

  function R(c, x, y, w, h, col) { if (!col || w <= 0 || h <= 0) return; c.fillStyle = col; c.fillRect(x, y, w, h); }
  function D(c, pts, col) { c.fillStyle = col; for (let i = 0; i < pts.length; i += 2) c.fillRect(pts[i], pts[i + 1], 1, 1); }

  // ---------- Outfits ----------
  // Each outfit: colors + optional detail painters. Geometry is shared.
  const OUTFITS = {
    fleece: {
      label: 'Green fleece', top: '#2a3a25', topShade: '#1c2819', sleeve: '#2a3a25', sleeveShade: '#1c2819',
      pants: '#2c3445', pantsShade: '#20263a', shoes: '#e9e5dc', shoesShade: '#b9b3a7',
      detail(c, g) {
        const y = g.ty;
        // dark tee in a V, standing fleece collar, zip, silver chain
        R(c, 21, y, 7, 2, '#2b1f22'); R(c, 22, y + 2, 5, 2, '#2b1f22'); R(c, 23, y + 4, 3, 1, '#2b1f22');
        R(c, 18, y - 1, 3, 3, '#36492f'); R(c, 28, y - 1, 3, 3, '#36492f');
        R(c, 24, y + 5, 1, 7, '#1a2417');
        D(c, [21, y, 22, y + 1, 23, y + 2, 24, y + 3, 25, y + 2, 26, y + 1, 27, y], CUR.chain);
        D(c, [24, y + 4], CUR.chainShade);
        // fleece texture
        D(c, [16, y + 3, 19, y + 6, 30, y + 4, 17, y + 9, 29, y + 8, 21, y + 10, 27, y + 6], '#344830');
      },
    },
    tracksuit: {
      label: 'Tracksuit', top: '#16171b', topShade: '#0e0f12', sleeve: '#16171b', sleeveShade: '#0e0f12',
      pants: '#16171b', pantsShade: '#0e0f12', shoes: '#f2f0ea', shoesShade: '#c2beb4',
      detail(c, g) {
        const y = g.ty;
        R(c, 20, y - 1, 9, 2, '#16171b'); R(c, 20, y - 1, 9, 1, '#2a2c33'); // high collar
        R(c, 24, y, 1, 12, '#d9d9d9'); // zip
        D(c, [24, y + 1], '#ffffff');
        R(c, 15, y + 10, 18, 1, '#2a2c33'); // waistband
      },
      armDetail(c, a) { // three stripes down the outer side of each sleeve
        const out = a.side < 0 ? a.x : a.x + a.w - 1;
        const step = a.side < 0 ? 1 : -1;
        for (let k = 0; k < 3; k += 2) R(c, out + k * step, a.y, 1, a.h, '#f4f4f4');
      },
      legDetail(c, l) {
        const out = l.side < 0 ? l.x : l.x + l.w - 1;
        const step = l.side < 0 ? 1 : -1;
        for (let k = 0; k < 3; k += 2) R(c, out + k * step, l.y, 1, l.h, '#f4f4f4');
      },
    },
    suit: {
      label: 'Work suit', top: '#17181d', topShade: '#0f1014', sleeve: '#17181d', sleeveShade: '#0f1014',
      pants: '#17181d', pantsShade: '#0f1014', shoes: '#0b0b0d', shoesShade: '#2b2b30',
      detail(c, g) {
        const y = g.ty;
        // pinstripes
        for (let x = 16; x < 33; x += 3) R(c, x, y, 1, 12, '#5b5f6b');
        // white shirt V + tie
        R(c, 21, y, 7, 1, '#f4f2ee'); R(c, 22, y + 1, 5, 2, '#f4f2ee'); R(c, 23, y + 3, 3, 2, '#f4f2ee'); R(c, 24, y + 5, 1, 1, '#f4f2ee');
        R(c, 24, y, 1, 8, '#7d1f2b'); D(c, [23, y + 1, 25, y + 1], '#7d1f2b'); D(c, [24, y + 8], '#5c1620');
        // lapels
        D(c, [20, y, 20, y + 1, 21, y + 2, 21, y + 3, 22, y + 4, 22, y + 5, 23, y + 6], '#2a2c34');
        D(c, [28, y, 28, y + 1, 27, y + 2, 27, y + 3, 26, y + 4, 26, y + 5, 25, y + 6], '#2a2c34');
        // buttons
        D(c, [24, y + 9, 24, y + 11], '#c9a64a');
      },
      armDetail(c, a) { for (let x = a.x + 1; x < a.x + a.w; x += 3) R(c, x, a.y, 1, a.h, '#5b5f6b'); },
      legDetail(c, l) { for (let x = l.x + 1; x < l.x + l.w; x += 3) R(c, x, l.y, 1, l.h, '#5b5f6b'); },
    },
    knitpolo: {
      label: 'Knit polo', top: '#8a7c68', topShade: '#6f6352', sleeve: '#8a7c68', sleeveShade: '#6f6352', short: true,
      pants: '#4b3e34', pantsShade: '#3a2f27', shoes: '#141416', shoesShade: '#2c2c30',
      detail(c, g) {
        const y = g.ty;
        // open polo collar
        R(c, 19, y - 1, 4, 2, '#9b8d78'); R(c, 26, y - 1, 4, 2, '#9b8d78');
        R(c, 22, y, 5, 2, CUR.skin); R(c, 23, y + 2, 3, 1, CUR.skin); D(c, [24, y + 3], CUR.skinShade);
        // cable-knit texture
        for (let yy = y + 3; yy < y + 11; yy += 2) for (let x = 16 + ((yy / 2) % 2); x < 32; x += 3) D(c, [x, yy], '#7a6d5a');
        R(c, 15, y + 11, 18, 1, '#6f6352'); // ribbed hem
      },
      legDetail(c, l) { R(c, l.x + 2, l.y, 1, l.h, '#3a2f27'); }, // pleats
    },
    retro: {
      label: 'Retro track jacket', top: '#e6e0d2', topShade: '#c9c2b2', sleeve: '#e6e0d2', sleeveShade: '#c9c2b2',
      pants: '#a9bfd6', pantsShade: '#8ea6c0', shoes: '#f2f0ea', shoesShade: '#c2beb4',
      detail(c, g) {
        const y = g.ty;
        R(c, 15, y, 18, 2, '#27304f');                                  // navy yoke
        R(c, 19, y - 1, 3, 3, '#27304f'); R(c, 27, y - 1, 3, 3, '#27304f'); // collar
        R(c, 21, y, 7, 12, '#efe9dc'); D(c, [24, y + 3, 24, y + 6, 24, y + 9], '#c9c2b2'); // cream shirt, buttons
        R(c, 20, y + 1, 1, 11, '#27304f'); R(c, 28, y + 1, 1, 11, '#27304f'); // zip edges
        R(c, 29, y + 3, 3, 1, '#e8743b');                               // orange lettering
        // big navy "88"
        for (const nx of [29, 31]) { R(c, nx, y + 5, 2, 1, '#27304f'); R(c, nx, y + 7, 2, 1, '#27304f'); R(c, nx, y + 9, 2, 1, '#27304f'); D(c, [nx, y + 6, nx, y + 8], '#27304f'); }
      },
      armDetail(c, a) {
        R(c, a.x, a.y, a.w, 2, '#27304f');
        R(c, a.side < 0 ? a.x : a.x + a.w - 1, a.y + 2, 1, a.h - 2, '#e8743b');
      },
    },
    cousin: {
      label: 'Cousin', top: '#3d5a80', topShade: '#2f4766', sleeve: '#3d5a80', sleeveShade: '#2f4766',
      pants: '#2b2d33', pantsShade: '#1e2025', shoes: '#f2f0ea', shoesShade: '#c2beb4',
      detail(c, g) { const y = g.ty; R(c, 18, y - 1, 13, 2, '#344f72'); D(c, [22, y + 1, 22, y + 2, 26, y + 1, 26, y + 2], '#eee'); R(c, 19, y + 7, 11, 4, '#36517a'); },
      hat(c, g) { const y = g.hy; R(c, 16, y + 8, 17, 6, '#d12f2f'); R(c, 17, y + 7, 15, 1, '#d12f2f'); R(c, 14, y + 13, 12, 2, '#a82222'); D(c, [24, y + 7], '#a82222'); },
    },
    friend: {
      label: 'Friend', top: '#e0a63a', topShade: '#bd8a2a', sleeve: '#e0a63a', sleeveShade: '#bd8a2a',
      pants: '#5677a6', pantsShade: '#45618a', shoes: '#f2f0ea', shoesShade: '#c2beb4',
      detail(c, g) { const y = g.ty; R(c, 21, y, 7, 2, CUR.skin); D(c, [22, y + 2, 26, y + 2], CUR.skin); D(c, [24, y + 3], '#f3e9d6'); },
    },
    delivery: {
      label: 'Delivery', top: '#f07a1a', topShade: '#c86210', sleeve: '#f07a1a', sleeveShade: '#c86210',
      pants: '#2b2d33', pantsShade: '#1e2025', shoes: '#222', shoesShade: '#444',
      detail(c, g) { const y = g.ty; R(c, 15, y + 6, 18, 1, '#f4f4f4'); R(c, 24, y, 1, 12, '#c86210'); R(c, 18, y - 1, 13, 2, '#c86210'); },
      hat(c, g) { const y = g.hy; R(c, 15, y + 7, 19, 8, '#f4f4f4'); R(c, 16, y + 6, 17, 1, '#f4f4f4'); R(c, 15, y + 12, 19, 2, '#f07a1a'); R(c, 15, y + 15, 3, 6, '#f4f4f4'); R(c, 31, y + 15, 3, 6, '#f4f4f4'); D(c, [20, y + 9, 21, y + 8], '#ffffff'); },
    },
    hoodie: {
      label: 'Hoodie', top: '#80838c', topShade: '#666a73', sleeve: '#80838c', sleeveShade: '#666a73',
      pants: '#2c3445', pantsShade: '#20263a', shoes: '#e9e5dc', shoesShade: '#b9b3a7',
      detail(c, g) {
        const y = g.ty;
        R(c, 18, y - 1, 13, 2, '#6c6f78'); // hood around the neck
        D(c, [22, y + 1, 22, y + 2, 22, y + 3, 26, y + 1, 26, y + 2, 26, y + 3], '#efefef'); // drawstrings
        R(c, 19, y + 7, 11, 4, '#727680'); R(c, 19, y + 7, 11, 1, '#5d616a'); // pocket
        R(c, 23, y + 4, 3, 2, '#2b2f3a'); // small logo
      },
    },
    gym: {
      label: 'Gym', top: '#d23c3c', topShade: '#a82c2c', sleeve: null, // bare arms
      pants: '#1b1b20', pantsShade: '#111114', shorts: true, socks: '#f2f2f2', shoes: '#3a7bd5', shoesShade: '#2a5aa0',
      detail(c, g) {
        const y = g.ty;
        R(c, 15, y, 3, 2, CUR.skin); R(c, 31, y, 3, 2, CUR.skin); // tank-top straps
        R(c, 21, y, 7, 2, CUR.skin);
        D(c, [21, y + 2, 27, y + 2], CUR.skinShade);
      },
      hat(c, g) { R(c, 15, g.hy + 13, 19, 2, '#f2f2f2'); R(c, 15, g.hy + 14, 19, 1, '#d23c3c'); },
    },
    pajamas: {
      label: 'Pajamas', top: '#a9d2f0', topShade: '#8bb7d8', sleeve: '#a9d2f0', sleeveShade: '#8bb7d8',
      pants: '#a9d2f0', pantsShade: '#8bb7d8', shoes: '#6b4a3a', shoesShade: '#4d3428', // slippers
      detail(c, g) {
        const y = g.ty;
        R(c, 21, y, 7, 2, '#ffffff'); R(c, 22, y + 2, 5, 1, '#ffffff');
        R(c, 24, y + 3, 1, 9, '#8bb7d8');
        D(c, [17, y + 2, 30, y + 3, 19, y + 6, 28, y + 7, 17, y + 9, 22, y + 9, 31, y + 10, 26, y + 5], '#ffffff');
      },
      armDetail(c, a) { D(c, [a.x + 1, a.y + 2, a.x + 1, a.y + 6], '#ffffff'); },
      legDetail(c, l) { D(c, [l.x + 2, l.y + 1, l.x + 4, l.y + 4], '#ffffff'); },
      hat(c, g) {
        const y = g.hy;
        R(c, 15, y + 9, 19, 4, '#a9d2f0'); R(c, 15, y + 12, 19, 2, '#ffffff');
        R(c, 17, y + 6, 15, 3, '#a9d2f0'); R(c, 22, y + 4, 13, 2, '#a9d2f0');
        R(c, 30, y + 3, 6, 2, '#a9d2f0'); R(c, 35, y + 5, 2, 5, '#a9d2f0');
        R(c, 34, y + 10, 4, 4, '#ffffff'); D(c, [35, y + 11], '#e4e4e4');
        D(c, [19, y + 10, 25, y + 7, 29, y + 11, 31, y + 4], '#ffffff');
      },
    },
    jebba: {
      label: 'Jebba', top: '#efe6d2', topShade: '#d6cbb2', sleeve: '#efe6d2', sleeveShade: '#d6cbb2',
      robe: '#efe6d2', robeShade: '#d6cbb2', shoes: '#e2b94a', shoesShade: '#b8922f', // belgha slippers
      detail(c, g) {
        const y = g.ty;
        R(c, 21, y, 7, 1, '#c9a24a'); R(c, 22, y + 1, 5, 1, '#c9a24a');
        R(c, 24, y + 2, 1, 16, '#c9a24a'); // embroidered front line
        D(c, [23, y + 4, 25, y + 4, 23, y + 8, 25, y + 8, 23, y + 12, 25, y + 12, 23, y + 16, 25, y + 16], '#c9a24a');
      },
      hat(c, g) { // red chechia with a black tassel
        const y = g.hy;
        R(c, 16, y + 7, 17, 7, '#b3202a'); R(c, 17, y + 6, 15, 1, '#b3202a');
        R(c, 16, y + 12, 17, 2, '#8e1720');
        R(c, 24, y + 4, 1, 2, '#111'); R(c, 25, y + 5, 3, 1, '#111'); R(c, 27, y + 6, 2, 4, '#111');
      },
    },
    jersey: {
      label: 'Football jersey', top: '#d1202f', topShade: '#a8172a', sleeve: '#d1202f', sleeveShade: '#a8172a', short: true,
      pants: '#f4f4f4', pantsShade: '#d4d4d4', shorts: true, socks: '#d1202f', shoes: '#111', shoesShade: '#333',
      detail(c, g) {
        const y = g.ty;
        R(c, 21, y, 7, 1, '#ffffff'); D(c, [22, y + 1, 26, y + 1], '#ffffff');
        // number 10
        R(c, 20, y + 4, 1, 5, '#fff'); D(c, [19, y + 5], '#fff');
        R(c, 23, y + 4, 4, 1, '#fff'); R(c, 23, y + 8, 4, 1, '#fff'); R(c, 23, y + 4, 1, 5, '#fff'); R(c, 26, y + 4, 1, 5, '#fff');
      },
    },
    winter: {
      label: 'Navy peacoat', top: '#1f2a44', topShade: '#172034', sleeve: '#1f2a44', sleeveShade: '#172034',
      pants: '#2c3445', pantsShade: '#20263a', shoes: '#141416', shoesShade: '#2c2c30', longCoat: true,
      detail(c, g) {
        const y = g.ty;
        R(c, 18, y - 1, 13, 3, '#8a8f99'); R(c, 18, y + 1, 13, 1, '#6d727c'); R(c, 27, y + 2, 3, 6, '#8a8f99');           // grey scarf
        D(c, [19, y + 3, 20, y + 4, 21, y + 5, 30, y + 3, 29, y + 4], '#2c3a5c');                                       // wide collar
        for (const yy of [y + 6, y + 9, y + 12]) D(c, [21, yy, 27, yy], '#c9b27a');                                    // double-breasted buttons
      },
      hat(c, g) { const y = g.hy; R(c, 16, y + 8, 17, 6, '#1f2025'); R(c, 16, y + 12, 17, 2, '#2c2e35'); R(c, 18, y + 7, 13, 1, '#1f2025'); for (let x = 17; x < 33; x += 2) R(c, x, y + 9, 1, 3, '#2a2b31'); },
    },
    raincoat: {
      label: 'Raincoat', top: '#f2c230', topShade: '#d1a31c', sleeve: '#f2c230', sleeveShade: '#d1a31c',
      pants: '#2c3445', pantsShade: '#20263a', shoes: '#3c8a3c', shoesShade: '#2b6a2b', boots: true, longCoat: true,
      detail(c, g) {
        const y = g.ty;
        D(c, [23, y + 3, 23, y + 7, 23, y + 11], '#7a5a1c'); R(c, 24, y + 3, 2, 1, '#7a5a1c'); R(c, 24, y + 7, 2, 1, '#7a5a1c'); R(c, 24, y + 11, 2, 1, '#7a5a1c'); // toggles
        R(c, 16, y + 9, 5, 3, '#d1a31c'); R(c, 28, y + 9, 5, 3, '#d1a31c'); // pockets
      },
      hood: '#f2c230', hoodShade: '#d1a31c',
    },
    beach: {
      label: 'Beach fit', top: '#2bb3a8', topShade: '#1f8f86', sleeve: '#2bb3a8', sleeveShade: '#1f8f86', short: true,
      pants: '#f08a24', pantsShade: '#c96d14', shorts: true, socks: null, shoes: '#3a6fd8', shoesShade: '#2a52a0', flipflops: true,
      detail(c, g) {
        const y = g.ty;
        R(c, 21, y, 7, 12, CUR.skin); R(c, 21, y, 7, 12, CUR.skin); // open shirt
        D(c, [22, y + 5, 26, y + 6, 23, y + 9], CUR.skinShade);
        D(c, [17, y + 2, 18, y + 2, 17, y + 3, 30, y + 6, 31, y + 6, 30, y + 7, 18, y + 8, 19, y + 8, 31, y + 1], '#ffd34d');
        D(c, [18, y + 3, 31, y + 7, 19, y + 9], '#ff6b8b');
        D(c, [21, y + 1, 21, y + 2, 27, y + 1, 27, y + 2], '#1f8f86');
      },
      shades: true,
    },
  };

  // Auto outfit picker (day/time). Weather overrides come from the brain.
  function autoOutfit(date, ctx) {
    ctx = ctx || {};
    const h = date.getHours(), d = date.getDay();
    // his own rules win: pyjamas at night, suit at work. Weather picks the coat the rest of the time.
    if (h >= 23 || h < 6) return 'pajamas';
    const workday = d >= 1 && d <= 5;
    if (workday && h >= 9 && h < 18 && !(d === 5 && h >= 12 && h < 14)) return 'suit';
    if (ctx.scene === 'beach') return 'beach';
    if (ctx.scene === 'snow') return 'winter';
    if (ctx.raining || ctx.scene === 'rain') return 'raincoat';
    if (ctx.cold) return 'winter';
    if (ctx.match) return 'jersey';
    if (d === 5 && h >= 12 && h < 14) return 'jebba'; // Friday lunch
    // off-work: rotate through his everyday fits, one per day
    const casual = ['tracksuit', 'retro', 'knitpolo', 'tracksuit', 'fleece'];
    const dayN = Math.floor(date.getTime() / 86400000);
    return casual[dayN % casual.length];
  }

  // ---------- pose geometry ----------
  function geometry(pose) {
    const name = pose.name || 'stand', f = pose.frame || 0;
    const g = { dy: 0, legs: 'stand', armL: 'down', armR: 'down' };
    switch (name) {
      case 'walk': g.legs = f ? 'stepR' : 'stepL'; g.dy = f ? 0 : -1; g.armL = f ? 'fwd' : 'back'; g.armR = f ? 'back' : 'fwd'; break;
      case 'armsUp': g.armL = g.armR = 'up'; break;
      case 'wave': g.armR = f ? 'wave2' : 'wave1'; break;
      case 'coffee': g.armR = 'mug'; break;
      case 'phone': g.armL = 'phoneL'; g.armR = 'phoneR'; break;
      case 'laptop': g.armL = 'typeL'; g.armR = 'typeR'; break;
      case 'umbrella': g.armR = 'pole'; break;
      case 'jump': g.dy = -4; g.armL = g.armR = 'up'; break;
      case 'sign': g.armL = g.armR = 'up'; break;
      case 'fist': g.armR = 'fist'; break;
      case 'dance': g.legs = f ? 'stepR' : 'stepL'; g.armL = f ? 'up' : 'down'; g.armR = f ? 'down' : 'up'; g.dy = f ? -1 : 0; break;
    }
    if (pose.umbrella) g.armR = 'pole';  // can walk while holding the umbrella
    g.ty = 33 + g.dy; // torso top
    g.hy = g.dy;      // head offset
    return g;
  }

  function drawLegs(c, o, g) {
    const lifts = { stand: [0, 0], stepL: [1, 0], stepR: [0, 1] }[g.legs];
    const legs = [{ side: -1, x: 17, lift: lifts[0] }, { side: 1, x: 25, lift: lifts[1] }];
    for (const L of legs) {
      const top = 45, bottom = 52 - L.lift;
      const leg = { side: L.side, x: L.x, y: top, w: 6, h: bottom - top };
      if (o.robe) {
        // only feet show under the robe
      } else if (o.skirt) {
        R(c, leg.x + 1, top, 4, leg.h, o.tights || CUR.skin); R(c, leg.x + 1, top, 1, leg.h, o.tights ? o.tightsShade || o.tights : CUR.skinShade);
        if (o.boots) R(c, leg.x, bottom - 3, 6, 3, o.shoes);
      } else if (o.shorts) {
        R(c, leg.x, top, 6, 4, o.pants); R(c, L.side < 0 ? leg.x : leg.x + 5, top, 1, 4, o.pantsShade);
        R(c, leg.x + 1, top + 4, 4, leg.h - 4, CUR.skin); R(c, leg.x + 1, top + 4, 1, leg.h - 4, CUR.skinShade);
        if (o.socks) R(c, leg.x + 1, bottom - 2, 4, 2, o.socks);
      } else {
        R(c, leg.x, top, 6, leg.h, o.pants);
        R(c, L.side < 0 ? leg.x : leg.x + 5, top, 1, leg.h, o.pantsShade);
        if (o.legDetail) o.legDetail(c, leg);
        if (o.boots) R(c, leg.x, bottom - 3, 6, 3, o.shoes);
      }
      // shoes
      const sx = L.side < 0 ? L.x - 1 : L.x;
      if (o.flipflops) {
        R(c, sx, bottom + 1, 7, 1, o.shoes); R(c, L.x + 1, bottom, 4, 1, CUR.skin); D(c, [L.x + 3, bottom], o.shoes);
      } else {
        R(c, sx, bottom, 7, 2, o.shoes); R(c, sx, bottom + 1, 7, 1, o.shoesShade);
      }
    }
    if (o.skirt) { // flared skirt from the waist
      const k = o.skirt, y = g.ty + 11, len = k.len || 6;
      for (let i = 0; i < len; i++) { const fl = Math.min(k.flare == null ? 2 : k.flare, Math.floor(i / 2)); R(c, 15 - fl, y + i, 18 + fl * 2, 1, k.col); D(c, [15 - fl, y + i, 32 + fl, y + i], k.shade); }
      if (k.detail) k.detail(c, y, len);
    }
    if (o.robe) {
      const y = g.ty + 12;
      R(c, 15, y, 18, 51 - y, o.robe); R(c, 14, 48, 20, 3, o.robe); R(c, 14, 50, 20, 1, o.robeShade);
      R(c, 24, y, 1, 51 - y, o.robeShade);
      const ff = g.legs === 'stepL' ? -1 : g.legs === 'stepR' ? 1 : 0;
      if (ff) R(c, ff < 0 ? 14 : 32, 49, 2, 2, o.robeShade);
    }
  }

  function drawArm(c, o, g, side, mode, pose) {
    const x = side < 0 ? 12 : 33;
    const sleeve = o.sleeve, sh = o.sleeveShade || sleeve;
    const ty = g.ty;
    const seg = (ax, ay, w, h, bare) => {
      const col = bare || !sleeve ? CUR.skin : sleeve;
      R(c, ax, ay, w, h, col);
      R(c, side < 0 ? ax : ax + w - 1, ay, 1, h, bare || !sleeve ? CUR.skinShade : sh);
      if (!bare && sleeve && o.armDetail) o.armDetail(c, { side, x: ax, y: ay, w, h });
    };
    const hand = (hx, hy) => { R(c, hx, hy, 3, 3, CUR.skin); D(c, [hx + (side < 0 ? 0 : 2), hy + 2], CUR.skinShade); };
    const shortS = o.short; // short sleeves: upper part sleeve, rest skin
    const armDown = (yoff) => {
      if (shortS) { seg(x, ty + 1, 3, 4); seg(x, ty + 5, 3, 6 + yoff, true); }
      else seg(x, ty + 1, 3, 10 + yoff);
      hand(x, ty + 11 + yoff);
    };
    switch (mode) {
      case 'down': armDown(0); break;
      case 'fwd': armDown(-1); break;
      case 'back': armDown(0); break;
      case 'up': {
        if (shortS) { seg(x, ty - 4, 3, 5); seg(x, ty - 10, 3, 6, true); } else seg(x, ty - 10, 3, 11);
        hand(x, ty - 13);
        break;
      }
      case 'wave1': case 'wave2': {
        const off = mode === 'wave1' ? 0 : 2;
        seg(x, ty - 2, 3, 3);
        if (shortS) seg(x + off / 2, ty - 8, 3, 6, true); else seg(x + off / 2, ty - 8, 3, 6);
        hand(x + off, ty - 11);
        break;
      }
      case 'mug': case 'phoneR': case 'typeR': case 'phoneL': case 'typeL': {
        // upper arm down, forearm across the chest
        const low = mode.startsWith('type') ? 3 : 0;
        seg(x, ty + 1, 3, 5 + low);
        const fx = side < 0 ? 15 : 26, fy = ty + 5 + low;
        if (shortS) R(c, side < 0 ? 15 : 28, fy, 5, 3, CUR.skin); else R(c, side < 0 ? 15 : 28, fy, 5, 3, sleeve);
        hand(side < 0 ? 19 : 26, fy);
        void fx;
        break;
      }
      case 'fist': { // raised fist, arm straight up
        const fx = x + side;
        seg(x, ty + 1, 3, 2);
        if (shortS) { seg(fx, ty - 5, 3, 6); seg(fx, ty - 19, 3, 14, true); } else seg(fx, ty - 19, 3, 20);
        R(c, fx - 1, ty - 24, 5, 5, CUR.skin); R(c, fx - 1, ty - 20, 5, 1, CUR.skinShade); D(c, [fx, ty - 23, fx + 2, ty - 23, fx, ty - 22, fx + 2, ty - 22], CUR.skinShade);
        break;
      }
      case 'pole': {
        seg(x, ty + 1, 3, 4);
        if (shortS) seg(x - 1, ty - 3, 3, 4, true); else seg(x - 1, ty - 3, 3, 4);
        hand(x - 2, ty - 6);
        break;
      }
    }
  }

  function drawTorso(c, o, g) {
    const y = g.ty;
    if (o.robe || o.longCoat) {
      const col = o.robe || o.top, shc = o.robeShade || o.topShade;
      R(c, 15, y, 18, 15, col); R(c, 15, y, 1, 15, shc); R(c, 32, y, 1, 15, shc);
      if (o.longCoat) { R(c, 15, y + 12, 18, 4, o.top); R(c, 15, y + 15, 18, 1, o.topShade); }
    } else {
      R(c, 15, y, 18, 12, o.top); R(c, 15, y, 1, 12, o.topShade); R(c, 32, y, 1, 12, o.topShade);
    }
    // round shoulders
    D(c, [15, y, 32, y], 'rgba(0,0,0,0)');
    c.clearRect(15, y, 1, 1); c.clearRect(32, y, 1, 1);
    if (o.detail) o.detail(c, g);
  }

  function drawHead(c, o, g, pose) {
    const y = g.hy; // vertical offset
    const L = CUR;
    // neck
    R(c, 21, y + 30, 7, 4, L.skinShade);
    // ears
    R(c, 15, y + 21, 2, 4, L.skin); D(c, [15, y + 22, 15, y + 23], L.skinShade);
    R(c, 32, y + 21, 2, 4, L.skin); D(c, [33, y + 22, 33, y + 23], L.skinShade);
    // face block
    R(c, 17, y + 13, 15, 16, L.skin);
    R(c, 18, y + 29, 13, 1, L.skin);
    // forehead light, side shading
    R(c, 20, y + 15, 9, 2, L.skinLight);
    R(c, 17, y + 18, 1, 9, L.skinShade); R(c, 31, y + 18, 1, 9, L.skinShade);
    // nose (shaded on one side, light tip)
    R(c, 23, y + 23, 1, 3, L.skinShade); D(c, [24, y + 25], L.skinLight); D(c, [23, y + 26, 25, y + 26], L.skinDark);
    // eyes: hazel-green, relaxed lids
    if (pose.blink) {
      R(c, 19, y + 23, 3, 1, L.skinDark); R(c, 26, y + 23, 3, 1, L.skinDark);
    } else if (pose.smile) { // smiling eyes squint a little
      R(c, 19, y + 23, 3, 1, L.eyeWhite); D(c, [20, y + 23], L.iris); R(c, 19, y + 22, 3, 1, L.skinShade); D(c, [19, y + 24, 21, y + 24], L.skinShade);
      R(c, 26, y + 23, 3, 1, L.eyeWhite); D(c, [27, y + 23], L.iris); R(c, 26, y + 22, 3, 1, L.skinShade); D(c, [26, y + 24, 28, y + 24], L.skinShade);
    } else {
      R(c, 19, y + 23, 3, 1, L.eyeWhite); D(c, [20, y + 23], L.iris);
      R(c, 26, y + 23, 3, 1, L.eyeWhite); D(c, [27, y + 23], L.iris);
      R(c, 19, y + 22, 3, 1, L.skinShade); R(c, 26, y + 22, 3, 1, L.skinShade); // lids
    }
    // thick, slightly arched eyebrows
    if (L.browStyle === 'thin') { R(c, 19, y + 19, 4, 1, L.brow); D(c, [18, y + 20], L.brow); R(c, 26, y + 19, 4, 1, L.brow); D(c, [30, y + 20], L.brow); }
    else { R(c, 18, y + 20, 5, 1, L.brow); R(c, 19, y + 19, 4, 1, L.brow); R(c, 26, y + 20, 5, 1, L.brow); R(c, 26, y + 19, 4, 1, L.brow); }
    if (L.lashes && !pose.blink) D(c, [18, y + 22, 30, y + 22], L.brow);
    if (L.blush) { R(c, 18, y + 25, 3, 1, L.blush); R(c, 28, y + 25, 3, 1, L.blush); }
    // small hoop earring (his left ear)
    if (L.earringStyle === 'goldhoop') { for (const ex of [15, 33]) { D(c, [ex, y + 25, ex - 1 + (ex > 20 ? 2 : 0), y + 26, ex - 1 + (ex > 20 ? 2 : 0), y + 27, ex, y + 28], '#e2b43c'); } }
    else if (L.earringOn !== false) { D(c, [33, y + 25, 34, y + 26, 33, y + 27], L.earring); D(c, [34, y + 25], '#77777f'); }
    // ---- beard: short trimmed stubble, darker moustache ----
    const B = L.beard, BH = L.beardHi;
    if (L.beardStyle !== 'none' && L.beardStyle !== 'stache') {
    for (let yy = 19; yy <= 26; yy++) { D(c, [16, y + yy], yy % 2 ? B : BH); D(c, [17, y + yy], yy > 21 ? (yy % 2 ? BH : B) : L.skinShade); D(c, [31, y + yy], yy > 21 ? (yy % 2 ? B : BH) : L.skinShade); D(c, [32, y + yy], yy % 2 ? BH : B); }
    // stubble on the lower cheeks (dithered so skin shows through)
    for (let xx = 18; xx <= 30; xx++) { if (xx > 21 && xx < 27) continue; D(c, [xx, y + 26], (xx % 2) ? B : L.skinShade); if (xx === 18 || xx === 30) D(c, [xx, y + 25], BH); }
    R(c, 17, y + 27, 15, 2, B); R(c, 18, y + 29, 13, 1, B); R(c, 20, y + 30, 9, 1, B); R(c, 22, y + 31, 5, 1, B);
    D(c, [18, y + 27, 20, y + 28, 29, y + 28, 30, y + 27, 19, y + 29, 28, y + 29, 21, y + 30, 27, y + 30], BH);
    R(c, 23, y + 29, 3, 2, L.stache);                               // patch under the lip
    D(c, [24, y + 31], L.beardGrey);
    // moustache: darker, full, curving down at the ends
    R(c, 21, y + 27, 7, 1, L.stache); D(c, [20, y + 28, 28, y + 28], L.stache);
    } else { R(c, 17, y + 27, 15, 2, L.skin); R(c, 18, y + 29, 13, 1, L.skin); R(c, 20, y + 30, 9, 1, L.skin); R(c, 18, y + 29, 13, 1, L.skinShade); D(c, [21, y + 30], L.skinShade); }
    if (L.beardStyle === 'stache') { // thick moustache only
      R(c, 20, y + 27, 9, 1, L.stache); R(c, 21, y + 26, 7, 1, L.stache); D(c, [19, y + 28, 29, y + 28], L.stache); D(c, [22, y + 26, 26, y + 26], L.beardHi);
    }
    // mouth
    if (pose.talk) {
      R(c, 22, y + 28, 5, 2, L.mouth); R(c, 22, y + 28, 5, 1, L.teeth);
    } else if (pose.smile) { // big grin with teeth
      R(c, 21, y + 28, 7, 1, L.teeth); D(c, [21, y + 28, 27, y + 28], L.mouth); R(c, 22, y + 29, 5, 1, L.lip);
    } else {
      R(c, 22, y + 28, 5, 1, L.lip); D(c, [24, y + 28], '#8e4740');
    }
    if (L.necklace) { D(c, [21, y + 32, 22, y + 33, 23, y + 34, 24, y + 34, 25, y + 34, 26, y + 33, 27, y + 32], L.necklace); D(c, [24, y + 35], '#fff2b0'); }
    // ---- hair: neat and short, temples receding (M hairline), faded sides ----
    const Hc = L.hair, side = L.hairSide || '#3b302a';
    if (!o.hood && L.hairStyle === 'wavy') {
      // long wavy hair with volume and swept bangs, falling past the shoulders (Amal)
      const HH = L.hairHi;
      R(c, 19, y + 7, 11, 1, Hc); R(c, 17, y + 8, 15, 1, Hc); R(c, 15, y + 9, 19, 2, Hc); R(c, 14, y + 11, 21, 2, Hc);
      R(c, 17, y + 13, 8, 1, Hc); R(c, 17, y + 14, 5, 1, Hc); R(c, 17, y + 15, 2, 2, Hc);   // bangs swept to the right
      R(c, 28, y + 13, 4, 1, Hc); R(c, 30, y + 14, 2, 2, Hc);
      for (let yy = 13; yy <= 39; yy++) {
        const e = [0, 1, 1, 0][yy % 4], low = yy >= 30;
        R(c, 13 - e, y + yy, (low ? 3 : 4) + e, 1, Hc);          // left side, inner edge hugs the face
        R(c, low ? 33 : 32, y + yy, (low ? 3 : 4) + e, 1, Hc);    // right side
      }
      D(c, [13, y + 40, 15, y + 40, 34, y + 40, 36, y + 40, 12, y + 41, 35, y + 41], Hc);
      D(c, [19, y + 9, 22, y + 10, 26, y + 9, 29, y + 10, 21, y + 13, 14, y + 17, 15, y + 22, 14, y + 27, 13, y + 33, 15, y + 37, 34, y + 18, 33, y + 23, 34, y + 28, 35, y + 33, 34, y + 37], HH);
      if (L.earringStyle === 'goldhoop') for (const ex of [16, 32]) D(c, [ex, y + 26, ex, y + 27, ex, y + 28], '#e2b43c');
    } else if (!o.hood && L.hairStyle === 'afro') {
      // big round afro
      const HH = L.hairHi;
      R(c, 18, y + 3, 13, 1, Hc); R(c, 15, y + 4, 19, 1, Hc); R(c, 13, y + 5, 23, 2, Hc); R(c, 12, y + 7, 25, 7, Hc);
      R(c, 12, y + 14, 5, 7, Hc); R(c, 32, y + 14, 5, 7, Hc); R(c, 13, y + 21, 3, 3, Hc); R(c, 33, y + 21, 3, 3, Hc);
      R(c, 17, y + 14, 15, 1, Hc); D(c, [17, y + 15, 31, y + 15], Hc);
      D(c, [12, y + 6, 36, y + 6, 11, y + 10, 37, y + 10, 11, y + 16, 37, y + 16], Hc);
      D(c, [16, y + 6, 21, y + 5, 27, y + 6, 31, y + 7, 14, y + 10, 19, y + 9, 24, y + 8, 29, y + 10, 34, y + 11, 13, y + 15, 35, y + 17, 15, y + 19, 33, y + 20], HH);
    } else if (!o.hood && L.hairStyle === 'bald') {
      // bald on top, short hair around the sides and back
      R(c, 18, y + 10, 13, 3, L.skin); R(c, 17, y + 12, 15, 2, L.skin); R(c, 20, y + 9, 9, 1, L.skin); D(c, [21, y + 10, 22, y + 10, 23, y + 11], L.skinLight);
      R(c, 16, y + 13, 2, 8, Hc); R(c, 31, y + 13, 2, 8, Hc); D(c, [17, y + 12, 31, y + 12], Hc);
      D(c, [16, y + 15, 32, y + 17], L.hairHi);
    } else if (!o.hood && L.hairStyle === 'swept') {
      // short hair swept back, slightly receding (older man)
      R(c, 19, y + 8, 11, 1, Hc); R(c, 17, y + 9, 15, 3, Hc); R(c, 16, y + 11, 17, 2, Hc); R(c, 16, y + 13, 2, 6, Hc); R(c, 31, y + 13, 2, 6, Hc);
      R(c, 20, y + 12, 9, 1, Hc);
      D(c, [19, y + 9, 22, y + 10, 25, y + 9, 28, y + 10, 17, y + 12, 31, y + 12], L.hairHi);
    } else if (!o.hood && L.hairStyle === 'bob') {
      // short bob, chin length
      R(c, 18, y + 8, 13, 1, Hc); R(c, 16, y + 9, 17, 4, Hc); R(c, 15, y + 13, 3, 14, Hc); R(c, 31, y + 13, 3, 14, Hc);
      R(c, 18, y + 13, 7, 1, Hc); R(c, 18, y + 14, 3, 1, Hc);
      D(c, [19, y + 10, 23, y + 9, 27, y + 10, 16, y + 18, 32, y + 20], L.hairHi);
    } else if (!o.hood && L.hairStyle === 'curly') {
      // dark curly hair, a bit of volume
      R(c, 18, y + 7, 13, 1, Hc); R(c, 16, y + 8, 17, 5, Hc); R(c, 15, y + 10, 19, 3, Hc); R(c, 16, y + 13, 2, 5, Hc); R(c, 31, y + 13, 2, 5, Hc);
      D(c, [17, y + 13, 21, y + 13, 24, y + 14, 28, y + 13, 15, y + 9, 33, y + 9], Hc);
      D(c, [17, y + 9, 20, y + 8, 23, y + 10, 26, y + 8, 29, y + 10, 31, y + 9, 18, y + 11, 22, y + 12, 27, y + 11, 30, y + 12], L.hairHi);
    } else if (!o.hood && L.hairStyle === 'short') {
      // short cropped hair, rounded hairline
      R(c, 18, y + 9, 13, 1, Hc); R(c, 17, y + 10, 15, 4, Hc); R(c, 16, y + 11, 1, 7, Hc); R(c, 32, y + 11, 1, 7, Hc);
      D(c, [17, y + 14, 31, y + 14], Hc);
      D(c, [19, y + 10, 22, y + 11, 25, y + 10, 28, y + 11, 20, y + 12, 26, y + 12], L.hairHi);
    } else if (!o.hood && L.hairStyle === 'long') {
      R(c, 16, y + 8, 17, 7, Hc); R(c, 18, y + 7, 13, 1, Hc);
      R(c, 14, y + 11, 3, 22, Hc); R(c, 32, y + 11, 3, 22, Hc);       // hair down past the shoulders
      R(c, 13, y + 16, 1, 15, Hc); R(c, 35, y + 16, 1, 15, Hc);
      R(c, 17, y + 14, 3, 2, Hc); R(c, 29, y + 14, 3, 2, Hc);         // side part
      D(c, [20, y + 9, 24, y + 10, 28, y + 9, 15, y + 18, 33, y + 20, 15, y + 26, 33, y + 28], L.hairHi);
    } else if (!o.hood && L.hairStyle === 'buzz') {
      R(c, 17, y + 10, 15, 4, Hc); R(c, 16, y + 12, 17, 6, Hc); R(c, 19, y + 9, 11, 1, Hc);
      D(c, [19, y + 11, 23, y + 12, 27, y + 11, 30, y + 13], L.hairHi);
    } else if (!o.hood) {
      R(c, 19, y + 9, 11, 1, Hc);
      R(c, 17, y + 10, 15, 1, Hc);
      R(c, 16, y + 11, 17, 3, Hc);
      R(c, 21, y + 14, 7, 1, Hc); D(c, [23, y + 15, 24, y + 15, 25, y + 15], Hc); // front tuft
      D(c, [17, y + 14, 31, y + 14], Hc);
      R(c, 16, y + 14, 1, 6, side); R(c, 32, y + 14, 1, 6, side);   // faded sides
      // light texture on top
      D(c, [20, y + 10, 23, y + 10, 26, y + 10, 29, y + 10, 18, y + 12, 21, y + 11, 24, y + 12, 27, y + 11, 30, y + 12, 22, y + 13, 25, y + 13], L.hairHi);
    } else {
      // hood up
      R(c, 14, y + 8, 21, 7, o.hood); R(c, 14, y + 14, 3, 14, o.hood); R(c, 32, y + 14, 3, 14, o.hood);
      R(c, 17, y + 12, 15, 2, o.hoodShade); R(c, 13, y + 12, 1, 14, o.hoodShade); R(c, 35, y + 12, 1, 14, o.hoodShade);
      c.clearRect(14, y + 8, 2, 1); c.clearRect(33, y + 8, 2, 1);
    }
    // ---- glasses: thick round dark frames ----
    const gOn = pose.glasses !== undefined ? pose.glasses : L.glassesOn;
    if (gOn && L.glassesStyle === 'square') { // big square frames
      const G = L.glasses;
      for (const gx of [17, 25]) {
        R(c, gx, y + 20, 7, 1, G); R(c, gx, y + 25, 7, 1, G); R(c, gx, y + 21, 1, 4, G); R(c, gx + 6, y + 21, 1, 4, G);
        D(c, [gx + 1, y + 21], 'rgba(255,255,255,0.55)');
      }
      R(c, 24, y + 22, 1, 1, G); D(c, [16, y + 21, 32, y + 21], G);
    } else if (gOn && L.glassesStyle === 'pink') { // rosy tortoiseshell ovals
      for (const gx of [17, 25]) {
        R(c, gx + 1, y + 20, 5, 1, '#c46d7e'); R(c, gx + 1, y + 25, 5, 1, '#c46d7e'); R(c, gx, y + 21, 1, 4, '#a85666'); R(c, gx + 6, y + 21, 1, 4, '#a85666');
        R(c, gx + 1, y + 21, 5, 4, 'rgba(240,160,180,0.25)');
      }
      R(c, 24, y + 22, 1, 1, '#a85666');
    } else if (gOn && L.glassesStyle === 'shades') { // black oval sunglasses
      for (const gx of [17, 25]) { R(c, gx + 1, y + 20, 5, 1, '#111'); R(c, gx, y + 21, 7, 4, '#15151b'); R(c, gx + 1, y + 25, 5, 1, '#111'); D(c, [gx + 1, y + 21, gx + 2, y + 22], '#5d6a8a'); }
      R(c, 24, y + 22, 1, 1, '#111');
    } else if (gOn) {
      const G = L.glasses;
      for (const gx of [18, 25]) {
        R(c, gx + 1, y + 21, 4, 1, G); R(c, gx + 1, y + 25, 4, 1, G);
        R(c, gx, y + 22, 1, 3, G); R(c, gx + 5, y + 22, 1, 3, G);
        D(c, [gx + 1, y + 21], L.glassesHi);
      }
      R(c, 24, y + 22, 1, 1, G); D(c, [17, y + 22, 31, y + 22], G);
      D(c, [22, y + 22, 29, y + 22], 'rgba(255,255,255,0.55)'); // lens glint
    }
    if (o.shades) { // sunglasses over the glasses
      R(c, 18, y + 21, 13, 1, '#111'); R(c, 18, y + 22, 6, 3, '#1d1d24'); R(c, 25, y + 22, 6, 3, '#1d1d24');
      D(c, [19, y + 22, 26, y + 22], '#5d6a8a');
    }
  }

  function drawProps(c, o, g, pose) {
    const t = pose.t || 0, ty = g.ty;
    switch (pose.umbrella ? 'umbrella' : pose.name) {
      case 'coffee': {
        R(c, 23, ty + 1, 5, 6, '#f1ece2'); R(c, 23, ty + 1, 5, 1, '#5b3a24'); R(c, 22, ty + 2, 1, 3, '#f1ece2');
        R(c, 23, ty + 5, 5, 1, '#d8d0c2'); D(c, [25, ty + 3], '#d1453b');
        const s = Math.floor(t / 250) % 3;
        D(c, [24 + (s === 1 ? 1 : 0), ty - 2, 25 - (s === 2 ? 1 : 0), ty - 4, 26 + (s === 0 ? 0 : -1), ty - 6], 'rgba(255,255,255,0.75)');
        break;
      }
      case 'phone': {
        R(c, 21, ty + 1, 6, 7, '#22232a'); R(c, 22, ty + 2, 4, 5, '#7fd4ff'); D(c, [23, ty + 3, 24, ty + 5], '#d8f3ff');
        R(c, 19, g.hy + 24, 11, 3, 'rgba(127,212,255,0.12)'); // glow on face
        break;
      }
      case 'laptop': {
        R(c, 14, ty + 1, 21, 10, '#9aa0aa'); R(c, 14, ty + 1, 21, 1, '#c3c8d0'); R(c, 15, ty + 10, 19, 1, '#7d838d');
        R(c, 23, ty + 5, 3, 2, '#e9edf2');
        R(c, 12, ty + 11, 25, 2, '#c3c8d0'); R(c, 12, ty + 12, 25, 1, '#868c96');
        R(c, 19, g.hy + 22, 11, 4, 'rgba(127,212,255,0.10)');
        break;
      }
      case 'umbrella': case 'umbrella-walk': {
        R(c, 33, 3, 1, ty - 4, '#3a3a3a');
        const cols = ['#d23c3c', '#f4f0e6'];
        for (let i = 0; i < 6; i++) R(c, 13 + i * 7, 4, 7, 3, cols[i % 2]);
        R(c, 15, 2, 37 - 2, 2, '#d23c3c'); R(c, 20, 1, 26, 1, '#d23c3c'); R(c, 26, 0, 14, 1, '#d23c3c');
        D(c, [13, 7, 19, 7, 26, 7, 33, 7, 40, 7, 47, 7], '#3a3a3a');
        D(c, [33, 0], '#3a3a3a');
        break;
      }
      case 'sign': {
        R(c, 13, ty - 22, 23, 11, '#c8964f'); R(c, 13, ty - 12, 23, 1, '#8a5f2c'); R(c, 14, ty - 21, 21, 9, '#ddb06b');
        R(c, 24, ty - 11, 1, 8, '#8a5f2c');
        break;
      }
    }
    if (pose.sweat) {
      const s = Math.floor(t / 300) % 2;
      D(c, [15, g.hy + 16 + s, 34, g.hy + 18 + s], '#7fd4ff'); D(c, [15, g.hy + 17 + s, 34, g.hy + 19 + s], '#bfeaff');
    }
  }

  // drawPerson(ctx, look, outfit, pose) — draws onto a 48x54 canvas context.
  function drawPerson(c, look, outfitKey, pose) {
    if (look && look.base) look = Object.assign({}, look.base, look);
    CUR = look ? Object.assign({}, LOOK, look) : LOOK;
    const o = OUTFITS[outfitKey] || OUTFITS.tracksuit;
    pose = pose || { name: 'stand' };
    const g = geometry(pose);
    c.imageSmoothingEnabled = false;
    drawLegs(c, o, g);
    const behind = pose.name === 'laptop';
    drawTorso(c, o, g);
    drawArm(c, o, g, -1, g.armL, pose);
    if (!['mug', 'phoneR', 'typeR'].includes(g.armR)) drawArm(c, o, g, 1, g.armR, pose);
    drawHead(c, o, g, pose);
    if (o.hat) o.hat(c, g);
    if (['mug', 'phoneR'].includes(g.armR)) { drawProps(c, o, g, pose); drawArm(c, o, g, 1, g.armR, pose); if (g.armL === 'phoneL') drawArm(c, o, g, -1, 'phoneL', pose); }
    else if (behind) { drawProps(c, o, g, pose); }
    else drawProps(c, o, g, pose);
  }

  // renderPerson: optionally lying down (rotated -90deg) with pillow + blanket.
  const _tmp = (typeof document !== 'undefined') ? document.createElement('canvas') : null;
  function renderPerson(c, look, outfitKey, pose, opts) {
    opts = opts || {};
    if (!opts.lying) { drawPerson(c, look, outfitKey, pose); return; }
    _tmp.width = W; _tmp.height = H;
    const t = _tmp.getContext('2d'); t.clearRect(0, 0, W, H);
    drawPerson(t, look, outfitKey, Object.assign({}, pose, { name: 'stand' }));
    // lying: canvas is H wide x W tall (54x48); head to the left
    const dy = opts.pushup === undefined ? 6 : (opts.pushup ? 2 : 7);
    c.save();
    c.translate(0, W + dy);
    c.rotate(-Math.PI / 2);
    c.drawImage(_tmp, 0, 0);
    c.restore();
    // after rotation: head spans x 6..34, body x 33..54, body width spans y 8..40
    if (opts.pushup !== undefined) { // arms straight down to the floor when up
      if (opts.pushup) { R(c, 31, 42, 3, 6, CUR.skin); R(c, 31, 42, 1, 6, CUR.skinShade); R(c, 30, 47, 5, 1, CUR.skinShade); }
      return;
    }
    if (opts.pillow) { R(c, 1, 18, 8, 26, '#f4f1ea'); R(c, 1, 42, 8, 2, '#d6d1c6'); }
    if (opts.blanket) {
      R(c, 33, 16, 21, 32, '#4f7fd0'); R(c, 33, 16, 3, 32, '#86a9e6');
      for (let x = 39; x < 54; x += 5) R(c, x, 16, 2, 32, '#4370bd');
      R(c, 33, 46, 21, 2, '#3a63a8');
    }
  }


  // ---------- his house: 60x56, shown at 2x on the left of the floor ----------
  const HOUSE_W = 60, HOUSE_H = 56;
  const ROOFS = { terracotta: ['#b8532f', '#94401f'], slate: ['#4b5a6e', '#3a4657'], green: ['#3f7a52', '#2f5e3f'], navy: ['#2c3a66', '#202b4d'] };
  const WALLS = { cream: ['#efe2c6', '#d9c9a6'], white: ['#f4f2ec', '#dcd8cc'], blue: ['#9cc3e6', '#7fa8cf'], sand: ['#e3c48f', '#c9a872'] };
  function drawHouse(c, o) {
    o = o || {};
    const [roof, roofD] = ROOFS[o.roof] || ROOFS.terracotta;
    const [wall, wallD] = WALLS[o.wall] || WALLS.cream;
    c.imageSmoothingEnabled = false;
    // chimney (behind the roof)
    R(c, 40, 6, 7, 14, '#8a4b35'); R(c, 39, 4, 9, 3, '#6d3a29'); D(c, [42, 10, 45, 13, 41, 16], '#6d3a29');
    // walls
    R(c, 7, 27, 46, 29, wall); R(c, 7, 27, 2, 29, wallD); R(c, 51, 27, 2, 29, wallD);
    for (let y = 31; y < 56; y += 5) D(c, [12, y, 20, y + 2, 46, y, 38, y + 2], wallD);
    // roof: tiled triangle with an overhang
    for (let i = 0; i < 22; i++) {
      const half = Math.min(30, 5 + i * 1.25), y = 6 + i;
      R(c, Math.round(30 - half), y, Math.round(half * 2), 1, i % 3 === 2 ? roofD : roof);
      if (i % 3 !== 2) for (let x = Math.round(30 - half) + ((i / 3 | 0) % 2 ? 2 : 0); x < 30 + half; x += 5) D(c, [x, y], roofD);
    }
    R(c, 0, 27, 60, 1, roofD);
    // door
    if (o.doorOpen) { R(c, 25, 38, 10, 18, '#2b1c14'); R(c, 35, 38, 2, 18, '#7a4a2b'); }
    else { R(c, 25, 38, 10, 18, '#8a5a34'); R(c, 25, 38, 10, 1, '#6a4226'); R(c, 29, 38, 1, 18, '#6a4226'); D(c, [33, 47], '#e2c062'); }
    R(c, 24, 37, 12, 1, '#5b3a22');
    // window (lights up at night or when he's inside)
    R(c, 40, 33, 11, 10, '#5b3a22');
    R(c, 41, 34, 9, 8, o.lit ? '#ffd86b' : (o.night ? '#24304a' : '#9cc3e6'));
    if (o.lit) D(c, [42, 35, 43, 35, 42, 36], '#fff3c4');
    R(c, 45, 34, 1, 8, '#5b3a22'); R(c, 41, 38, 9, 1, '#5b3a22');
    R(c, 39, 43, 13, 1, '#5b3a22');
    // small window on the left
    R(c, 11, 33, 8, 8, '#5b3a22'); R(c, 12, 34, 6, 6, o.lit ? '#ffd86b' : (o.night ? '#24304a' : '#9cc3e6')); R(c, 14, 34, 1, 6, '#5b3a22');
    // wooden name sign by the door
    R(c, 10, 44, 12, 6, '#c8964f'); R(c, 10, 49, 12, 1, '#8a5f2c'); R(c, 15, 50, 2, 6, '#8a5f2c');
    D(c, [12, 46, 13, 46, 14, 46, 16, 46, 17, 46, 19, 46, 12, 47, 14, 47, 17, 47, 19, 47], '#5b3a22');
    // plant
    if (o.plant !== false) { R(c, 53, 50, 6, 6, '#b5653a'); R(c, 53, 50, 6, 1, '#8f4c29'); R(c, 54, 45, 4, 5, '#3e9a4a'); D(c, [53, 46, 58, 47, 55, 44, 56, 43], '#58b865'); }
    // Tunisian flag on a little pole
    if (o.flag !== false) {
      R(c, 2, 14, 1, 42, '#7a7a7a');
      R(c, 3, 14, 11, 8, '#e70013'); R(c, 6, 15, 5, 6, '#ffffff'); R(c, 7, 14 + 1, 3, 6, '#ffffff');
      D(c, [7, 17, 7, 18, 8, 16, 8, 19, 9, 16, 9, 19], '#e70013'); D(c, [9, 17, 10, 18], '#e70013');
    }
    // string lights along the eave
    if (o.lights) {
      const cols = ['#ff5d5d', '#ffd84a', '#5de07a', '#5dbbff'];
      for (let x = 2, k = 0; x < 58; x += 4, k++) {
        const on = !o.night || ((k + (o.twinkle | 0)) % 3 !== 0);
        D(c, [x, 28 + (k % 2)], on ? cols[k % 4] : '#555');
      }
    }
    // snow: roof, chimney, sills, icicles
    if (o.snow) {
      for (let i = 0; i < 22; i += 1) { const half = Math.min(30, 5 + i * 1.25); if (i < 3 || i % 4 === 0) R(c, Math.round(30 - half), 6 + i, Math.round(half * 2), 1, '#f4f8ff'); }
      R(c, 3, 25, 54, 2, '#f4f8ff'); R(c, 39, 3, 9, 2, '#f4f8ff'); R(c, 39, 42, 13, 2, '#f4f8ff'); R(c, 10, 41, 10, 1, '#f4f8ff');
      for (let x = 4; x < 57; x += 5) R(c, x, 28, 1, 2 + (x % 3), '#d8ecff');
    }
  }

  // ---------- animals + robot: 32x32 canvases, facing right ----------
  function drawCreature(c, kind, p) {
    p = p || {}; const f = p.frame | 0;
    c.imageSmoothingEnabled = false;
    if (kind === 'zitouna') return drawZitouna(c, p);
    if (kind === 'cat') {
      const o = '#e8913a', d = '#b8661f', w = '#f6d9b0';
      R(c, 4, 12 - f, 2, 8, o); R(c, 3, 10 - f, 2, 3, o);                 // tail up
      R(c, 6, 18, 16, 7, o); R(c, 7, 17, 14, 1, o); R(c, 8, 24, 12, 1, w);
      for (const x of [9, 13, 17]) R(c, x, 18, 2, 5, d);
      R(c, 7, 25, 2, 4 - f, o); R(c, 12, 25, 2, 3 + f, o); R(c, 16, 25, 2, 4 - f, o); R(c, 20, 25, 2, 3 + f, o); // legs
      R(c, 19, 10, 10, 9, o); R(c, 19, 8, 2, 2, o); R(c, 26, 8, 2, 2, o); D(c, [20, 9, 27, 9], '#f3a3a3');
      R(c, 20, 16, 8, 3, w); D(c, [22, 12, 23, 13], d);
      if (p.blink) { R(c, 21, 14, 2, 1, '#333'); R(c, 25, 14, 2, 1, '#333'); } else { R(c, 21, 13, 2, 2, '#6fcf6a'); R(c, 25, 13, 2, 2, '#6fcf6a'); D(c, [22, 14, 26, 14], '#111'); }
      D(c, [24, 16], '#e86a8a'); if (p.talk) R(c, 23, 17, 3, 1, '#7a2e2e');
      D(c, [29, 16, 30, 15, 29, 17, 30, 18, 18, 16, 17, 15], '#fff');
    } else if (kind === 'dog') {
      const o = '#d6a86a', d = '#b0844c';
      R(c, 2, 12 + f, 4, 2, o); R(c, 1, 10 + f * 2, 2, 3, o);             // wagging tail
      R(c, 5, 14, 17, 9, o); R(c, 5, 22, 17, 1, d);
      R(c, 6, 23, 3, 6 - f, o); R(c, 11, 23, 3, 5 + f, o); R(c, 15, 23, 3, 6 - f, o); R(c, 19, 23, 3, 5 + f, o);
      R(c, 19, 6, 10, 10, o); R(c, 27, 11, 4, 5, o); D(c, [30, 11], '#222'); R(c, 30, 11, 2, 2, '#222');
      R(c, 18, 6, 3, 8, d); R(c, 20, 15, 8, 2, '#d12f2f'); D(c, [24, 17], '#e2c062');      // ear, red collar, tag
      if (p.blink) R(c, 24, 9, 2, 1, '#222'); else { R(c, 24, 8, 2, 2, '#222'); D(c, [24, 8], '#fff'); }
      if (p.talk) { R(c, 27, 15, 4, 1, '#7a2e2e'); R(c, 28, 16, 2, 2, '#e86a8a'); }
    } else if (kind === 'pigeon') {
      const g = '#8d939e', d = '#6b717c';
      R(c, 8, 16, 14, 8, g); R(c, 6, 18, 3, 4, d); R(c, 3, 19, 4, 2, d);  // body + tail
      R(c, 10, 17, 9, 3, '#a4aab4'); R(c, 11, 20, 8, 1, d);               // wing
      R(c, 18, 10 + f, 7, 8, g); R(c, 18, 15 + f, 6, 3, '#5fae8a'); D(c, [19, 16 + f, 22, 17 + f], '#9b6bc4'); // shiny neck
      R(c, 25, 13 + f, 3, 1, '#2b2b2b'); D(c, [24, 13 + f], '#e0e0e0');
      if (p.blink) R(c, 21, 12 + f, 2, 1, '#333'); else { D(c, [22, 12 + f], '#d8561f'); D(c, [21, 12 + f], '#111'); }
      if (p.talk) D(c, [26, 14 + f, 27, 14 + f], '#2b2b2b');
      R(c, 12 + f * 2, 24, 1, 4, '#e07b8a'); R(c, 16 - f * 2, 24, 1, 4, '#e07b8a'); D(c, [13 + f * 2, 27, 17 - f * 2, 27], '#e07b8a');
    } else if (kind === 'robot') {
      const m = '#b9c3cf', d = '#8792a0';
      R(c, 15, 1, 1, 4, d); R(c, 14, 0, 3, 2, p.talk ? '#5ff4ff' : '#ff5d5d');  // antenna
      R(c, 8, 5, 16, 11, m); R(c, 8, 15, 16, 1, d); R(c, 9, 6, 14, 1, '#dde4ec');
      R(c, 10, 8, 12, 6, '#1d2633');
      if (p.blink) { R(c, 12, 11, 3, 1, '#5ff4ff'); R(c, 18, 11, 3, 1, '#5ff4ff'); } else { R(c, 12, 9, 3, 3, '#5ff4ff'); R(c, 18, 9, 3, 3, '#5ff4ff'); }
      if (p.talk) R(c, 14, 13, 4, 1, '#5ff4ff');
      R(c, 10, 17, 12, 8, m); R(c, 13, 19, 6, 3, '#1d2633'); D(c, [14, 20, 16, 20], '#5de07a'); D(c, [18, 20], '#ffd84a');
      R(c, 6, 18 + f, 3, 6, d); R(c, 23, 18 - f, 3, 6, d);                 // arms swing
      R(c, 10, 25, 12, 5, '#4b5563'); for (let x = 11 + f; x < 22; x += 3) D(c, [x, 26, x, 28], '#2b313c'); // treads
    }
  }


  // ---------- Zitouna: grey fluffy cat, 40x32, side view faces right ----------
  function drawZitouna(c, p) {
    p = p || {}; const f = p.frame | 0;
    const G = '#5d606b', GD = '#464851', GL = '#6d707b', B = '#aca799', BL = '#c4bfb1', Y = '#e8c020', K = '#1e1e22', PINK = '#a8848a';
    c.imageSmoothingEnabled = false;
    const fluff = (x, y, h, col, step = 2) => { for (let yy = y; yy < y + h; yy += step) D(c, [x, yy], col); };
    const eyes = (lx, rx, y, grumpy) => {
      if (p.blink) { R(c, lx, y + 1, 3, 1, K); R(c, rx, y + 1, 3, 1, K); return; }
      R(c, lx, y, 3, 2, Y); R(c, rx, y, 3, 2, Y); D(c, [lx + 1, y, lx + 1, y + 1, rx + 1, y, rx + 1, y + 1], K);
      if (grumpy) { R(c, lx - 1, y - 1, 4, 1, GD); R(c, rx, y - 1, 4, 1, GD); }        // heavy grumpy lids
    };
    // pointed ear with a pink inside and a little tuft on the tip
    const ear = (x, y, flip) => {
      for (let i = 0; i < 4; i++) { const w = i + 1; R(c, flip ? x + 3 - i : x, y + i, w, 1, G); }
      D(c, [flip ? x + 2 : x + 1, y + 2, flip ? x + 1 : x + 2, y + 3], PINK);
      D(c, [flip ? x + 3 : x, y - 1], BL);
    };
    const pose = p.pose || 'sit';
    if (pose === 'walk') {
      // fluffy tail straight up
      R(c, 2, 5, 5, 16, GD); fluff(1, 6, 14, GD); fluff(7, 7, 12, GD); D(c, [3, 4, 5, 4], GD);
      // body
      R(c, 6, 13, 22, 10, G); for (let x = 8; x < 27; x += 3) D(c, [x, 12], G);
      R(c, 8, 14, 18, 1, GD); for (let x = 10; x < 24; x += 4) R(c, x, 16, 1, 4, GD);  // tabby stripes
      R(c, 8, 22, 20, 2, B); fluff(9, 24, 1, B);                                         // light belly
      // legs (two frames)
      const lg = f ? [[8, 0, 0], [12, 1, 1], [20, 1, 1], [25, 0, 0]] : [[10, 1, 1], [13, 0, 0], [22, 0, 0], [24, 1, 1]];
      lg.forEach(([x, back, up]) => { R(c, x, 24, 3, 6 - up, back ? GD : G); R(c, x, 29 - up, 3, 1, B); });
      // chest + head
      R(c, 24, 14, 7, 9, B); fluff(23, 15, 7, BL);
      R(c, 26, 6, 12, 11, G); D(c, [25, 8, 25, 10, 25, 12, 38, 9, 38, 11, 38, 13, 27, 17, 30, 17, 33, 17, 36, 17], G);
      ear(27, 2, false); ear(33, 2, true);                                                 // tufted ears
      D(c, [30, 7, 31, 7, 32, 7, 31, 8], GD);                                            // forehead stripes
      eyes(28, 33, 10, true);
      D(c, [36, 13], K); D(c, [35, 14, 37, 14], K);
      if (p.talk) R(c, 35, 15, 2, 1, '#9b2f3a');
      R(c, 38, 13, 2, 1, BL); R(c, 38, 15, 2, 1, BL);                                   // whiskers
      R(c, 33, 14, 4, 3, B);                                                             // muzzle fluff
    } else if (pose === 'lie') {
      // loaf with crossed paws, facing us; tail curled on the right
      R(c, 28, 17, 9, 11, GD); fluff(37, 18, 9, GD); D(c, [30, 16, 33, 16], GD);
      R(c, 3, 18, 30, 11, G); fluff(2, 19, 9, G); for (let x = 5; x < 32; x += 4) D(c, [x, 17], G);
      for (let x = 20; x < 30; x += 3) R(c, x, 21, 1, 5, GD);
      R(c, 7, 29, 8, 2, B); R(c, 11, 28, 8, 2, BL); D(c, [12, 30, 14, 30, 16, 29], G);   // crossed paws
      R(c, 7, 16, 13, 7, B); for (let x = 8; x < 20; x += 2) R(c, x, 17, 1, 5, BL);     // chest bib
      R(c, 5, 5, 18, 12, G);
      ear(5, 1, false); ear(19, 1, true);
      R(c, 1, 11, 5, 5, B); R(c, 22, 11, 5, 5, B); fluff(0, 12, 3, BL); fluff(27, 12, 3, BL); // cheek fluff
      D(c, [12, 6, 14, 6, 16, 6, 13, 7, 15, 7], GD);
      eyes(8, 16, 9, true);
      D(c, [13, 12, 14, 12], K); D(c, [12, 13, 15, 13], K);
      if (p.talk) R(c, 13, 14, 2, 1, '#9b2f3a');
    } else {
      // sitting, front view, grumpy
      R(c, 3, 22, 6, 8, GD); fluff(2, 23, 6, GD); R(c, 4, 29, 6, 1, GD);               // tail around the side
      R(c, 9, 17, 22, 14, G); fluff(8, 18, 12, G); fluff(31, 18, 12, G);
      for (let y = 20; y < 29; y += 3) { R(c, 9, y, 3, 1, GD); R(c, 28, y, 3, 1, GD); }
      R(c, 12, 27, 2, 4, GD); R(c, 26, 27, 2, 4, GD);                                    // haunch lines
      R(c, 13, 17, 14, 8, B); for (let x = 14; x < 27; x += 2) R(c, x, 18, 1, 6, BL);   // striped chest bib
      R(c, 13, 29, 5, 2, B); R(c, 22, 29, 5, 2, B); D(c, [15, 30, 24, 30], G);           // paws
      R(c, 9, 6, 22, 11, G); D(c, [8, 8, 31, 8], G);
      ear(9, 2, false); ear(27, 2, true);
      R(c, 4, 12, 6, 5, B); R(c, 30, 12, 6, 5, B); fluff(3, 13, 3, BL); fluff(36, 13, 3, BL); // big cheek fluff
      D(c, [17, 7, 19, 7, 21, 7, 18, 8, 20, 8, 22, 7], GD);                               // forehead stripes
      eyes(12, 24, 10, !p.talk);
      R(c, 19, 13, 2, 1, K);                                                             // nose
      if (p.talk) { R(c, 18, 14, 4, 1, K); R(c, 19, 15, 2, 2, '#9b2f3a'); D(c, [19, 16], '#e86a8a'); }
      else D(c, [18, 15, 19, 14, 20, 14, 21, 15], K);                                    // grumpy ^ mouth
    }
  }

  // ---------- icons ----------
  function drawFace(c, size) {
    // pixel face for tray icons (draws head region scaled to size)
    const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H;
    drawPerson(tmp.getContext('2d'), null, 'tracksuit', { name: 'stand' });
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, size, size);
    c.drawImage(tmp, 12, 5, 24, 30, 0, 0, size, size * 30 / 24);
  }

  root.Art = { cur: () => CUR, W, H, LOOK, OUTFITS, drawPerson, renderPerson, autoOutfit, drawFace, drawHouse, drawCreature, HOUSE_W, HOUSE_H, ROOFS, WALLS, R, D };
})(typeof window !== 'undefined' ? window : globalThis);
