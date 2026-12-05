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
        D(c, [21, y, 22, y + 1, 23, y + 2, 24, y + 3, 25, y + 2, 26, y + 1, 27, y], LOOK.chain);
        D(c, [24, y + 4], LOOK.chainShade);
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
        R(c, 22, y, 5, 2, LOOK.skin); R(c, 23, y + 2, 3, 1, LOOK.skin); D(c, [24, y + 3], LOOK.skinShade);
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
        R(c, 15, y, 3, 2, LOOK.skin); R(c, 31, y, 3, 2, LOOK.skin); // tank-top straps
        R(c, 21, y, 7, 2, LOOK.skin);
        D(c, [21, y + 2, 27, y + 2], LOOK.skinShade);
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
      label: 'Winter coat', top: '#3a3f4c', topShade: '#2a2e38', sleeve: '#3a3f4c', sleeveShade: '#2a2e38',
      pants: '#2c3445', pantsShade: '#20263a', shoes: '#4a3328', shoesShade: '#33231b', longCoat: true,
      detail(c, g) {
        const y = g.ty;
        R(c, 18, y - 1, 13, 3, '#c0392b'); R(c, 18, y + 1, 13, 1, '#962d22'); // scarf
        R(c, 27, y + 2, 3, 6, '#c0392b'); D(c, [27, y + 8, 29, y + 8], '#962d22');
        D(c, [22, y + 4, 22, y + 7, 22, y + 10, 22, y + 13], '#1a1c22'); // buttons
        R(c, 24, y + 3, 1, 13, '#2a2e38');
      },
      hat(c, g) {
        const y = g.hy;
        R(c, 15, y + 8, 19, 6, '#d39a2c'); R(c, 15, y + 12, 19, 2, '#b07e1f');
        R(c, 17, y + 6, 15, 2, '#d39a2c'); R(c, 22, y + 4, 5, 2, '#f2e3c2');
        for (let x = 16; x < 33; x += 2) R(c, x, y + 8, 1, 4, '#bd8724');
      },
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
        R(c, 21, y, 7, 12, LOOK.skin); R(c, 21, y, 7, 12, LOOK.skin); // open shirt
        D(c, [22, y + 5, 26, y + 6, 23, y + 9], LOOK.skinShade);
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
    if (ctx.scene === 'beach') return 'beach';
    if (ctx.raining || ctx.scene === 'rain') return 'raincoat';
    if (ctx.cold || ctx.scene === 'snow') return 'winter';
    if (h >= 23 || h < 6) return 'pajamas';
    if (ctx.match) return 'jersey';
    if (d === 5 && h >= 12 && h < 14) return 'jebba'; // Friday lunch
    const workday = d >= 1 && d <= 5;
    if (workday && h >= 9 && h < 18) return 'suit';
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
      case 'dance': g.legs = f ? 'stepR' : 'stepL'; g.armL = f ? 'up' : 'down'; g.armR = f ? 'down' : 'up'; g.dy = f ? -1 : 0; break;
    }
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
      } else if (o.shorts) {
        R(c, leg.x, top, 6, 4, o.pants); R(c, L.side < 0 ? leg.x : leg.x + 5, top, 1, 4, o.pantsShade);
        R(c, leg.x + 1, top + 4, 4, leg.h - 4, LOOK.skin); R(c, leg.x + 1, top + 4, 1, leg.h - 4, LOOK.skinShade);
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
        R(c, sx, bottom + 1, 7, 1, o.shoes); R(c, L.x + 1, bottom, 4, 1, LOOK.skin); D(c, [L.x + 3, bottom], o.shoes);
      } else {
        R(c, sx, bottom, 7, 2, o.shoes); R(c, sx, bottom + 1, 7, 1, o.shoesShade);
      }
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
      const col = bare || !sleeve ? LOOK.skin : sleeve;
      R(c, ax, ay, w, h, col);
      R(c, side < 0 ? ax : ax + w - 1, ay, 1, h, bare || !sleeve ? LOOK.skinShade : sh);
      if (!bare && sleeve && o.armDetail) o.armDetail(c, { side, x: ax, y: ay, w, h });
    };
    const hand = (hx, hy) => { R(c, hx, hy, 3, 3, LOOK.skin); D(c, [hx + (side < 0 ? 0 : 2), hy + 2], LOOK.skinShade); };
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
        if (shortS) R(c, side < 0 ? 15 : 28, fy, 5, 3, LOOK.skin); else R(c, side < 0 ? 15 : 28, fy, 5, 3, sleeve);
        hand(side < 0 ? 19 : 26, fy);
        void fx;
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
    const L = LOOK;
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
    R(c, 18, y + 20, 5, 1, L.brow); R(c, 19, y + 19, 4, 1, L.brow);
    R(c, 26, y + 20, 5, 1, L.brow); R(c, 26, y + 19, 4, 1, L.brow);
    // small hoop earring (his left ear)
    D(c, [33, y + 25, 34, y + 26, 33, y + 27], L.earring); D(c, [34, y + 25], '#77777f');
    // ---- beard: short trimmed stubble, darker moustache ----
    const B = L.beard, BH = L.beardHi;
    for (let yy = 19; yy <= 26; yy++) { D(c, [16, y + yy], yy % 2 ? B : BH); D(c, [17, y + yy], yy > 21 ? (yy % 2 ? BH : B) : L.skinShade); D(c, [31, y + yy], yy > 21 ? (yy % 2 ? B : BH) : L.skinShade); D(c, [32, y + yy], yy % 2 ? BH : B); }
    // stubble on the lower cheeks (dithered so skin shows through)
    for (let xx = 18; xx <= 30; xx++) { if (xx > 21 && xx < 27) continue; D(c, [xx, y + 26], (xx % 2) ? B : L.skinShade); if (xx === 18 || xx === 30) D(c, [xx, y + 25], BH); }
    R(c, 17, y + 27, 15, 2, B); R(c, 18, y + 29, 13, 1, B); R(c, 20, y + 30, 9, 1, B); R(c, 22, y + 31, 5, 1, B);
    D(c, [18, y + 27, 20, y + 28, 29, y + 28, 30, y + 27, 19, y + 29, 28, y + 29, 21, y + 30, 27, y + 30], BH);
    R(c, 23, y + 29, 3, 2, L.stache);                               // patch under the lip
    D(c, [24, y + 31], L.beardGrey);
    // moustache: darker, full, curving down at the ends
    R(c, 21, y + 27, 7, 1, L.stache); D(c, [20, y + 28, 28, y + 28], L.stache);
    // mouth
    if (pose.talk) {
      R(c, 22, y + 28, 5, 2, L.mouth); R(c, 22, y + 28, 5, 1, L.teeth);
    } else if (pose.smile) { // big grin with teeth
      R(c, 21, y + 28, 7, 1, L.teeth); D(c, [21, y + 28, 27, y + 28], L.mouth); R(c, 22, y + 29, 5, 1, L.lip);
    } else {
      R(c, 22, y + 28, 5, 1, L.lip); D(c, [24, y + 28], '#8e4740');
    }
    // ---- hair: neat and short, temples receding (M hairline), faded sides ----
    const Hc = L.hair, side = '#3b302a';
    if (!o.hood) {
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
    if (pose.glasses !== undefined ? pose.glasses : L.glassesOn) {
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
    switch (pose.name) {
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
      case 'umbrella': {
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
    if (look) Object.assign(LOOK, look);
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
    c.save();
    c.translate(0, W);
    c.rotate(-Math.PI / 2);
    c.drawImage(_tmp, 0, 0);
    c.restore();
    // after rotation: head spans x 6..34, body x 33..54, body width spans y 8..40
    if (opts.pillow) { R(c, 1, 12, 8, 26, '#f4f1ea'); R(c, 1, 36, 8, 2, '#d6d1c6'); }
    if (opts.blanket) {
      R(c, 33, 10, 21, 32, '#4f7fd0'); R(c, 33, 10, 3, 32, '#86a9e6');
      for (let x = 39; x < 54; x += 5) R(c, x, 10, 2, 32, '#4370bd');
      R(c, 33, 40, 21, 2, '#3a63a8');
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

  root.Art = { W, H, LOOK, OUTFITS, drawPerson, renderPerson, autoOutfit, drawFace, R, D };
})(typeof window !== 'undefined' ? window : globalThis);
