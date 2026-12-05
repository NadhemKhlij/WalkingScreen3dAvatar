// aura.js: daily aura score, all-time total, levels, streak and badges (with pixel pop-ups).
// Levels are just for show: nothing gets unlocked.
(function () {
  'use strict';
  const N = window.Nadhem, K = window.kimbo, L = window.LINES;

  const TITLES = ['NPC', 'Side quest', 'Rookie', 'Locked in', 'Main character', 'Aura farmer', 'Him', 'Lowkey legend', 'Final boss', 'Nadhem certified'];
  const MY_OUTFITS = ['fleece', 'tracksuit', 'suit', 'knitpolo', 'retro', 'hoodie', 'gym', 'pajamas', 'jebba', 'jersey', 'winter', 'raincoat', 'beach'];
  const BUDDIES = ['cousin', 'friend', 'delivery', 'zitouna', 'dog', 'pigeon', 'robot'];

  const DAILY = [
    { id: 'locked1', icon: '⏱️', name: 'Locked in 1 hour', desc: '60 active minutes today' },
    { id: 'locked2', icon: '🔒', name: 'Locked in 2 hours', desc: '120 active minutes today' },
    { id: 'focusW', icon: '🎯', name: 'Focus mode W', desc: 'Finish a focus session' },
    { id: 'triple', icon: '🔥', name: 'Triple lock-in', desc: '3 focus sessions in a day' },
    { id: 'hydrated', icon: '💧', name: 'Hydrated king', desc: 'Drink water 3 times' },
    { id: 'early', icon: '🌅', name: 'Early bird', desc: 'Active before 7am' },
    { id: 'owl', icon: '🦉', name: 'Night owl', desc: 'Active between 1 and 4am' },
    { id: 'social', icon: '🦋', name: 'Social butterfly', desc: '3 buddy visits today' },
    { id: 'jokes5', icon: '🥁', name: 'Survived 5 bad jokes', desc: 'Hear 5 jokes today' },
    { id: 'chef', icon: '👨‍🍳', name: 'Personal chef', desc: 'Feed him until he is full' },
    { id: 'catcher', icon: '☕', name: 'Coffee catcher', desc: 'Score 15+ in the coffee game' },
  ];
  const ALL = [
    { id: 'streak3', icon: '📅', name: '3 day streak', goal: 3, of: (d) => d.streak.count },
    { id: 'streak7', icon: '🗓️', name: '7 day streak', goal: 7, of: (d) => d.streak.count },
    { id: 'streak30', icon: '🏆', name: '30 day streak', goal: 30, of: (d) => d.streak.count },
    { id: 'todo', icon: '✅', name: 'To-do slayer', desc: 'Clear 5 signs', goal: 5, of: (d) => d.c.todo },
    { id: 'whisperer', icon: '👆', name: 'Nadhem whisperer', desc: '100 clicks', goal: 100, of: (d) => d.c.clicks },
    { id: 'fit', icon: '👔', name: 'Fit check', desc: 'Wear every outfit', goal: MY_OUTFITS.length, of: (d) => d.c.outfits.length },
    { id: 'squad', icon: '👥', name: 'Full squad', desc: 'Meet every buddy', goal: BUDDIES.length, of: (d) => d.c.buddies.length },
    { id: 'caffeine', icon: '☕', name: 'Caffeine addict', desc: '100 coffees caught', goal: 100, of: (d) => d.c.coffees },
    { id: 'jokes', icon: '😂', name: 'Joke enjoyer', desc: '25 jokes', goal: 25, of: (d) => d.c.jokes },
    { id: 'weekend', icon: '🛋️', name: 'Weekend warrior', desc: 'An hour on Saturday or Sunday', goal: 1, of: (d) => d.c.weekend },
    { id: 'hydration', icon: '🚰', name: 'Hydration streak', desc: 'Hydrated 5 days in a row', goal: 5, of: (d) => d.hyd.count },
    { id: 'grass', icon: '🌱', name: 'Touched grass', desc: '10 min break after 2h locked in', goal: 1, of: (d) => d.c.grass },
    { id: 'frosty', icon: '⛄', name: 'Frosty architect', desc: '3 snowmen', goal: 3, of: (d) => d.c.snowmen },
    { id: 'plow', icon: '🚜', name: 'Survived the plow', goal: 1, of: (d) => d.c.plow },
    { id: 'splash', icon: '💦', name: 'Splash zone', desc: '10 puddle jumps', goal: 10, of: (d) => d.c.puddles },
    { id: 'storm', icon: '⚡', name: 'Storm chaser', desc: '5 lightning strikes', goal: 5, of: (d) => d.c.lightning },
    { id: 'sand', icon: '🏰', name: 'Sand architect', desc: '3 sandcastles', goal: 3, of: (d) => d.c.sandcastles },
    { id: 'bum', icon: '🏖️', name: 'Beach bum', desc: 'He tans on the towel', goal: 1, of: (d) => d.c.tan },
  ];
  const SECRET = [
    { id: 'rage', icon: '😤', name: 'Rage clicker', desc: '10 clicks in 8 seconds' },
    { id: 'letsleep', icon: '😴', name: 'Let him sleep', desc: 'Wake him 20 times', goal: 20, of: (d) => d.c.wakes },
    { id: 'frenzy', icon: '🤢', name: 'Feeding frenzy', desc: 'Feed him when he is full' },
    { id: 'kaiju', icon: '🦖', name: 'Kaiju', desc: 'Wreck a sandcastle with the beach ball' },
  ];

  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const dayBefore = (s) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); };

  const fresh = () => ({
    day: today(), today: 0, total: 0, history: {}, active: 0, run: 0, idleRun: 0,
    daily: {}, dc: { jokes: 0, buddies: 0, focus: 0, water: 0 },
    streak: { count: 0, last: '' }, hyd: { count: 0, last: '' },
    all: {}, seen: {},
    c: { clicks: 0, todo: 0, jokes: 0, coffees: 0, snowmen: 0, plow: 0, puddles: 0, lightning: 0, sandcastles: 0, tan: 0, wakes: 0, weekend: 0, grass: 0, outfits: [], buddies: [] },
    level: 1, newBadge: false,
  });
  let d = Object.assign(fresh(), N.load('aura', {}));
  d.c = Object.assign(fresh().c, d.c || {});
  const persist = () => N.save('aura', d);

  function rollDay() {
    const t = today();
    if (d.day === t) return;
    d.history[d.day] = d.today;
    const keys = Object.keys(d.history).sort(); while (keys.length > 30) delete d.history[keys.shift()];
    d.day = t; d.today = 0; d.active = 0; d.daily = {}; d.dc = { jokes: 0, buddies: 0, focus: 0, water: 0 };
    persist();
  }

  // ---------- levels ----------
  const levelFor = (total) => { let n = 1; while (200 * (n + 1) * n <= total) n++; return n; };
  const titleFor = (n) => TITLES[Math.min(n, TITLES.length) - 1];
  const needFor = (n) => 200 * n * (n - 1);

  function add(n, reason) {
    rollDay();
    n = Math.round(n);
    d.today += n; d.total += n;
    const lv = levelFor(d.total);
    if (lv > d.level) {
      d.level = lv;
      const title = titleFor(lv);
      popup('⭐', 'Level ' + lv + ': ' + title, 'All-time aura ' + d.total);
      N.say(N.pick('level', L.level).replace('{title}', title));
      N.setState('dance', 4000);
    }
    persist();
    N.emit('aura', d);
  }

  // ---------- badges ----------
  function award(id, kind) {
    rollDay();
    if (kind === 'daily') { if (d.daily[id]) return; d.daily[id] = true; }
    else { if (d.all[id]) return; d.all[id] = Date.now(); }
    const def = [...DAILY, ...ALL, ...SECRET].find((b) => b.id === id);
    d.newBadge = true;
    persist();
    if (def) popup(def.icon, def.name, kind === 'daily' ? 'Daily badge' : kind === 'secret' ? 'Secret badge!' : 'Badge unlocked');
    add(kind === 'daily' ? 50 : 150, 'badge');
    N.emit('badge', id);
  }
  function checkAll() {
    for (const b of ALL) if (!d.all[b.id] && b.of(d) >= b.goal) award(b.id, 'all');
    for (const b of SECRET) if (b.of && !d.all[b.id] && b.of(d) >= b.goal) award(b.id, 'secret');
  }

  // ---------- pop-ups: queued so two never overlap ----------
  const queue = []; let showing = false;
  function popup(icon, title, sub) {
    if (N.S.settings.aura === false) return;
    queue.push({ icon, title, sub }); if (!showing) nextPopup();
  }
  function nextPopup() {
    const p = queue.shift(); if (!p) { showing = false; return; }
    showing = true;
    const el = document.createElement('div'); el.className = 'popup';
    el.innerHTML = '<div class="pi"></div><div><div class="pt"></div><div class="ps"></div></div>';
    el.querySelector('.pi').textContent = p.icon; el.querySelector('.pt').textContent = p.title; el.querySelector('.ps').textContent = p.sub;
    document.body.appendChild(el);
    N.jingle();
    const a = el.animate([{ transform: 'translate(-50%,-140%)' }, { transform: 'translate(-50%,0)', offset: 0.12 }, { transform: 'translate(-50%,0)', offset: 0.88 }, { transform: 'translate(-50%,-140%)' }], { duration: 3600, easing: 'steps(24)' });
    a.onfinish = () => { el.remove(); setTimeout(nextPopup, 250); };
  }
  N.popup = popup;

  // ---------- active time (powerMonitor idle time), streak, time badges ----------
  async function minute() {
    setTimeout(minute, 60000);
    rollDay();
    let idle = 0; try { idle = await K.invoke('get-idle'); } catch {}
    const h = new Date().getHours(), dow = new Date().getDay();
    if (idle < 60) {
      d.active++; d.run++; d.idleRun = 0;
      add(2, 'active');
      if (d.active >= 60) award('locked1', 'daily');
      if (d.active >= 120) award('locked2', 'daily');
      if (h >= 4 && h < 7) award('early', 'daily');
      if (h >= 1 && h < 4) award('owl', 'daily');
      if ((dow === 0 || dow === 6) && d.active >= 60) { d.c.weekend = 1; }
      if (d.active >= 15 && d.streak.last !== d.day) {
        d.streak.count = d.streak.last === dayBefore(d.day) ? d.streak.count + 1 : 1;
        d.streak.last = d.day;
      }
      N.activeMinute && N.activeMinute(d.active);
    } else {
      d.idleRun++;
      if (d.idleRun >= 10) { if (d.run >= 120) d.c.grass = 1; d.run = 0; }
    }
    persist(); checkAll();
  }

  // ---------- events from the rest of the app ----------
  const A = N.aura = {
    add, award, popup,
    get data() { rollDay(); return d; },
    DAILY, ALL, SECRET, TITLES, MY_OUTFITS, BUDDIES,
    level: () => ({ n: d.level, title: titleFor(d.level), from: needFor(d.level), to: needFor(d.level + 1), total: d.total }),
    joke() { d.dc.jokes++; d.c.jokes++; add(15, 'joke'); if (d.dc.jokes >= 5) award('jokes5', 'daily'); checkAll(); },
    water() { d.dc.water++; add(20, 'water'); if (d.dc.water >= 3) { award('hydrated', 'daily'); if (d.hyd.last !== d.day) { d.hyd.count = d.hyd.last === dayBefore(d.day) ? d.hyd.count + 1 : 1; d.hyd.last = d.day; } } checkAll(); },
    focus() { d.dc.focus++; add(150, 'focus'); award('focusW', 'daily'); if (d.dc.focus >= 3) award('triple', 'daily'); },
    woke() { d.c.wakes++; checkAll(); },
    wore(o) { if (MY_OUTFITS.includes(o) && !d.c.outfits.includes(o)) { d.c.outfits.push(o); persist(); checkAll(); } },
    click(inWindow) { d.c.clicks++; if (inWindow >= 10) award('rage', 'secret'); persist(); checkAll(); },
    todoDone() { d.c.todo++; add(50, 'todo'); checkAll(); },
    met(id) { d.dc.buddies++; add(30, 'buddy'); if (!d.c.buddies.includes(id)) d.c.buddies.push(id); if (d.dc.buddies >= 3) award('social', 'daily'); checkAll(); },
    fed(full) { add(20, 'feed'); if (full) award('chef', 'daily'); },
    frenzy() { award('frenzy', 'secret'); },
    game(score, caught) { d.c.coffees += caught; add(score * 5, 'game'); if (score >= 15) award('catcher', 'daily'); checkAll(); },
    count(name, n = 1) { d.c[name] = (d.c[name] || 0) + n; add(25, name); checkAll(); },
    seenBadges() { d.newBadge = false; persist(); },
  };
  rollDay();
  setTimeout(minute, 60000);
})();
