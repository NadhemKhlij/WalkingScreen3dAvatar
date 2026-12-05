// workers.js: the Workers' Party office in Tunis (Hizb el 3omel / Parti des Travailleurs), with icons out front.
// Registered with offices.js, which swaps it with the Panther office every hour.
(function () {
  'use strict';
  const N = window.Nadhem, { R, D, OUTFITS } = window.Art;
  const { text, textW } = N.officeArt;
  const { SKIN, man, woman } = N.officeLooks;
  const BW = 140, BH = 104;
  const RED = '#c8202a', REDD = '#9c1820', BLUE = '#1f6fb8', BLUED = '#17568f', WHITE = '#f2efe6', WHITED = '#dcd6c8';

  function fist(c, x, y, col) { R(c, x + 1, y + 3, 3, 5, col); R(c, x, y, 5, 4, col); D(c, [x + 1, y + 1, x + 3, y + 1], col === '#ffffff' ? RED : '#ffffff'); }
  function tnFlag(c, x, y) { // Tunisian flag, 12x8
    R(c, x, y, 12, 8, '#e70013'); for (let dy = -3; dy <= 3; dy++) { const h = Math.floor(Math.sqrt(10 - dy * dy)); R(c, x + 6 - h, y + 4 + dy, h * 2 + 1, 1, '#ffffff'); }
    R(c, x + 5, y + 2, 2, 4, '#e70013'); D(c, [x + 4, y + 3, x + 4, y + 4, x + 7, y + 3], '#e70013'); D(c, [x + 6, y + 3], '#ffffff');
  }

  function drawOffice(c, o) {
    c.imageSmoothingEnabled = false;
    // flags on the roof: Tunisia on the left, the party's red flag on the right
    R(c, 6, 0, 1, 26, '#6b6b70'); tnFlag(c, 7, 1);
    R(c, 133, 0, 1, 26, '#6b6b70'); R(c, 121, 1, 12, 8, RED); fist(c, 125, 1, '#ffffff');
    // red sign (Arabic name is laid over it as text by offices.js), French name underneath
    R(c, 18, 4, 104, 14, RED); R(c, 18, 4, 104, 1, '#e0444a'); R(c, 18, 17, 104, 1, REDD);
    for (let dy = -5; dy <= 5; dy++) { const h = Math.floor(Math.sqrt(30 - dy * dy)); R(c, 29 - h, 11 + dy, h * 2 + 1, 1, '#ffffff'); }
    fist(c, 27, 7, RED);
    R(c, 18, 19, 104, 7, WHITE); R(c, 18, 25, 104, 1, WHITED);
    const fr = 'PARTI DES TRAVAILLEURS';
    text(c, fr, 70 - Math.floor(textW(fr) / 2), 20, RED);
    // white Tunis facade with a parapet
    R(c, 2, 28, 136, 76, WHITE); R(c, 0, 26, 140, 3, '#ffffff'); R(c, 0, 29, 140, 1, WHITED);
    for (let x = 4; x < 136; x += 11) R(c, x, 30, 1, 74, '#ece8dc');
    // upper windows: blue shutters and a blue iron balcony
    for (const wx of [12, 58, 104]) {
      R(c, wx, 33, 24, 16, '#2a2a30'); R(c, wx + 2, 35, 20, 14, o.night ? '#f6d77a' : '#8fb3d1');
      R(c, wx - 4, 33, 4, 16, BLUE); R(c, wx + 24, 33, 4, 16, BLUE);
      for (let y = 35; y < 49; y += 3) { R(c, wx - 4, y, 4, 1, BLUED); R(c, wx + 24, y, 4, 1, BLUED); }
      R(c, wx - 2, 49, 28, 2, BLUED); for (let x = wx - 1; x < wx + 26; x += 3) R(c, x, 45, 1, 4, BLUE); R(c, wx - 2, 44, 28, 1, BLUE);
    }
    // banner: TRAVAIL, LIBERTE, DIGNITE (choghl, horria, karama)
    const ban = 'TRAVAIL, LIBERTE, DIGNITE';
    R(c, 10, 54, 120, 9, RED); R(c, 10, 54, 120, 1, '#e0444a'); R(c, 10, 62, 120, 1, REDD);
    text(c, ban, 70 - Math.floor(textW(ban) / 2), 56, '#ffffff');
    // ground floor: arched blue door with studs, two windows with posters
    R(c, 57, 68, 26, 36, '#e9e3d4'); R(c, 61, 70, 18, 34, BLUE); R(c, 63, 68, 14, 2, BLUE); R(c, 65, 67, 10, 1, BLUE);
    R(c, 61, 70, 18, 1, BLUED); R(c, 70, 72, 1, 32, BLUED);
    for (let y = 74; y < 102; y += 5) for (let x = 63; x < 78; x += 4) D(c, [x, y], '#10283f');
    R(c, 63, 72, 5, 5, BLUED); R(c, 72, 72, 5, 5, BLUED); D(c, [68, 88, 72, 88], '#e2c062');
    const glass = o.night ? '#e8c56a' : '#8fb3d1';
    for (const wx of [10, 92]) { R(c, wx, 70, 38, 26, '#2a2a30'); R(c, wx + 2, 72, 34, 22, glass); for (let x = wx + 2; x < wx + 36; x += 5) R(c, x, 72, 1, 22, BLUED); R(c, wx + 2, 82, 34, 1, BLUED); }
    R(c, 14, 74, 16, 18, RED); fist(c, 19, 77, '#ffffff'); text(c, '1986', 14, 86, '#ffffff');
    R(c, 96, 74, 28, 16, '#ffffff'); text(c, 'ECHAAB', 98, 76, RED); text(c, 'YOURID', 98, 83, '#17171b');
    R(c, 0, 102, 140, 2, '#9a958a');
    if (o.snow) {
      R(c, 0, 24, 140, 3, '#eef4fb'); R(c, 18, 2, 104, 2, '#eef4fb');
      for (const wx of [12, 58, 104]) R(c, wx - 4, 32, 32, 1, '#eef4fb');
      R(c, 10, 53, 120, 1, '#eef4fb'); R(c, 57, 66, 26, 1, '#eef4fb');
    }
  }

  // ---------- outfits ----------
  const add = (k, o) => { OUTFITS[k] = Object.assign({ pants: '#2a2c33', pantsShade: '#1e2025', shoes: '#141416', shoesShade: '#2c2c30' }, o); };
  const openShirt = (jacket) => function (c, g) {
    const y = g.ty;
    R(c, 21, y, 7, 11, '#f4f2ee'); D(c, [24, y + 1], '#d8d4cc'); R(c, 23, y, 3, 2, CUR().skin);
    R(c, 19, y, 2, 7, jacket); R(c, 28, y, 2, 7, jacket);
    D(c, [22, y + 6, 22, y + 9], '#cfcac0');
  };
  const CUR = () => window.Art.cur();
  add('pt_grey', { label: 'Grey suit, open collar', top: '#5a5d66', topShade: '#474a52', sleeve: '#5a5d66', sleeveShade: '#474a52', pants: '#4a4d55', pantsShade: '#3c3f46', detail: openShirt('#4a4d55') });
  add('pt_dark', { label: 'Dark suit, open collar', top: '#22252c', topShade: '#181a20', sleeve: '#22252c', sleeveShade: '#181a20', pants: '#22252c', pantsShade: '#181a20', detail: openShirt('#30343c') });
  add('pt_robe', {
    label: "Lawyer's robe", top: '#141417', topShade: '#0b0b0d', sleeve: '#141417', sleeveShade: '#0b0b0d', robe: '#141417', robeShade: '#26262c',
    detail(c, g) { const y = g.ty; R(c, 22, y, 5, 3, '#f4f2ee'); R(c, 23, y + 3, 1, 4, '#f4f2ee'); R(c, 25, y + 3, 1, 4, '#f4f2ee'); R(c, 15, y + 1, 3, 10, '#26262c'); R(c, 31, y + 1, 2, 10, '#26262c'); },
  });
  add('pt_sweater', {
    label: '80s sweater', top: '#7a5a3a', topShade: '#634830', sleeve: '#7a5a3a', sleeveShade: '#634830', pants: '#3a3f52', pantsShade: '#2e3242',
    detail(c, g) { const y = g.ty; R(c, 21, y, 7, 2, '#e8e2d2'); D(c, [21, y + 2, 27, y + 2], '#e8e2d2'); for (let x = 16; x < 32; x += 3) D(c, [x, y + 5, x + 1, y + 6], '#8a6a48'); R(c, 15, y + 10, 18, 1, '#634830'); },
  });

  const PEOPLE = [
    {
      id: 'hamma', name: 'Hamma Hammami', role: "Founder and spokesperson of the Workers' Party (PCOT, 1986).", outfit: 'pt_grey',
      look: man(SKIN('#d8aa88', '#bf8f6e', '#e8c0a0', '#9c6c50'), { hairStyle: 'swept', hair: '#bdb8b0', hairHi: '#dedad4', brow: '#6a645c', beardStyle: 'stache', stache: '#a8a29a', beardHi: '#cfcac2', iris: '#3a2a1c' }),
    },
    {
      id: 'radhia', name: 'Radhia Nasraoui', role: 'Human rights lawyer. Defended political prisoners for decades.', outfit: 'pt_robe',
      look: woman(SKIN('#dcae8c', '#c39272', '#ecc4a4', '#a07052'), { hairStyle: 'bob', hair: '#2a2220', hairHi: '#4a3e38', lashes: false, iris: '#3a2a1c', lip: '#b06058' }),
    },
    {
      id: 'nabil', name: 'Nabil Barakati', role: 'PCOT activist and teacher. Died under torture in 1987.', outfit: 'pt_sweater',
      look: man(SKIN('#cc9470', '#b07a58', '#dca684', '#8c5a3e'), { hairStyle: 'curly', hair: '#1a1210', hairHi: '#3a2a22', beardStyle: 'stache', stache: '#1a1210', beardHi: '#2e2018' }),
    },
    {
      id: 'chokri', name: 'Chokri Belaïd', role: 'Leader of Watad and the Front Populaire. Assassinated in 2013.', outfit: 'pt_dark',
      look: man(SKIN('#d4a282', '#ba8866', '#e4b898', '#986848'), { hairStyle: 'bald', hair: '#2a2420', hairHi: '#5a524c', beardStyle: 'stache', stache: '#141010', beardHi: '#2a2220' }),
    },
  ];
  const SLOGANS = ['Choghl, horria, karama wataniya!', 'Echaab yourid!', 'Vive la lutte des travailleurs!', 'Le pain, la liberté, la dignité.'];

  N.offices.register({
    id: 'pt', name: "Workers' Party", W: BW, H: BH, draw: drawOffice, people: PEOPLE, slogans: SLOGANS, spacing: 60,
    labels: [{ text: 'حزب العمال', x: 36, y: 4, w: 86, h: 14, size: 19, color: '#ffffff' }],
    lines: ["Hizb el 3omel. The Workers' Party, Tunis.", 'Choghl, horria, karama wataniya.', 'Respect to everyone who stood up for this country.'],
    call: 'Choghl! Horria!', reply: 'Karama wataniya!',
  });
})();
