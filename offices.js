// offices.js: a party office at the right end of the floor, with its icons standing out front.
// panthers.js and workers.js register one each; by default both stand side by side (settings.office:
// both | auto (one, switching every hour) | bpp | pt | off). Click someone for who they are; now and then Nadhem walks over and raises a fist.
(function () {
  'use strict';
  const N = window.Nadhem, S = N.S, { R } = window.Art;
  const SC = 2;

  // ---------- shared pixel helpers: a tiny 3x5 font for signs ----------
  const FONT = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
    F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
    K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
    P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
    Z: '111001010100111', '!': '010010010000010', '-': '000000111000000', '.': '000000000000010', ' ': '000000000000000',
    ',': '000000000010100',
  };
  function text(c, str, x, y, col) {
    for (const ch of str.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '')) {
      const g = FONT[ch] || FONT[' '];
      for (let i = 0; i < 15; i++) if (g[i] === '1') R(c, x + (i % 3), y + Math.floor(i / 3), 1, 1, col);
      x += 4;
    }
  }
  const textW = (str) => str.length * 4 - 1;
  N.officeArt = { text, textW };

  // shared look helpers for the icons
  const SKIN = (a, b, c2, d) => ({ skin: a, skinShade: b, skinLight: c2, skinDark: d });
  const man = (skin, extra) => Object.assign({ beardStyle: 'none', earringOn: false, hairStyle: 'short', hair: '#111', hairHi: '#2a2422', brow: '#141010', iris: '#2a1a10', lip: '#7a4636', mouth: '#3a1a14' }, skin, extra || {});
  const woman = (skin, extra) => Object.assign({ beardStyle: 'none', earringOn: false, hairStyle: 'afro', hair: '#151010', hairHi: '#2c2220', brow: '#141010', browStyle: 'thin', lashes: true, iris: '#2a1a10', lip: '#9a4a46', mouth: '#3a1a14' }, skin, extra || {});
  N.officeLooks = { SKIN, man, woman };

  // ---------- registry ----------
  // settings.office: both (default, all side by side) | auto (one per hour) | bpp | pt | off
  const offices = {};
  let shown = [];
  const GAP = 30;
  function wanted() {
    const s = S.settings.office || (S.settings.showHQ === false ? 'off' : 'both');
    const ids = Object.keys(offices);
    if (s === 'off' || !ids.length) return [];
    if (s === 'both') return ids;
    if (s === 'auto') return [ids[Math.floor(Date.now() / 3600e3) % ids.length]];   // a different one each hour
    return offices[s] ? [s] : [];
  }

  function register(cfg) {
    const o = Object.assign({ slogans: [], own: {}, lines: [], spacing: 52 }, cfg);
    o.el = document.createElement('canvas'); o.el.className = 'hq'; o.el.width = o.W; o.el.height = o.H;
    o.el.style.width = o.W * SC + 'px'; o.el.style.height = o.H * SC + 'px'; o.el.style.display = 'none';
    document.body.appendChild(o.el);
    o.ctx = o.el.getContext('2d'); o.key = '';
    o.labels = (o.labels || []).map((l) => {
      const d = document.createElement('div'); d.className = 'hq-label'; d.textContent = l.text; d.dir = 'auto';
      d.style.cssText = `width:${l.w * SC}px;height:${l.h * SC}px;line-height:${l.h * SC}px;font-size:${l.size || 16}px;color:${l.color || '#fff'};display:none`;
      document.body.appendChild(d);
      return Object.assign({ el: d }, l);
    });
    o.crew = o.people.map((p, i) => {
      const el = document.createElement('canvas'); el.className = 'panther'; el.width = 48; el.height = 54;
      el.style.width = '96px'; el.style.height = '108px'; el.style.display = 'none';
      document.body.appendChild(el);
      const m = { p, i, el, ctx: el.getContext('2d'), pose: 'stand', until: 0, blinkUntil: 0, nextBlink: performance.now() + Math.random() * 4000, key: '', x: 0, bubble: null, o };
      el.addEventListener('click', () => sayAs(m, `${p.name}\n${p.role}`, 4200));
      return m;
    });
    o.el.addEventListener('click', () => N.say(N.pick('hq-' + o.id, o.lines)));
    offices[o.id] = o;
    N.wake();
    return o;
  }

  // each office gets a slot wide enough for the building and its crew; slots line up from the right edge
  const crewSpan = (o) => (o.crew.length - 1) * o.spacing + 52;
  function layout() {
    let right = (S.geo.workRight || S.geo.width) - 14;
    for (const id of shown.slice().reverse()) {
      const o = offices[id], slot = Math.max(o.W * SC, crewSpan(o));
      o.cx = right - slot / 2; o.left = right - slot; right -= slot + GAP;
    }
  }
  function rect(o) { const w = o.W * SC; return { x: Math.round(o.cx - w / 2), y: S.geo.floorY - o.H * SC, w, h: o.H * SC }; }
  function personX(m) { const o = m.o; return o.cx - crewSpan(o) / 2 - 22 + m.i * o.spacing; }
  function personRect(m) { return { x: m.x + 22, y: S.geo.floorY - N.ground(m.x + 48) - 100, w: 52, h: 96 }; }
  function sayAs(m, txt, hold) {
    if (!m.bubble) m.bubble = new N.Bubble(() => { const r = personRect(m); return { cx: r.x + r.w / 2, top: r.y + 12 }; }, 'p-' + m.p.id);
    N.want('office', 60);
    return m.bubble.say(txt, { hold: hold || 2600 });
  }
  N.hitTargets.push(() => {
    const c = S.cursor; let best = null, bd = 1e9;
    for (const id of shown) {
      const o = offices[id], r0 = rect(o);
      if (!best || N.inR(c, r0)) best = best && !N.inR(c, r0) ? best : r0;
      for (const m of o.crew) { const r = personRect(m); const d = Math.abs(c.x - (r.x + r.w / 2)); if (d < bd && N.inR(c, r, 30)) { bd = d; best = r; } }
    }
    return best;
  });

  function show(o, vis) {
    o.el.style.display = vis ? '' : 'none';
    for (const m of o.crew) { m.el.style.display = vis ? '' : 'none'; if (!vis && m.bubble) m.bubble.hide(); }
    for (const l of o.labels) l.el.style.display = vis ? '' : 'none';
  }
  function render(now) {
    const want = wanted();
    if (want.join() !== shown.join()) {
      for (const id of shown) if (!want.includes(id)) show(offices[id], false);
      for (const id of want) if (!shown.includes(id)) { show(offices[id], true); offices[id].key = ''; }
      shown = want;
    }
    if (!shown.length) return;
    layout();
    const h = new Date().getHours();
    const st = { night: h >= 19 || h < 7, snow: N.scene && N.scene() === 'snow' };
    let talking = false;
    for (const id of shown) talking = renderOne(offices[id], st, now) || talking;
    if (!talking) N.want('office', null);
  }
  function renderOne(o, st, now) {
    const k = JSON.stringify(st);
    if (k !== o.key) { o.key = k; o.ctx.clearRect(0, 0, o.W, o.H); o.draw(o.ctx, st); }
    const r = rect(o);
    o.el.style.transform = `translate(${r.x}px, ${r.y}px)`;
    for (const l of o.labels) l.el.style.transform = `translate(${r.x + l.x * SC}px, ${r.y + l.y * SC}px)`;
    let talking = false;
    for (const m of o.crew) {
      if (now > m.nextBlink) { m.blinkUntil = now + 140; m.nextBlink = now + 2500 + Math.random() * 5000; }
      if (m.until && now > m.until) { m.pose = 'stand'; m.until = 0; }
      const talk = m.bubble && m.bubble.typing && Math.floor(now / 110) % 2 === 0;
      if (m.bubble && m.bubble.typing) talking = true;
      const key = [m.pose, now < m.blinkUntil, talk].join('|');
      if (key !== m.key) {
        m.key = key; m.ctx.clearRect(0, 0, 48, 54);
        Art.drawPerson(m.ctx, m.p.look, m.p.outfit, { name: m.pose, blink: now < m.blinkUntil, talk, smile: m.pose === 'fist' && !talk && m.p.smiles !== false });
      }
      m.x = personX(m);
      m.el.style.transform = `translate(${Math.round(m.x)}px, ${Math.round(S.geo.floorY - N.ground(m.x + 48) - 108)}px)`;
    }
    return talking;
  }
  N.addTicker((f, now) => render(now));

  // ---------- life: a fist now and then, a slogan now and then, Nadhem salutes ----------
  const all = () => shown.map((id) => offices[id]);
  const cur = () => { const a = all(); return a.length ? a[Math.floor(Math.random() * a.length)] : null; };
  function raise(m, ms) { m.pose = 'fist'; m.until = performance.now() + ms; N.wake(); }
  function idle() {
    setTimeout(idle, 5000 + Math.random() * 9000);
    const o = cur(); if (!o || S.settings.showChar === false) return;
    if (Math.random() < 0.35) raise(o.crew[Math.floor(Math.random() * o.crew.length)], 2200);
  }
  function chat() {
    setTimeout(chat, (2.5 + Math.random() * 4) * 60000);
    const o = cur(); if (!o || S.settings.chatty === 'quiet' || S.settings.officeChat === false || N.quiet()) return;
    const m = o.crew[Math.floor(Math.random() * o.crew.length)];
    const pool = (o.own[m.p.id] || []).concat(o.slogans);
    sayAs(m, pool[Math.floor(Math.random() * pool.length)]);
  }
  async function salute() {
    const o = cur(); if (!o || N.busyWithSomething()) return;
    const tok = ++S.seq;
    await N.goTo(Math.min(...all().map((x) => x.left)) - 110);   // stand left of the whole row
    if (tok !== S.seq) return;
    S.locked = true; N.setState('fist', 3000, true);
    await N.say(o.call, { hold: 1600 });
    all().flatMap((x) => x.crew).forEach((m, i) => setTimeout(() => raise(m, 2600), i * 120));   // everyone, both offices
    await sayAs(o.crew[Math.floor(Math.random() * o.crew.length)], o.reply, 1800);
    N.aura && N.aura.add(15, 'salute');
    N.unlock();
  }
  N.actions.salute = salute;
  N.on('start', () => {
    setTimeout(idle, 4000); setTimeout(chat, 90000);
    setInterval(() => { if (cur() && S.settings.autoSalute !== false && !N.quiet() && Math.random() < 0.5 && !N.me.shown && !N.busyWithSomething()) salute(); }, 9 * 60000);
  });
  window.kimbo.on('geometry', () => { for (const o of Object.values(offices)) o.key = ''; N.wake(); });
  N.offices = { register, list: offices, shown: () => shown.slice(), salute, rect: (id) => offices[id] && shown.includes(id) ? rect(offices[id]) : null };
})();
