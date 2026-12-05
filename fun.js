// fun.js: feeding Nadhem and the "Catch the coffee" mini-game.
(function () {
  'use strict';
  const N = window.Nadhem, S = N.S, L = window.LINES;

  // ======================= feeding =======================
  const tray = document.getElementById('food-tray');
  let trayOpen = false, trayIdle = null, flying = [];
  for (const f of L.foods) {
    const b = document.createElement('button'); b.className = 'food'; b.textContent = f.emoji; b.title = f.id; b.dataset.id = f.id;
    tray.appendChild(b);
  }
  const close = document.createElement('button'); close.className = 'close'; close.textContent = '✕'; tray.appendChild(close);
  close.addEventListener('click', () => closeTray(true));

  const snacksIn30 = () => N.load('snacks', []).filter((t) => Date.now() - t < 30 * 60000);
  const isFull = () => snacksIn30().length >= 4;

  function placeTray() {
    if (!trayOpen) return;
    const w = tray.offsetWidth;
    const x = Math.max(8, Math.min(S.geo.width - w - 8, N.center() - w / 2));
    tray.style.transform = `translate(${Math.round(x)}px, ${Math.round(S.geo.floorY - 112 - 150)}px)`;
  }
  function openTray() {
    if (S.insideHouse || N.focusActive() || game.on) return N.say('Not now, sahbi.');
    if (S.state === 'sleep') N.setState('idle', 500);
    if (isFull()) return N.say(N.pick('full', L.full));
    trayOpen = true; tray.classList.add('show');
    S.seq++; N.setState('waitFood', 60000, true);
    placeTray(); bumpIdle();
    N.say('Feed me, sahbi!', { hold: 1500 });
  }
  function closeTray(byUser) {
    if (!trayOpen) return;
    trayOpen = false; tray.classList.remove('show'); clearTimeout(trayIdle);
    if (S.state === 'waitFood' || S.state === 'eat') { S.locked = false; N.setState('idle', 1500); }
    if (byUser) N.say('Ok, no more snacks.');
  }
  function bumpIdle() { clearTimeout(trayIdle); trayIdle = setTimeout(() => closeTray(false), 25000); }
  N.hitTargets.push(() => (trayOpen ? rectOf(tray) : null));
  N.hitTargets.push(() => (dragging ? { x: -1e5, y: -1e5, w: 2e5, h: 2e5 } : null));
  const rectOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };

  // click a snack: it flies in an arc into his mouth
  tray.addEventListener('click', (e) => {
    const b = e.target.closest('.food'); if (!b || justDragged) return;
    const r = b.getBoundingClientRect();
    throwFood(b.dataset.id, r.left + r.width / 2, r.top + r.height / 2);
  });
  // or drag it anywhere within ~130 points of him
  let dragging = null, justDragged = false;
  tray.addEventListener('mousedown', (e) => {
    const b = e.target.closest('.food'); if (!b) return;
    e.preventDefault();
    dragging = { id: b.dataset.id, el: makeFood(b.textContent, e.clientX, e.clientY), sx: e.clientX, sy: e.clientY, moved: false };
    N.busy.add('foodDrag');
  });
  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    if (Math.hypot(e.clientX - dragging.sx, e.clientY - dragging.sy) > 6) dragging.moved = true;
    dragging.el.style.transform = `translate(${e.clientX - 16}px, ${e.clientY - 16}px)`;
  });
  window.addEventListener('mouseup', (e) => {
    if (!dragging) return;
    const d = dragging; dragging = null; N.busy.delete('foodDrag');
    if (!d.moved) { d.el.remove(); return; }
    justDragged = true; setTimeout(() => { justDragged = false; }, 50);
    const m = N.mouth();
    if (Math.hypot(e.clientX - m.x, e.clientY - m.y) < 130) { d.el.remove(); throwFood(d.id, e.clientX, e.clientY, 260); }
    else d.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).onfinish = () => d.el.remove();
  });
  function makeFood(emoji, x, y) {
    const el = document.createElement('div'); el.className = 'flying-food'; el.textContent = emoji;
    el.style.transform = `translate(${x - 16}px, ${y - 16}px)`;
    document.body.appendChild(el); return el;
  }
  function throwFood(id, x, y, dur = 650) {
    const f = L.foods.find((q) => q.id === id); if (!f) return;
    bumpIdle();
    flying.push({ f, el: makeFood(f.emoji, x, y), x0: x, y0: y, t0: performance.now(), dur });
    N.busy.add('food'); N.wake();
  }
  N.addTicker((fr, now) => {
    if (!flying.length) return;
    const m = N.mouth();
    flying = flying.filter((q) => {
      const t = Math.min(1, (now - q.t0) / q.dur);
      const x = q.x0 + (m.x - q.x0) * t, y = q.y0 + (m.y - q.y0) * t - Math.sin(Math.PI * t) * 120;
      q.el.style.transform = `translate(${x - 16}px, ${y - 16}px) scale(${1 - t * 0.5}) rotate(${t * 360}deg)`;
      if (t < 1) return true;
      q.el.remove(); eat(q.f); return false;
    });
    if (!flying.length) N.busy.delete('food');
  });
  function eat(f) {
    if (isFull()) { N.aura && N.aura.frenzy(); N.say("I'm FULL. Sahbi, chba3t!"); closeTray(false); return; }
    const list = snacksIn30(); list.push(Date.now()); N.save('snacks', list);
    N.tone(300, 0.05); N.tone(220, 0.06, 0.08);
    S.locked = true; N.setState('eat', 1500, true);
    setTimeout(() => { if (S.state === 'eat') N.setState(trayOpen ? 'waitFood' : 'idle', trayOpen ? 60000 : 1500, trayOpen); }, 1500);
    const full = list.length >= 4;
    N.aura && N.aura.fed(full);
    if (full) { N.say(N.pick('full', L.full)); closeTray(false); }
    else N.say(N.pick('food-' + f.id, f.lines), { hold: 1600 });
  }
  N.actions.feed = openTray;
  N.actions.snack = openTray;
  N.on('charClick', () => trayOpen ? (N.say('Use the tray, sahbi! Click or drag a snack.'), true) : false);

  // ======================= Catch the coffee =======================
  const hud = document.getElementById('game-hud');
  const game = { on: false, cups: [], score: 0, caught: 0, endAt: 0, nextCup: 0 };
  N.game = game;
  async function startGame() {
    if (game.on) return;
    if (S.insideHouse || N.focusActive()) return N.say('Not now, sahbi.');
    closeTray(false);
    S.seq++; N.me.finish(null);
    if (S.state === 'sleep') N.setState('idle', 100);
    game.on = true; game.score = 0; game.caught = 0; game.cups = [];
    S.locked = true; N.setState('game', 40000, true);
    hud.classList.add('show');
    for (const n of ['3', '2', '1', 'GO!']) { hud.textContent = n; N.tone(n === 'GO!' ? 880 : 440, 0.12); await N.sleep(700); }
    game.endAt = performance.now() + 30000; game.nextCup = 0;
    N.busy.add('game'); N.wake();
  }
  function endGame() {
    game.on = false; N.busy.delete('game');
    game.cups.forEach((c) => c.el.remove()); game.cups = [];
    hud.classList.remove('show');
    const best = Math.max(N.load('bestCoffee', 0), game.score); N.save('bestCoffee', best);
    S.locked = false; S.gameMoving = false; N.setState(game.score >= 15 ? 'dance' : 'idle', 3000);
    N.say(`Score: ${game.score}! Best: ${best}` + (game.score >= best && game.score > 0 ? '. NEW RECORD!' : ''));
    N.aura && N.aura.game(game.score, game.caught);
  }
  N.nearTargets.push(() => game.on);
  N.addTicker((f, now) => {
    if (!game.on || !game.endAt) return;
    const left = Math.max(0, game.endAt - now);
    hud.textContent = `☕ ${game.score}   ⏱ ${Math.ceil(left / 1000)}`;
    // he follows the mouse
    const target = Math.max(N.floorMin(), Math.min(N.floorMax(), S.cursor.x - 56));
    const dx = target - S.x, sp = 7 * f;
    S.gameMoving = Math.abs(dx) > 4;
    S.x += Math.abs(dx) <= sp ? dx : Math.sign(dx) * sp;
    if (now - S.frameAt > 160) { S.frame ^= 1; S.frameAt = now; }
    // spawn cups
    if (now > game.nextCup && left > 800) {
      game.nextCup = now + 450 + Math.random() * 450;
      const el = document.createElement('div'); el.className = 'cup'; el.textContent = '☕';
      document.body.appendChild(el);
      const x = N.floorMin() + 56 + Math.random() * (N.floorMax() - N.floorMin());
      game.cups.push({ el, x, y: Math.max(20, S.geo.floorY - 560), vy: 2.2 + Math.random() * 2 + (30000 - left) / 15000 });
    }
    const top = S.geo.floorY - 112 - S.y;
    game.cups = game.cups.filter((c) => {
      c.y += c.vy * f;
      c.el.style.transform = `translate(${c.x - 14}px, ${c.y - 14}px)`;
      if (Math.abs(c.x - N.center()) < 38 && c.y > top + 20 && c.y < top + 80) {
        game.score++; game.caught++; N.tone(660 + game.score * 10, 0.06);
        floater('+1', c.x, c.y); c.el.remove(); return false;
      }
      if (c.y > S.geo.floorY - 8) { splash(c.x); c.el.remove(); N.tone(120, 0.08, 0, 0.02, 'sawtooth'); return false; }
      return true;
    });
    if (left <= 0) endGame();
  });
  function floater(t, x, y) {
    const el = document.createElement('div'); el.className = 'floater'; el.textContent = t;
    el.style.left = x + 'px'; el.style.top = y + 'px'; document.body.appendChild(el);
    el.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-40px)', opacity: 0 }], { duration: 700 }).onfinish = () => el.remove();
  }
  function splash(x) {
    for (let i = 0; i < 6; i++) {
      const p = document.createElement('div'); p.className = 'drop'; p.style.left = x + 'px'; p.style.top = (S.geo.floorY - 6) + 'px';
      document.body.appendChild(p);
      const dx = (Math.random() - 0.5) * 60, dy = -10 - Math.random() * 30;
      p.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${dx}px, ${dy}px)`, offset: 0.5 }, { transform: `translate(${dx * 1.5}px, 4px)`, opacity: 0 }], { duration: 500 }).onfinish = () => p.remove();
    }
  }
  N.actions.game = startGame;
  N.on('charClick', () => game.on);
  N.addTicker(() => placeTray());
})();
