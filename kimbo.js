// kimbo.js — Nadhem's brain: state machine, movement, talking, hit-testing, the frame scheduler.
(function () {
  'use strict';
  const K = window.kimbo; // bridge from preload.js (a browser stub is installed by index.html when testing)
  const SCALE = 2, CW = Art.W, CH = Art.H;          // 48x54 canvas shown at 2x
  const BODY = { x: 8 * SCALE, y: 6 * SCALE, w: 32 * SCALE, h: 48 * SCALE }; // clickable area inside the canvas

  // ---------- state ----------
  const S = {
    geo: { width: innerWidth, height: innerHeight, floorY: innerHeight - 48, workLeft: 0, workRight: innerWidth },
    settings: {},
    onBattery: false,
    x: 300, y: 0, vy: 0,                      // x = left edge of the canvas on screen, y = bottom offset above floor (0 = on floor)
    state: 'idle', stateUntil: 0, targetX: 300, dir: 1,
    frame: 0, frameAt: 0,
    blinkUntil: 0, nextBlink: 0,
    glasses: Math.random() < 0.4, nextGlasses: 0,
    smileUntil: 0,
    talking: false, mouthOpen: false,
    dragging: false, dragDX: 0, dragDY: 0, downAt: null,
    cursor: { x: -1, y: -1 },
    clickable: false,
    lastKey: '',
    nextChat: 0,
    outfit: 'tracksuit', lastOutfit: null,
  };

  // ---------- DOM ----------
  const root = document.getElementById('char');
  const canvas = document.getElementById('kimbo-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = CW; canvas.height = CH;
  canvas.style.width = CW * SCALE + 'px'; canvas.style.height = CH * SCALE + 'px';
  const bubble = document.getElementById('bubble');
  const bubbleText = bubble.querySelector('.text');

  // ---------- shuffled decks: no repeats, place saved in localStorage ----------
  function deck(name, list) {
    const key = 'deck:' + name;
    let st = null;
    try { st = JSON.parse(localStorage.getItem(key)); } catch {}
    if (!st || !Array.isArray(st.order) || st.order.length !== list.length) st = { order: [], i: 0, last: -1 };
    return {
      next() {
        if (st.i >= st.order.length) {
          const o = list.map((_, i) => i);
          for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
          if (o.length > 1 && o[0] === st.last) [o[0], o[1]] = [o[1], o[0]]; // never repeat the last one first
          st.order = o; st.i = 0;
        }
        const idx = st.order[st.i++];
        st.last = idx;
        try { localStorage.setItem(key, JSON.stringify(st)); } catch {}
        return list[idx];
      },
    };
  }
  const decks = {};
  function pick(name, list) { return (decks[name] || (decks[name] = deck(name, list))).next(); }

  // ---------- mood by time of day ----------
  function mood(d = new Date()) {
    const h = d.getHours();
    if (h >= 6 && h < 12) return 'sleepy';
    if (h >= 12 && h < 16) return 'hungry';
    if (h >= 16 && h < 22) return 'hyped';
    return 'tired';
  }
  function speedFor() { return { sleepy: 0.9, hungry: 1.1, hyped: 1.6, tired: 0.8 }[mood()] || 1.1; }

  // ---------- sounds: soft 8-bit blips ----------
  let audio = null;
  function blip(pitch) {
    if (!S.settings.sounds || !S.settings.voice) return;
    try {
      audio = audio || new AudioContext();
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'square'; o.frequency.value = pitch;
      g.gain.setValueAtTime(0.025, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.05);
      o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.06);
    } catch {}
  }

  // ---------- speech bubble ----------
  let typeTimer = null, hideTimer = null, bubbleRect = null;
  function say(text, opts = {}) {
    clearTimeout(typeTimer); clearTimeout(hideTimer);
    text = text.replace('{time}', new Date().toTimeString().slice(0, 5));
    bubbleText.textContent = '';
    bubble.classList.add('show');
    S.talking = true; busy.add('typing');
    let i = 0;
    const chars = [...text];
    const step = () => {
      i++;
      bubbleText.textContent = chars.slice(0, i).join('');
      placeBubble();
      if (i % 2 === 1 && chars[i - 1] !== ' ') blip(520 + Math.random() * 180);
      if (i < chars.length) typeTimer = setTimeout(step, 38);
      else {
        S.talking = false; busy.delete('typing');
        hideTimer = setTimeout(hideBubble, opts.hold || Math.max(2500, chars.length * 90));
      }
    };
    step();
    wake();
  }
  function hideBubble() { bubble.classList.remove('show'); bubbleRect = null; S.talking = false; busy.delete('typing'); }
  function placeBubble() {
    const charLeft = S.x, charTop = S.geo.floorY - CH * SCALE - S.y;
    const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
    let left = charLeft + (CW * SCALE) / 2 - bw / 2;
    left = Math.max(8, Math.min(S.geo.width - bw - 8, left));
    const top = charTop - bh + 6;
    bubble.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    const tail = charLeft + (CW * SCALE) / 2 - left;
    bubble.style.setProperty('--tail', Math.max(14, Math.min(bw - 14, tail)) + 'px');
    bubbleRect = { x: left, y: top, w: bw, h: bh };
  }

  // ---------- outfit ----------
  function currentOutfit() {
    if (S.settings.outfit && S.settings.outfit !== 'auto') return S.settings.outfit;
    return Art.autoOutfit(new Date(), {});
  }

  // ---------- state machine ----------
  function setState(name, ms) { S.state = name; S.stateUntil = performance.now() + (ms || 0); S.frame = 0; }
  function floorMin() { return Math.max(S.geo.workLeft || 0, 0) + 4; }
  function floorMax() { return (S.geo.workRight || S.geo.width) - CW * SCALE - 4; }

  function decide(now) {
    const r = Math.random();
    const m = mood();
    if (r < (m === 'hyped' ? 0.6 : 0.45)) {
      S.targetX = floorMin() + Math.random() * (floorMax() - floorMin());
      S.dir = S.targetX > S.x ? 1 : -1;
      setState('walk', 15000);
    } else if (r < 0.62) {
      setState('prop', 5000 + Math.random() * 5000);
      S.prop = ['coffee', 'phone', 'laptop'][Math.floor(Math.random() * 3)];
      if (S.prop === 'phone' && Math.random() < 0.4) say('Caught in 4K');
    } else if (r < (m === 'hyped' ? 0.8 : 0.68)) {
      setState('dance', 3000 + Math.random() * 2000);
    } else {
      setState('idle', 2000 + Math.random() * 5000);
      if (Math.random() < 0.3) S.smileUntil = now + 2500;
    }
  }

  function chatter(now) {
    if (!S.nextChat) { S.nextChat = now + chatGap(); return; }
    if (now < S.nextChat || S.dragging || bubble.classList.contains('show')) return;
    S.nextChat = now + chatGap();
    const L = window.LINES, d = new Date(), h = d.getHours(), day = d.getDay();
    const r = Math.random();
    if (r < 0.15 && (h >= 1 && h < 5)) return say(pick('late', L.time.late));
    if (r < 0.15 && (day === 0 || day === 6)) return say(pick('weekend', L.time.weekend));
    if (r < 0.15 && day === 5) return say(pick('friday', L.time.friday));
    if (r < 0.15 && day === 1 && h < 12) return say(pick('monday', L.time.monday));
    if (r < 0.15 && h >= 12 && h < 14) return say(pick('lunch', L.time.lunch));
    if (r < 0.40) return say(pick('mood-' + mood(), L.mood[mood()]));
    if (r < 0.65 && S.settings.localLines !== false) return say(pick('local', L.local));
    say(pick('slang', L.slang));
  }
  function chatGap() {
    const c = S.settings.chatty || 'normal';
    const [a, b] = c === 'quiet' ? [120, 240] : c === 'chatty' ? [15, 30] : [40, 90];
    return (a + Math.random() * (b - a)) * 1000;
  }

  // ---------- update ----------
  function update(f, now) {
    // outfit
    const o = currentOutfit();
    if (o !== S.outfit) {
      S.outfit = o;
      if (S.lastOutfit) say(pick('fit', window.LINES.fitCheck));
      S.lastOutfit = o;
    }
    // blinking + glasses sometimes
    if (now > S.nextBlink) { S.blinkUntil = now + 140; S.nextBlink = now + 2500 + Math.random() * 4000; }
    if (now > S.nextGlasses) { if (S.nextGlasses) S.glasses = !S.glasses; S.nextGlasses = now + (5 + Math.random() * 15) * 60000; }

    if (S.dragging) return;

    // gravity when in the air
    if (S.y > 0 || S.vy > 0) {
      S.vy -= 0.6 * f;
      S.y += S.vy * f;
      if (S.y <= 0) {
        const hard = S.vy < -12;
        S.y = 0; S.vy = 0;
        if (S.state === 'fall') { setState('idle', 1500); if (hard) say(pick('land', window.LINES.land)); }
        if (S.state === 'jump') setState('idle', 1200);
      }
      return;
    }

    if (now >= S.stateUntil && !['walk'].includes(S.state)) decide(now);

    if (S.state === 'walk') {
      const sp = speedFor() * f;
      const dx = S.targetX - S.x;
      if (Math.abs(dx) <= sp || now >= S.stateUntil) { setState('idle', 1500 + Math.random() * 4000); }
      else { S.x += Math.sign(dx) * sp; S.dir = Math.sign(dx); }
      if (now - S.frameAt > 220) { S.frame ^= 1; S.frameAt = now; }
    } else if (S.state === 'dance') {
      if (now - S.frameAt > 260) { S.frame ^= 1; S.frameAt = now; }
    } else if (S.state === 'wave') {
      if (now - S.frameAt > 250) { S.frame ^= 1; S.frameAt = now; }
    }
    if (S.talking && now - S.frameAt > 110 && S.state !== 'walk') { S.mouthOpen = !S.mouthOpen; S.frameAt = now; }
    if (!S.talking) S.mouthOpen = false;

    chatter(now);
  }

  // ---------- render (repaint only when the key changes) ----------
  function poseNow(now) {
    const p = { blink: now < S.blinkUntil, glasses: S.glasses, smile: now < S.smileUntil, talk: S.talking && S.mouthOpen, t: now };
    if (S.dragging) return Object.assign(p, { name: 'armsUp', talk: true });
    switch (S.state) {
      case 'walk': return Object.assign(p, { name: 'walk', frame: S.frame });
      case 'dance': return Object.assign(p, { name: 'dance', frame: S.frame, smile: true });
      case 'wave': return Object.assign(p, { name: 'wave', frame: S.frame, smile: !p.talk });
      case 'jump': case 'fall': return Object.assign(p, { name: 'armsUp' });
      case 'prop': return Object.assign(p, { name: S.prop });
      default: return Object.assign(p, { name: 'stand' });
    }
  }
  function render(now) {
    const p = poseNow(now);
    const steam = p.name === 'coffee' ? Math.floor(now / 250) % 3 : 0;
    const key = [S.outfit, p.name, p.frame | 0, p.blink, p.talk, p.smile, p.glasses, steam].join('|');
    if (key !== S.lastKey) {
      S.lastKey = key;
      ctx.clearRect(0, 0, CW, CH);
      Art.drawPerson(ctx, null, S.outfit, p);
    }
    const top = S.geo.floorY - CH * SCALE - S.y;
    root.style.transform = `translate(${Math.round(S.x)}px, ${Math.round(top)}px)`;
    if (bubble.classList.contains('show')) placeBubble();
  }

  // ---------- scheduler: one loop, adaptive frame rate ----------
  const busy = new Set(); // reasons to run every screen refresh
  let timer = null, raf = null, last = performance.now();
  function frameDelay() {
    let d;
    if (busy.size || S.dragging || S.y > 0 || S.state === 'dance' || S.state === 'wave') d = 0;
    else if (S.state === 'walk') d = 33;
    else if (S.state === 'sleep') d = 333;
    else d = 100;
    return d && S.onBattery ? d * 1.5 : d;
  }
  function tick() {
    timer = raf = null;
    const now = performance.now();
    const f = Math.min(now - last, 250) / 16.67; // frame-time factor: same speed at any fps
    last = now;
    if (S.settings.showChar !== false) { update(f, now); render(now); }
    hover();
    schedule();
  }
  function schedule() {
    if (timer || raf) return;
    if (S.settings.showChar === false) { timer = setTimeout(tick, 1000); return; }
    const d = frameDelay();
    if (d === 0) raf = requestAnimationFrame(tick); else timer = setTimeout(tick, d);
  }
  function wake() { if (timer) { clearTimeout(timer); timer = null; } if (!raf) raf = requestAnimationFrame(tick); }

  // ---------- hit testing + click-through ----------
  const hitTargets = []; // other modules can register rect functions
  function charRect() {
    const top = S.geo.floorY - CH * SCALE - S.y;
    return { x: S.x + BODY.x, y: top + BODY.y, w: BODY.w, h: BODY.h };
  }
  function inR(p, r, pad = 0) { return r && p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad; }
  function hover() {
    const p = S.cursor;
    let over = false, near = false;
    if (S.settings.showChar !== false) {
      const cr = charRect();
      over = inR(p, cr) || inR(p, bubbleRect);
      near = inR(p, cr, 120) || inR(p, bubbleRect, 80);
    }
    for (const t of hitTargets) { const r = t(); if (inR(p, r)) over = true; if (inR(p, r, 100)) near = true; }
    if (S.dragging) over = near = true;
    if (over !== S.clickable) { S.clickable = over; K.send('set-clickable', over); }
    const mode = S.settings.showChar === false ? 'hidden' : near ? 'fast' : 'normal';
    if (mode !== S.pollMode) { S.pollMode = mode; K.send('set-poll', mode); }
  }

  // ---------- input ----------
  K.on('cursor', (c) => {
    S.cursor = c;
    if (S.dragging) { S.x = c.x - S.dragDX; S.y = Math.max(0, S.geo.floorY - (c.y - S.dragDY) - CH * SCALE); }
    hover();
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    const top = S.geo.floorY - CH * SCALE - S.y;
    S.downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
    S.dragDX = e.clientX - S.x; S.dragDY = e.clientY - top;
    e.preventDefault();
  });
  window.addEventListener('mousemove', (e) => {
    S.cursor = { x: e.clientX, y: e.clientY };
    if (S.downAt && !S.dragging && Math.hypot(e.clientX - S.downAt.x, e.clientY - S.downAt.y) > 5) {
      S.dragging = true; busy.add('drag');
      say(pick('drag', window.LINES.drag));
    }
    if (S.dragging) {
      S.x = e.clientX - S.dragDX;
      S.y = Math.max(0, S.geo.floorY - (e.clientY - S.dragDY) - CH * SCALE);
      S.x = Math.max(-20, Math.min(S.geo.width - CW * SCALE + 20, S.x));
      wake();
    }
  });
  window.addEventListener('mouseup', () => {
    if (S.dragging) {
      S.dragging = false; busy.delete('drag');
      S.vy = 0; setState('fall', 5000);
      wake();
    } else if (S.downAt) onClick();
    S.downAt = null;
  });

  function onClick() {
    S.vy = 9; S.y = 0.01; setState('jump', 3000);
    S.smileUntil = performance.now() + 3000;
    say(pick('greet', window.LINES.greet));
    wake();
  }

  // ---------- settings / geometry / power ----------
  function applySettings(s) {
    S.settings = s || {};
    root.style.display = S.settings.showChar === false ? 'none' : '';
    if (S.settings.showChar === false) hideBubble();
    wake();
  }
  K.on('geometry', (g) => {
    S.geo = g;
    S.x = Math.max(floorMin(), Math.min(floorMax(), S.x));
    S.lastKey = '';
    wake();
  });
  K.on('settings', applySettings);
  K.on('power', (p) => { S.onBattery = !!p.onBattery; });
  K.on('tray-click', () => { setState('wave', 2500); say(pick('greet', window.LINES.greet)); wake(); });

  // battery (laptops only)
  if (navigator.getBattery) navigator.getBattery().then((b) => { const upd = () => { S.onBattery = !b.charging; }; upd(); b.addEventListener('chargingchange', upd); }).catch(() => {});

  // ---------- start ----------
  Promise.all([K.invoke('get-settings'), K.invoke('get-info')]).then(([s, info]) => {
    S.onBattery = !!(info && info.onBattery);
    applySettings(s);
    S.x = floorMin() + (floorMax() - floorMin()) * 0.4;
    S.outfit = currentOutfit(); S.lastOutfit = S.outfit;
    setState('wave', 2600);
    setTimeout(() => say(pick('greet', window.LINES.greet)), 400);
    K.send('loaded');
    schedule();
  });

  // exposed for later modules (panel, scenes, buddies) and for testing
  window.Nadhem = { S, say, setState, wake, busy, hitTargets, pick, mood };
})();
