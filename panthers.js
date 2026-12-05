// panthers.js: the Black Panther Party office, with well-known Panthers out front (registered with offices.js).
(function () {
  'use strict';
  const N = window.Nadhem, { R, D, OUTFITS } = window.Art;
  const { text, textW } = N.officeArt;
  const { SKIN, man } = N.officeLooks;
  const woman = (skin, extra) => N.officeLooks.woman(skin, Object.assign({ earringStyle: 'goldhoop' }, extra || {}));
  const BW = 140, BH = 104;

  // leaping panther silhouette, 16x9
  const PANTHER = [
    '............##..',
    '..........#####.',
    '.#.......######.',
    '#.#####..#####..',
    '.###########....',
    '..###########...',
    '..###.....###...',
    '.##........##...',
    '##..........##..',
  ];
  function panther(c, x, y, col) { PANTHER.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') R(c, x + i, y + j, 1, 1, col); }); }

  // ---------- the building (140x104): rooftop sign, banner floor, storefront ----------
  function drawHQ(c, o) {
    c.imageSmoothingEnabled = false;
    const wall = '#3a3236', wallD = '#2c2629', trim = '#151316';
    // rooftop sign on two posts
    R(c, 20, 14, 2, 6, trim); R(c, 118, 14, 2, 6, trim);
    R(c, 4, 1, 132, 15, '#0f0f12'); R(c, 4, 1, 132, 1, '#2e2e34'); R(c, 4, 15, 132, 1, '#000');
    for (let dy = -6; dy <= 6; dy++) { const h = Math.floor(11 * Math.sqrt(1 - (dy * dy) / 42.5)); R(c, 18 - h, 8 + dy, h * 2 + 1, 1, '#4f8fd6'); }
    panther(c, 10, 4, '#0f0f12');
    const title = 'BLACK PANTHER PARTY';
    text(c, title, 32 + Math.floor((102 - textW(title)) / 2), 6, '#f4f1ea');
    // body + brick texture
    R(c, 2, 22, 136, 82, wall);
    for (let y = 24; y < 102; y += 4) for (let x = 4 + (y % 8 ? 0 : 4); x < 136; x += 8) R(c, x, y, 5, 1, wallD);
    R(c, 0, 20, 140, 3, trim); R(c, 0, 19, 140, 1, '#4a4246');
    // upper floor windows
    for (const wx of [10, 40, 86, 116]) { R(c, wx, 26, 14, 12, trim); R(c, wx + 1, 27, 12, 10, o.night ? '#f6d77a' : '#8fb3d1'); R(c, wx + 7, 27, 1, 10, trim); R(c, wx + 1, 31, 12, 1, trim); }
    R(c, 62, 27, 16, 10, '#c8312f'); R(c, 63, 28, 14, 8, '#d9433f'); R(c, 69, 29, 3, 5, '#0f0f12'); R(c, 68, 28, 5, 2, '#0f0f12');   // fist flag
    // banner: ALL POWER TO THE PEOPLE
    const ban = 'ALL POWER TO THE PEOPLE';
    R(c, 10, 41, 120, 9, '#f1e7c9'); R(c, 10, 41, 120, 1, '#ffffff'); R(c, 10, 49, 120, 1, '#c9bc98');
    D(c, [9, 42, 9, 48, 130, 42, 130, 48], '#c9bc98');
    text(c, ban, 70 - Math.floor(textW(ban) / 2), 43, '#c8312f');
    // storefront
    R(c, 4, 54, 132, 50, '#241f22'); R(c, 4, 53, 132, 1, '#4f8fd6');
    const glass = o.night ? '#e8c56a' : '#8fb3d1';
    R(c, 7, 57, 52, 34, glass); R(c, 81, 57, 52, 34, glass); R(c, 7, 57, 52, 1, '#c8dcec'); R(c, 81, 57, 52, 1, '#c8dcec');
    // posters in the windows
    R(c, 10, 60, 22, 26, '#f1e7c9'); text(c, 'FREE', 13, 62, '#c8312f'); text(c, 'FOOD', 13, 68, '#0f0f12'); R(c, 14, 76, 12, 6, '#ffffff'); R(c, 13, 81, 14, 1, '#c9a36b');
    R(c, 35, 60, 21, 26, '#0f0f12'); panther(c, 37, 64, '#4f8fd6'); text(c, 'ALL', 40, 76, '#f4f1ea');
    R(c, 84, 60, 46, 14, '#f1e7c9'); text(c, 'BREAKFAST', 89, 62, '#0f0f12'); text(c, 'FOR KIDS', 91, 68, '#c8312f');
    R(c, 84, 76, 21, 12, '#c8312f'); text(c, 'SERVE', 84, 79, '#f4f1ea');
    // door
    R(c, 61, 56, 18, 48, trim); R(c, 63, 58, 14, 46, '#5a2b22'); R(c, 65, 60, 10, 14, '#8fb3d1'); D(c, [74, 80], '#e2c062');
    R(c, 0, 102, 140, 2, '#55505a');
    if (o.snow) {
      R(c, 4, 0, 132, 2, '#eef4fb'); for (let x = 6; x < 134; x += 6) R(c, x, -1 + 0, 3, 1, '#ffffff');
      R(c, 0, 17, 140, 3, '#eef4fb'); for (let x = 3; x < 138; x += 9) R(c, x, 20, 1, 2 + (x % 3), '#d8e6f4');
      for (const wx of [10, 40, 86, 116]) R(c, wx, 25, 14, 1, '#eef4fb');
      R(c, 10, 40, 120, 1, '#eef4fb'); R(c, 4, 52, 132, 1, '#eef4fb');
    }
  }

  // ---------- outfits ----------
  const beret = (c, g) => { const y = g.hy; R(c, 15, y + 9, 18, 4, '#0d0d0f'); R(c, 17, y + 7, 15, 2, '#0d0d0f'); R(c, 29, y + 8, 5, 3, '#0d0d0f'); R(c, 15, y + 12, 18, 1, '#1d1d22'); D(c, [24, y + 6], '#0d0d0f'); };
  const leather = (inner) => function (c, g) {
    const y = g.ty;
    R(c, 21, y, 7, 11, inner); if (inner === '#0d0d0f') R(c, 21, y - 2, 7, 3, '#0d0d0f');
    R(c, 18, y, 3, 6, '#2a2a30'); R(c, 28, y, 3, 6, '#2a2a30');                 // lapels
    D(c, [17, y + 3, 31, y + 4, 19, y + 8, 30, y + 9], '#34343c');               // shine
    R(c, 15, y + 10, 18, 1, '#0a0a0c');
  };
  const add = (k, o) => { OUTFITS[k] = Object.assign({ pants: '#141417', pantsShade: '#0b0b0d', shoes: '#0b0b0d', shoesShade: '#26262c' }, o); };
  add('bpp_blue', { label: 'Leather + blue shirt', top: '#18181b', topShade: '#0e0e10', sleeve: '#18181b', sleeveShade: '#0e0e10', detail: leather('#9cc3e6'), hat: beret });
  add('bpp_turtle', { label: 'Leather + turtleneck', top: '#18181b', topShade: '#0e0e10', sleeve: '#18181b', sleeveShade: '#0e0e10', detail: leather('#0d0d0f'), hat: beret });
  add('bpp_brown', { label: 'Brown leather', top: '#5a3a24', topShade: '#462d1c', sleeve: '#5a3a24', sleeveShade: '#462d1c', detail: leather('#0d0d0f') });
  add('bpp_her', { label: 'Leather jacket', top: '#18181b', topShade: '#0e0e10', sleeve: '#18181b', sleeveShade: '#0e0e10', detail: leather('#0d0d0f') });
  add('bpp_herblue', { label: 'Leather + blue shirt', top: '#18181b', topShade: '#0e0e10', sleeve: '#18181b', sleeveShade: '#0e0e10', detail: leather('#9cc3e6') });
  add('bpp_olive', { label: 'Field jacket', top: '#4a5236', topShade: '#3a4129', sleeve: '#4a5236', sleeveShade: '#3a4129', pants: '#1d1d22', detail(c, g) { const y = g.ty; R(c, 21, y, 7, 11, '#0d0d0f'); R(c, 21, y - 2, 7, 3, '#0d0d0f'); R(c, 16, y + 4, 4, 3, '#3a4129'); R(c, 29, y + 4, 4, 3, '#3a4129'); } });

  const PEOPLE = [
    { id: 'huey', name: 'Huey P. Newton', role: 'Co-founder, Minister of Defense. Oakland, 1966.', outfit: 'bpp_blue', look: man(SKIN('#9a6a48', '#7e5438', '#b08060', '#5e3a26')) },
    { id: 'bobby', name: 'Bobby Seale', role: 'Co-founder and Chairman. Oakland, 1966.', outfit: 'bpp_turtle', look: man(SKIN('#7a4e34', '#623c26', '#8e6044', '#4a2c1c'), { beardStyle: 'full', beard: '#141010', beardHi: '#2a2220', stache: '#0d0b0b', beardGrey: '#2a2220' }) },
    { id: 'kathleen', name: 'Kathleen Cleaver', role: 'Communications Secretary.', outfit: 'bpp_her', look: woman(SKIN('#b07a55', '#956242', '#c48e68', '#72482e'), { glassesOn: true, glassesStyle: 'shades' }) },
    { id: 'fred', name: 'Fred Hampton', role: 'Chairman of the Illinois chapter.', outfit: 'bpp_brown', look: man(SKIN('#6a4430', '#543422', '#7e5640', '#3e2618')) },
    { id: 'elaine', name: 'Elaine Brown', role: 'Chairwoman of the Party, 1974 to 1977.', outfit: 'bpp_herblue', look: woman(SKIN('#8a5a3c', '#70462c', '#9e6e50', '#523220')) },
    { id: 'assata', name: 'Assata Shakur', role: 'Member, Harlem chapter.', outfit: 'bpp_olive', look: woman(SKIN('#6e4630', '#583620', '#82583e', '#40281a')) },
  ];
  const SLOGANS = ['All power to the people!', 'Power to the people.', 'Serve the people, body and soul.', 'Free breakfast for children. Every morning.', 'Free clinics. Free food. Free minds.', 'Read the Ten-Point Program.'];
  const OWN = { fred: ['I am a revolutionary!'] };

  N.offices.register({
    id: 'bpp', name: 'Black Panther Party', W: BW, H: BH, draw: drawHQ, people: PEOPLE, slogans: SLOGANS, own: OWN,
    lines: ['Black Panther Party. Oakland, 1966.', 'Free breakfast, free clinics, power to the people.', 'Respect. They fed thousands of kids every morning.'],
    call: 'Power to the people!', reply: 'All power to the people!',
  });
})();
