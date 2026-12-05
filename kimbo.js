// kimbo.js: Nadhem's brain. State machine, movement, talking, questions and jokes, sleeping and the house,
// tricks, to-do sign, focus mode, breaks, noticing apps, weather, battery, and the one frame scheduler.
// Other modules (aura.js, fun.js, buddies.js) plug in through window.Nadhem.
(function () {
  'use strict';
  const K = window.kimbo;
  const L = window.LINES;
  const SCALE = 2, CS = 56;                       // character canvas is 56x56, shown at 2x (112x112)
  const PX = 4, PY = 2;                           // where the 48x54 standing sprite sits inside it
  const HOUSE_SCALE = 2;
  const PARIS = { lat: 48.8566, lon: 2.3522 };

  const N = window.Nadhem = {};                   // shared API for the other modules
  const hooks = {};
  N.on = (ev, fn) => { (hooks[ev] = hooks[ev] || []).push(fn); if (ev === 'start' && N.started) setTimeout(fn, 0); };   // late listeners still get 'start'
  const emit = N.emit = (ev, ...a) => (hooks[ev] || []).map((fn) => { try { return fn(...a); } catch (e) { console.error(e); } });

  // ---------- state ----------
  const S = N.S = {
    geo: { width: innerWidth, height: innerHeight, floorY: innerHeight - 48, workLeft: 0, workRight: innerWidth },
    settings: {}, onBattery: false,
    x: 300, y: 0, vy: 0,
    state: 'idle', stateUntil: 0, locked: false, targetX: 300,
    frame: 0, frameAt: 0, prop: 'coffee',
    blinkUntil: 0, nextBlink: 0, glasses: Math.random() < 0.4, nextGlasses: 0, smileUntil: 0,
    talking: false, mouthOpen: false,
    dragging: false, dragDX: 0, dragDY: 0, downAt: null,
    cursor: { x: -1, y: -1 }, cursorMovedAt: 0, cursorChecked: true,
    clickable: false, pollMode: '', lastKey: '', nextChat: 0,
    outfit: 'tracksuit', lastOutfit: null, override: null,
    weather: null, battery: null,
    sign: null, todo: load('todo', null), focusEnd: 0,
    insideHouse: false, doorOpenUntil: 0, wakeAt: 0,
    clickTimes: [], seq: 0,
    app: { name: '', cat: '', since: 0, lastComment: 0, askedLocked: false },
    nextBreakAt: 60,
  };

  function load(k, d) { try { const v = JSON.parse(localStorage.getItem('n:' + k)); return v == null ? d : v; } catch { return d; } }
  function save(k, v) { try { localStorage.setItem('n:' + k, JSON.stringify(v)); } catch {} }
  N.load = load; N.save = save;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  N.sleep = sleep;

  // ---------- DOM ----------
  const root = document.getElementById('char');
  const canvas = document.getElementById('kimbo-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.height = CS;
  canvas.style.width = canvas.style.height = CS * SCALE + 'px';
  const houseEl = document.getElementById('house');
  const hctx = houseEl.getContext('2d');
  houseEl.width = Art.HOUSE_W; houseEl.height = Art.HOUSE_H;
  houseEl.style.width = Art.HOUSE_W * HOUSE_SCALE + 'px'; houseEl.style.height = Art.HOUSE_H * HOUSE_SCALE + 'px';
  const zzz = document.getElementById('zzz');
  const smoke = document.getElementById('smoke');
  const signEl = document.getElementById('sign');
  const signText = signEl.querySelector('.board');

  // ---------- shuffled decks: no repeats, place saved in localStorage ----------
  const decks = {};
  function pick(name, list) {
    let d = decks[name];
    if (!d) {
      let st = load('deck:' + name, null);
      if (!st || !Array.isArray(st.order) || st.order.length !== list.length) st = { order: [], i: 0, last: -1 };
      d = decks[name] = st;
    }
    if (d.i >= d.order.length) {
      const o = list.map((_, i) => i);
      for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
      if (o.length > 1 && o[0] === d.last) [o[0], o[1]] = [o[1], o[0]];
      d.order = o; d.i = 0;
    }
    const idx = d.order[d.i++]; d.last = idx;
    save('deck:' + name, d);
    return list[idx];
  }
  N.pick = pick;

  // ---------- mood ----------
  function mood(d = new Date()) {
    const h = d.getHours();
    if (h >= 6 && h < 12) return 'sleepy';
    if (h >= 12 && h < 16) return 'hungry';
    if (h >= 16 && h < 22) return 'hyped';
    return 'tired';
  }
  N.mood = mood;
  const speed = () => ({ sleepy: 0.9, hungry: 1.1, hyped: 1.6, tired: 0.8 }[mood()] || 1.1);

  // ---------- sound ----------
  let actx = null;
  function audio() { if (!S.settings.sounds) return null; try { return (actx = actx || new AudioContext()); } catch { return null; } }
  function tone(freq, dur, when = 0, vol = 0.03, type = 'square') {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + when;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  N.tone = tone; N.audio = audio;
  N.jingle = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, i * 0.09, 0.035));

  // ---------- speech bubbles (Nadhem and buddies share this) ----------
  const bubbles = new Set();
  class Bubble {
    constructor(anchor, owner) {
      this.anchor = anchor; this.owner = owner;
      this.el = document.createElement('div'); this.el.className = 'bubble';
      this.text = document.createElement('div'); this.text.className = 'text'; this.text.dir = 'auto';
      this.btns = document.createElement('div'); this.btns.className = 'btns';
      this.el.append(this.text, this.btns);
      document.body.appendChild(this.el);
      this.rect = null; this.typing = false; this.timers = []; this.resolve = null;
      bubbles.add(this);
    }
    get shown() { return this.el.classList.contains('show'); }
    clear() { this.timers.forEach(clearTimeout); this.timers = []; }
    // say(text, {hold, buttons:[{label, value}], timeout}) -> Promise(value)
    say(text, opts = {}) {
      this.clear();
      if (this.resolve) { const r = this.resolve; this.resolve = null; r(null); }
      text = String(text).replace('{time}', new Date().toTimeString().slice(0, 5));
      this.text.textContent = ''; this.btns.innerHTML = ''; this.btns.style.display = 'none';
      this.el.classList.add('show');
      this.typing = true;
      const chars = [...text]; let i = 0;
      return new Promise((resolve) => {
        this.resolve = resolve;
        const step = () => {
          i++;
          this.text.textContent = chars.slice(0, i).join('');
          this.place();
          if (i % 2 === 1 && chars[i - 1] !== ' ' && S.settings.voice) tone(this.owner === 'nadhem' ? 520 + Math.random() * 160 : 330 + Math.random() * 140, 0.05, 0, 0.022);
          if (i < chars.length) { this.timers.push(setTimeout(step, 36)); return; }
          this.typing = false;
          if (opts.buttons) {
            this.btns.style.display = 'flex';
            for (const b of opts.buttons) {
              const btn = document.createElement('button'); btn.textContent = b.label;
              btn.addEventListener('click', (e) => { e.stopPropagation(); this.finish(b.value); });
              this.btns.appendChild(btn);
            }
            this.place();
            this.timers.push(setTimeout(() => this.finish(null), opts.timeout || 15000));
          } else {
            this.timers.push(setTimeout(() => this.finish(undefined), opts.hold || Math.max(2200, chars.length * 85)));
          }
        };
        step();
      });
    }
    finish(v) { this.clear(); this.hide(); const r = this.resolve; this.resolve = null; if (r) r(v); }
    hide() { this.el.classList.remove('show'); this.rect = null; this.typing = false; }
    place() {
      if (!this.shown) return;
      const a = this.anchor(); if (!a) return;
      const bw = this.el.offsetWidth, bh = this.el.offsetHeight;
      let left = Math.max(8, Math.min(S.geo.width - bw - 8, a.cx - bw / 2));
      const top = Math.max(8, a.top - bh - 14);
      this.el.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
      this.el.style.setProperty('--tail', Math.max(14, Math.min(bw - 14, a.cx - left)) + 'px');
      this.rect = { x: left, y: top, w: bw, h: bh + 14 };
    }
    destroy() { this.finish(null); this.el.remove(); bubbles.delete(this); }
  }
  N.Bubble = Bubble;

  const me = new Bubble(() => headAnchor(), 'nadhem');
  N.me = me;
  function say(text, opts) { if (S.settings.showChar === false) return Promise.resolve(null); wake(); return me.say(text, opts); }
  N.say = say;
  const ask = (q, opts = {}) => say(q, Object.assign({ buttons: [{ label: 'YES', value: 'yes' }, { label: 'NO', value: 'no' }] }, opts));
  N.ask = ask;

  // ---------- geometry ----------
  function lying() { return S.state === 'sleep' || S.state === 'pushups'; }
  // N.ground(x): how high the snow (or sand) is under x; scene modules replace it
  N.ground = () => 0;
  function charTop() { return S.geo.floorY - CS * SCALE - S.y - N.ground(S.x + CS); }
  function charRect() {
    const top = charTop();
    if (lying()) return { x: S.x + 4, y: top + 40, w: 104, h: 72 };
    return { x: S.x + (PX + 10) * SCALE, y: top + (PY + 6) * SCALE, w: 28 * SCALE, h: 48 * SCALE };
  }
  function headAnchor() {
    const top = charTop();
    if (lying()) return { cx: S.x + 34, top: top + 50 };
    return { cx: S.x + CS, top: top + (PY + 7) * SCALE - (S.sign ? 50 : 0) };
  }
  N.mouth = () => lying() ? { x: S.x + 34, y: charTop() + 80 } : { x: S.x + (PX + 24) * SCALE, y: charTop() + (PY + 28) * SCALE };
  N.center = () => S.x + CS;
  N.charRect = charRect;
  function floorMin() { return (S.geo.workLeft || 0) - 10; }
  function floorMax() { return (S.geo.workRight || S.geo.width) - CS * SCALE + 10; }
  N.floorMin = floorMin; N.floorMax = floorMax;

  // house sits at the left of the floor
  function houseX() { return (S.geo.workLeft || 0) + 14; }
  function houseRect() { return { x: houseX(), y: S.geo.floorY - Art.HOUSE_H * HOUSE_SCALE, w: Art.HOUSE_W * HOUSE_SCALE, h: Art.HOUSE_H * HOUSE_SCALE }; }
  function doorX() { return houseX() + 30 * HOUSE_SCALE - CS; } // character x so he stands in the doorway
  const houseOn = () => S.settings.showHouse !== false;

  // ---------- scene: snow / rain / beach, separate from the character ----------
  // settings.scene: auto | snow | rain | beach | off. A scene only shows once its module registered in N.scenes.
  N.scenes = {};
  let sceneCur = null;
  function decideScene() {
    const want = S.settings.scene || 'auto';
    if (want === 'off') return null;
    if (want !== 'auto') return N.scenes[want] ? want : null;
    const w = S.settings.weatherReactions !== false ? S.weather : null;
    const m = new Date().getMonth();
    if (w && w.snow && N.scenes.snow) return 'snow';
    if (w && w.rain && N.scenes.rain) return 'rain';
    if (w && w.temp >= 36 && (m === 6 || m === 7) && N.scenes.beach) return 'beach';
    if ((m === 11 || m <= 1) && N.scenes.snow) return 'snow';   // December to February
    return null;
  }
  function updateScene() {
    const sc = decideScene();
    if (sc === sceneCur) return;
    const old = sceneCur; sceneCur = sc;
    S.lastKey = ''; houseKey = '';
    emit('scene', sc, old);
    wake();
  }
  N.scene = () => sceneCur;
  N.updateScene = updateScene;
  setInterval(updateScene, 60000);

  // ---------- outfit ----------
  function currentOutfit() {
    if (S.override) return S.override;
    if (S.settings.outfit && S.settings.outfit !== 'auto') return S.settings.outfit;
    const w = S.settings.weatherReactions !== false ? S.weather : null;
    const match = load('matchUntil', 0) > Date.now();
    return Art.autoOutfit(new Date(), { raining: w && w.rain, cold: w && w.temp <= 8, match, scene: N.scene ? N.scene() : null });
  }

  // ---------- state machine ----------
  function setState(name, ms, locked) {
    if (name !== 'sleep' && S.state === 'sleep') { zzz.classList.remove('show'); if (S.override === 'pajamas') S.override = null; }
    S.state = name; S.stateUntil = performance.now() + (ms || 0); S.frame = 0; S.frameAt = 0; S.locked = !!locked;
    wake();
  }
  N.setState = setState;
  // quiet: do-not-disturb, or focusing with "quiet while focusing" on (work.js sets N.focusQuiet)
  N.quiet = () => !!S.settings.dnd || !!(N.focusQuiet && N.focusQuiet());
  N.busyWithSomething = () => S.locked || S.dragging || S.state === 'sleep' || S.insideHouse || S.y > 0;
  N.unlock = () => { S.locked = false; S.override = null; if (!S.insideHouse) setState('idle', 1000); };
  const walkTo = (x) => { S.targetX = Math.max(floorMin(), Math.min(floorMax(), x)); setState('walk', 20000, S.locked); };
  N.walkTo = walkTo;
  // promise that resolves when he arrives (or gives up)
  N.goTo = (x, timeout = 20000) => new Promise((res) => {
    walkTo(x); const keep = S.locked; S.locked = true; const t0 = performance.now();
    const chk = () => { if (S.state !== 'walk' || performance.now() - t0 > timeout) { S.locked = keep; res(); } else setTimeout(chk, 120); };
    setTimeout(chk, 120);
  });

  function decide(now) {
    const r = Math.random(), m = mood();
    if (m === 'tired' && r < 0.12) return nap();
    if (r < (m === 'hyped' ? 0.55 : 0.45) && S.settings.roam !== false) return walkTo(floorMin() + Math.random() * (floorMax() - floorMin()));
    if (r < 0.62) {
      S.prop = ['coffee', 'phone', 'laptop'][Math.floor(Math.random() * 3)];
      setState('prop', 5000 + Math.random() * 6000);
      if (S.prop === 'phone' && Math.random() < 0.35) say('Caught in 4K');
      return;
    }
    if (r < (m === 'hyped' ? 0.78 : 0.68)) return setState('dance', 3000 + Math.random() * 2000);
    if (r < 0.71) return holdSign(pick('signs', L.signs), 9000);
    if (r < 0.73) return pushups();
    setState('idle', 2000 + Math.random() * 5000);
    if (Math.random() < 0.35) S.smileUntil = now + 2500;
  }

  // ---------- chatter ----------
  function chatGap() {
    const c = S.settings.chatty || 'normal';
    const [a, b] = c === 'quiet' ? [120, 240] : c === 'chatty' ? [15, 30] : [40, 90];
    return (a + Math.random() * (b - a)) * 1000;
  }
  function chatter(now) {
    if (!S.nextChat) { S.nextChat = now + chatGap(); return; }
    if (now < S.nextChat || S.dragging || me.shown || S.locked || S.state === 'sleep' || S.insideHouse || S.focusEnd || N.quiet()) return;
    S.nextChat = now + chatGap();
    const d = new Date(), h = d.getHours(), day = d.getDay(), r = Math.random();
    if (S.todo && r < 0.15) return say(pick('todo', L.todo.remind).replace('{task}', S.todo));
    if (r < 0.12) return offerJoke();
    if (r < 0.26) return askQuestion();
    if (r < 0.34) {
      if (h >= 1 && h < 5) return say(pick('late', L.time.late));
      if (day === 0 || day === 6) return say(pick('weekend', L.time.weekend));
      if (day === 5) return say(pick('friday', L.time.friday));
      if (day === 1 && h < 12) return say(pick('monday', L.time.monday));
      if (h >= 12 && h < 14) return say(pick('lunch', L.time.lunch));
    }
    if (r < 0.48) return say(pick('mood-' + mood(), L.mood[mood()]));
    if (r < 0.70 && S.settings.localLines !== false) return say(pick('local', L.local));
    say(pick('slang', L.slang));
  }

  // ---------- jokes + questions ----------
  async function tellJoke() {
    const [setup, punch] = pick('jokes', L.jokes);
    const tok = ++S.seq;
    await say(setup, { hold: 2600 });
    if (tok !== S.seq) return;
    await sleep(600);
    S.smileUntil = performance.now() + 3000;
    await say(punch, { hold: 2600 });
    if (tok !== S.seq) return;
    if (Math.random() < 0.5) { await say(pick('jokeEnd', L.jokeEnd), { hold: 1600 }); tone(196, 0.08, 0, 0.04); tone(147, 0.25, 0.12, 0.04); }
    N.aura && N.aura.joke();
  }
  async function offerJoke() {
    if (Math.random() < 0.5) return tellJoke();
    const a = await ask(pick('jokeOffer', L.jokeOffer));
    if (a === 'yes') return tellJoke();
    if (a === 'no') return say(pick('jokeDecline', L.jokeDecline));
    return say(pick('noAnswer', L.noAnswer));
  }
  N.tellJoke = tellJoke;
  async function askQuestion(qq) {
    const scene = N.scene ? N.scene() : null;
    let q = qq;
    for (let i = 0; !q && i < 10; i++) { const c = pick('questions', L.questions); if (!c.when || c.when === scene) q = c; }
    if (!q) return;
    const a = await ask(q.q);
    if (a === null) return say(pick('noAnswer', L.noAnswer));
    if (a === undefined) return;
    N.aura && N.aura.add(10, 'answer');
    await say(a === 'yes' ? q.yes : q.no, { hold: 1800 });
    if (a === 'yes') { if (q.aura && N.aura) N.aura.add(q.aura, 'question'); if (q.action) runAction(q.action); }
    if (q.action === 'water' && a === 'yes' && N.aura) N.aura.water();
  }
  N.askQuestion = askQuestion;

  // ---------- actions (questions, tray menu, panel) ----------
  const actions = N.actions = {
    talk: () => (Math.random() < 0.5 ? askQuestion() : say(pick('slang', L.slang))),
    joke: () => tellJoke(),
    question: () => askQuestion(),
    nap: () => nap(),
    sleep: () => nap(),
    dance: () => setState('dance', 4500),
    trick: () => [() => setState('dance', 4500), pushups, () => holdSign(pick('signs', L.signs), 9000), () => { S.prop = 'phone'; setState('prop', 6000); say('Caught in 4K'); }][Math.floor(Math.random() * 4)](),
    pushups: () => pushups(),
    jersey: () => { save('matchUntil', Date.now() + 3 * 3600e3); S.lastKey = ''; },
    coffee: () => { S.prop = 'coffee'; setState('prop', 8000); },
    sign: (text) => holdSign(text || pick('signs', L.signs), 10000),
    todo: (text) => setTodo(text),
    clearSign: () => { S.todo = null; save('todo', null); showSign(null); },
    focus: () => (S.focusEnd ? stopFocus(false) : startFocus()),
    water: () => {},
    weather: () => fetchWeather(true),
    wave: () => { setState('wave', 2500); say(pick('greet', L.greet)); },
  };
  function runAction(name, arg) { const fn = actions[name]; if (fn) fn(arg); }
  N.runAction = runAction;

  // ---------- tricks ----------
  async function pushups() {
    if (S.locked) return;
    const tok = ++S.seq;
    S.override = 'gym'; setState('pushups', 60000, true);
    await say(L.pushups.start, { hold: 1500 });
    for (let i = 1; i <= 5 && tok === S.seq; i++) {
      S.frame = 1; S.lastKey = ''; await sleep(550);
      S.frame = 0; S.lastKey = ''; say(String(i) + (i === 5 ? '!' : '...'), { hold: 700 }); await sleep(650);
    }
    if (tok !== S.seq) return;
    S.override = null; S.locked = false; setState('armsUpBrief', 1500);
    say(L.pushups.done); N.aura && N.aura.add(100, 'pushups');
  }
  function showSign(text, countdown) {
    S.sign = text;
    signEl.classList.toggle('show', !!text);
    signEl.classList.toggle('focus', !!countdown);
    if (text) signText.textContent = text;
  }
  async function holdSign(text, ms) {
    if (S.locked) return;
    showSign(text); setState('sign', ms);
    await sleep(ms);
    if (S.sign === text && !S.focusEnd) { showSign(null); if (S.state === 'sign') setState('idle', 1500); }
  }
  N.holdSign = holdSign; N.showSign = showSign;
  function setTodo(text) {
    text = String(text || '').trim().slice(0, 60); if (!text) return;
    S.todo = text; save('todo', text);
    S.seq++; S.locked = false;
    holdSign(text.toUpperCase(), 12000);
    say('Got it. I will remind you.');
  }

  // ---------- focus mode (25 min) ----------
  let focusTimer = null;
  function startFocus() {
    S.seq++; me.finish(null);
    S.focusEnd = Date.now() + 25 * 60000;
    S.prop = 'laptop'; setState('focus', 26 * 60000, true);
    say(L.focus.start, { hold: 2500 });
    focusTick();
  }
  function focusTick() {
    clearTimeout(focusTimer);
    if (!S.focusEnd) return;
    const left = Math.max(0, S.focusEnd - Date.now());
    const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
    showSign('FOCUS ' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'), true);
    if (left <= 0) return stopFocus(true);
    focusTimer = setTimeout(focusTick, 1000 - (Date.now() % 1000) + 5);
  }
  function stopFocus(done) {
    clearTimeout(focusTimer);
    S.focusEnd = 0; showSign(null); S.locked = false;
    if (done) { setState('dance', 5000); say(L.focus.end); N.jingle(); N.aura && N.aura.focus(); }
    else { setState('idle', 1500); say('Focus stopped. No stress.'); }
  }
  N.focusActive = () => !!S.focusEnd;
  N.stopFocus = () => S.focusEnd && stopFocus(false);

  // ---------- sleeping: on the floor or in his house ----------
  async function nap() {
    if (S.locked || S.insideHouse) return;
    const tok = ++S.seq;
    const minutes = 1 + Math.random() * 2;
    if (houseOn() && Math.random() < 0.55) {
      say(pick('napStart', L.napStart), { hold: 1800 });
      setState('goingHome', 30000, true);
      await N.goTo(doorX());
      if (tok !== S.seq) return;
      S.doorOpenUntil = performance.now() + 900; drawHouse();
      await sleep(400);
      S.insideHouse = true; S.locked = true; S.state = 'house';
      S.wakeAt = Date.now() + minutes * 60000;
      root.style.display = 'none'; smoke.classList.add('show'); placeSmoke();
      await sleep(500); drawHouse();
    } else {
      setState('sleep', minutes * 60000, false);
      S.override = 'pajamas';
      zzz.classList.add('show');
    }
  }
  N.nap = nap;
  async function comeOut(knocked) {
    if (!S.insideHouse) return;
    S.insideHouse = false; smoke.classList.remove('show');
    S.doorOpenUntil = performance.now() + 1200; drawHouse();
    S.x = doorX(); S.y = 0; root.style.display = S.settings.showChar === false ? 'none' : '';
    S.locked = false; setState('stretch', 2400);
    await sleep(500);
    say(knocked ? pick('knock', L.knock) : pick('wakeUp', L.wakeUp));
  }
  function wakeUp(grumpy) {
    zzz.classList.remove('show');
    setState('idle', 2000);
    if (grumpy) { say(pick('grumpy', L.grumpy)); N.aura && N.aura.woke(); }
  }

  // ---------- breaks: every hour of active time ----------
  N.activeMinute = (mins) => {
    if (!S.settings.breaks || mins < S.nextBreakAt) return;
    S.nextBreakAt = mins + 60;
    if (S.focusEnd || S.locked) return;
    breakReminder();
  };
  async function breakReminder() {
    const b = pick('breaks', L.breaks);
    if (b.kind === 'water') {
      const a = await ask(b.q, { timeout: 30000 });
      if (a) say(a === 'yes' ? b.yes : b.no);
      if (a === 'yes' && N.aura) N.aura.water();
    } else {
      setState('stretch', 6000);
      await say(b.q, { hold: 6000 });
      say(pick('stretchDone', L.stretchDone));
    }
  }
  N.breakReminder = breakReminder;

  // ---------- update ----------
  const tickers = []; // modules register (f, now) => void
  N.addTicker = (fn) => tickers.push(fn);
  function update(f, now) {
    const o = currentOutfit();
    if (o !== S.outfit) {
      S.outfit = o;
      if (S.lastOutfit && !S.override) { say(pick('fit', L.fitCheck)); S.smileUntil = now + 2000; sparkle(); }
      S.lastOutfit = o;
      N.aura && N.aura.wore(o);
    }
    if (now > S.nextBlink) { S.blinkUntil = now + 140; S.nextBlink = now + 2500 + Math.random() * 4000; }
    if (now > S.nextGlasses) { if (S.nextGlasses) S.glasses = !S.glasses; S.nextGlasses = now + (5 + Math.random() * 15) * 60000; }

    for (const t of tickers) t(f, now);

    if (S.insideHouse) {
      if (Date.now() > S.wakeAt) comeOut(false);
      return;
    }
    if (S.dragging) return;

    if (S.y > 0 || S.vy > 0) {
      S.vy -= 0.6 * f; S.y += S.vy * f;
      if (S.y <= 0) {
        const hard = S.vy < -12;
        S.y = 0; S.vy = 0;
        if (S.state === 'fall') { setState('idle', 1500); if (hard) say(pick('land', L.land)); }
        if (S.state === 'jump') setState('idle', 1200);
      }
      return;
    }

    if (S.state === 'sleep' && now >= S.stateUntil) { wakeUp(false); say(pick('wakeUp', L.wakeUp)); }
    if (now >= S.stateUntil && !S.locked && !['walk', 'sleep'].includes(S.state)) decide(now);

    if (S.state === 'walk') {
      const sp = speed() * f * (S.locked ? 1.3 : 1);
      const dx = S.targetX - S.x;
      if (Math.abs(dx) <= sp || now >= S.stateUntil) { S.x = Math.abs(dx) <= sp ? S.targetX : S.x; setState('idle', 1500 + Math.random() * 4000, S.locked); }
      else S.x += Math.sign(dx) * sp;
      if (now - S.frameAt > 220) { S.frame ^= 1; S.frameAt = now; }
    } else if (['dance', 'wave', 'stretch', 'eat'].includes(S.state)) {
      if (now - S.frameAt > (S.state === 'eat' ? 180 : 260)) { S.frame ^= 1; S.frameAt = now; }
    }
    S.mouthOpen = me.typing && Math.floor(now / 110) % 2 === 0;

    // cursor resting near the floor for 4 s -> come and look
    if (S.settings.followCursor !== false && !S.cursorChecked && now - S.cursorMovedAt > 4000) {
      S.cursorChecked = true;
      if (S.cursor.y > S.geo.floorY - 160 && S.cursor.y < S.geo.floorY && !S.locked && !me.shown && S.state !== 'sleep' && Math.random() < 0.3) {
        lookAtCursor();
      }
    }
    chatter(now);
  }
  async function lookAtCursor() {
    const tok = ++S.seq;
    await N.goTo(S.cursor.x - CS - 30);
    if (tok === S.seq) say(pick('look', L.lookingAt));
  }

  // ---------- render ----------
  function poseNow(now) {
    const p = { blink: now < S.blinkUntil, glasses: S.glasses, smile: now < S.smileUntil, talk: S.mouthOpen, t: now };
    const rain = S.weather && S.weather.rain && S.settings.weatherReactions !== false && (!N.scene || !N.scene() || N.scene() === 'rain');
    const hot = S.weather && S.weather.temp >= 33 && S.settings.weatherReactions !== false;
    if (hot) p.sweat = true;
    if (S.dragging) return Object.assign(p, { name: 'armsUp', talk: true });
    switch (S.state) {
      case 'walk': case 'goingHome': return Object.assign(p, { name: 'walk', frame: S.frame, umbrella: rain && !S.locked });
      case 'dance': return Object.assign(p, { name: 'dance', frame: S.frame, smile: !p.talk });
      case 'wave': return Object.assign(p, { name: 'wave', frame: S.frame, smile: !p.talk });
      case 'jump': case 'fall': case 'sign': case 'waitFood': case 'armsUpBrief': return Object.assign(p, { name: 'armsUp' });
      case 'fist': return Object.assign(p, { name: 'fist', smile: !p.talk });
      case 'stretch': return Object.assign(p, { name: S.frame ? 'armsUp' : 'stand', blink: !S.frame });
      case 'eat': return Object.assign(p, { name: 'stand', talk: S.frame === 1, smile: S.frame === 0 });
      case 'prop': case 'focus': return Object.assign(p, { name: S.prop });
      case 'sleep': return Object.assign(p, { name: 'stand', blink: true, lying: { pillow: true, blanket: true } });
      case 'pushups': return Object.assign(p, { name: 'stand', lying: { pushup: S.frame } });
      case 'game': return Object.assign(p, { name: S.gameMoving ? 'walk' : 'armsUp', frame: S.frame, smile: true });
      default: return Object.assign(p, { name: rain ? 'umbrella' : 'stand' });
    }
  }
  function render(now) {
    if (S.insideHouse) return;
    const p = poseNow(now);
    const steam = p.name === 'coffee' ? Math.floor(now / 250) % 3 : 0;
    const sweat = p.sweat ? Math.floor(now / 300) % 2 : 0;
    const key = [S.outfit, p.name, p.frame | 0, p.blink, p.talk, p.smile, p.glasses, steam, sweat, p.umbrella, JSON.stringify(p.lying || 0)].join('|');
    if (key !== S.lastKey) {
      S.lastKey = key;
      ctx.clearRect(0, 0, CS, CS);
      if (p.lying) { ctx.save(); ctx.translate(1, 8); Art.renderPerson(ctx, null, S.outfit, p, Object.assign({ lying: true }, p.lying)); ctx.restore(); }
      else { ctx.save(); ctx.translate(PX, PY); Art.drawPerson(ctx, null, S.outfit, p); ctx.restore(); }
    }
    const top = charTop();
    root.style.transform = `translate(${Math.round(S.x)}px, ${Math.round(top)}px)`;
    if (S.sign) signEl.style.transform = `translate(${Math.round(S.x + CS - signEl.offsetWidth / 2)}px, ${Math.round(top - 30)}px)`;
    if (S.state === 'sleep') zzz.style.transform = `translate(${Math.round(S.x + 30)}px, ${Math.round(top + 10)}px)`;
    for (const b of bubbles) if (b.shown) b.place();
  }
  function sparkle() {
    const el = document.createElement('div'); el.className = 'sparkle'; el.textContent = '✦';
    el.style.left = (S.x + CS + 26) + 'px'; el.style.top = (charTop() + 20) + 'px';
    document.body.appendChild(el);
    el.animate([{ transform: 'scale(.3) rotate(0)', opacity: 1 }, { transform: 'scale(1.4) rotate(90deg)', opacity: 0 }], { duration: 900 }).onfinish = () => el.remove();
  }
  N.sparkle = sparkle;

  // ---------- house ----------
  let houseKey = '', twinkle = 0, twinkleAt = 0;
  function isNight() { const h = new Date().getHours(); return h >= 19 || h < 7; }
  function drawHouse(now = performance.now()) {
    if (!houseOn()) { houseEl.style.display = 'none'; return; }
    houseEl.style.display = '';
    const night = isNight();
    if (S.settings.houseLights && night && now - twinkleAt > 900) { twinkle++; twinkleAt = now; }
    const o = {
      doorOpen: now < S.doorOpenUntil, lit: S.insideHouse || night, night, twinkle,
      roof: S.settings.houseRoof, wall: S.settings.houseWall, plant: S.settings.housePlant !== false,
      lights: !!S.settings.houseLights, flag: S.settings.houseFlag !== false, snow: N.scene && N.scene() === 'snow',
    };
    const key = JSON.stringify(o);
    if (key !== houseKey) { houseKey = key; hctx.clearRect(0, 0, Art.HOUSE_W, Art.HOUSE_H); Art.drawHouse(hctx, o); }
    const r = houseRect();
    houseEl.style.transform = `translate(${r.x}px, ${r.y}px)`;
  }
  N.drawHouse = drawHouse;
  N.houseRect = houseRect;
  function placeSmoke() { const r = houseRect(); smoke.style.transform = `translate(${r.x + 43 * HOUSE_SCALE - 6}px, ${r.y + 2}px)`; }

  // ---------- scheduler: one loop, adaptive frame rate ----------
  const busy = new Set();           // reasons to run every screen refresh
  const wants = new Map();          // reason -> max delay in ms (modules ask for a frame rate)
  N.busy = busy;
  N.want = (reason, ms) => { if (ms == null) wants.delete(reason); else wants.set(reason, ms); wake(); };
  let timer = null, raf = null, last = performance.now();
  function frameDelay() {
    let d;
    if (busy.size || S.dragging || S.y > 0 || ['dance', 'wave', 'eat', 'pushups', 'stretch'].includes(S.state) || me.typing) d = 0;
    else if (S.state === 'walk' || S.state === 'goingHome') d = 33;
    else if (S.state === 'sleep' || S.insideHouse) d = 333;
    else d = 100;
    for (const v of wants.values()) d = Math.min(d, v);
    for (const b of bubbles) if (b.typing) d = 0;
    if (S.settings.showChar === false) d = Math.max(d, wants.size ? 0 : 1000);
    return d && S.onBattery ? d * 1.5 : d;
  }
  function tick() {
    timer = raf = null;
    const now = performance.now();
    const f = Math.min(now - last, 250) / 16.67;   // frame-time factor: same speed at any fps
    last = now;
    if (S.settings.showChar !== false) { update(f, now); render(now); }
    else for (const t of tickers) t(f, now);
    drawHouse(now);
    hover();
    schedule();
  }
  function schedule() {
    if (timer || raf) return;
    const d = frameDelay();
    if (d === 0) raf = requestAnimationFrame(tick); else timer = setTimeout(tick, d);
  }
  function wake() { if (timer) { clearTimeout(timer); timer = null; } if (!raf) raf = requestAnimationFrame(tick); }
  N.wake = wake;

  // ---------- hit testing + click-through ----------
  const hitTargets = N.hitTargets = [];   // functions returning {x,y,w,h} or null
  const nearTargets = N.nearTargets = []; // things that want fast cursor polling when the mouse is near
  function inR(p, r, pad = 0) { return r && p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad; }
  N.inR = inR;
  function hover() {
    const p = S.cursor;
    let over = false, near = false;
    if (S.settings.showChar !== false && !S.insideHouse) {
      const cr = charRect();
      over = inR(p, cr); near = inR(p, cr, 120);
    }
    for (const b of bubbles) if (b.rect) { if (inR(p, b.rect)) over = true; if (inR(p, b.rect, 60)) near = true; }
    if (houseOn()) { const hr = houseRect(); if (inR(p, hr)) over = true; if (inR(p, hr, 60)) near = true; }
    for (const t of hitTargets) { const r = t(); if (r && inR(p, r)) over = true; if (r && inR(p, r, 100)) near = true; }
    for (const t of nearTargets) if (t(p)) near = true;
    if (S.dragging || N.captureAll) over = near = true;
    if (over !== S.clickable) { S.clickable = over; K.send('set-clickable', over); }
    const mode = near ? 'fast' : (S.settings.showChar === false && !wants.size) ? 'hidden' : 'normal';
    if (mode !== S.pollMode) { S.pollMode = mode; K.send('set-poll', mode); }
  }
  N.hover = hover;

  // ---------- input ----------
  K.on('cursor', (c) => {
    S.cursor = c; S.cursorMovedAt = performance.now(); S.cursorChecked = false;
    if (S.dragging) { S.x = c.x - S.dragDX; S.y = Math.max(0, S.geo.floorY - (c.y - S.dragDY) - CS * SCALE); }
    hover();
    emit('cursor', c);
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || N.captureAll) return;
    S.downAt = { x: e.clientX, y: e.clientY };
    S.dragDX = e.clientX - S.x; S.dragDY = e.clientY - charTop();
    e.preventDefault();
  });
  houseEl.addEventListener('click', () => {
    if (S.insideHouse) { tone(180, 0.06); tone(180, 0.06, 0.15); comeOut(true); }
    else say('Mi casa. Welcome.');
  });
  window.addEventListener('mousemove', (e) => {
    S.cursor = { x: e.clientX, y: e.clientY };
    if (S.downAt && !S.dragging && Math.hypot(e.clientX - S.downAt.x, e.clientY - S.downAt.y) > 5 && !S.locked) {
      S.dragging = true; busy.add('drag');
      if (S.state === 'sleep') zzz.classList.remove('show');
      say(pick('drag', L.drag));
    }
    if (S.dragging) {
      S.x = Math.max(-20, Math.min(S.geo.width - CS * SCALE + 20, e.clientX - S.dragDX));
      S.y = Math.max(0, S.geo.floorY - (e.clientY - S.dragDY) - CS * SCALE);
      wake();
    }
  });
  window.addEventListener('mouseup', () => {
    if (S.dragging) { S.dragging = false; busy.delete('drag'); S.vy = 0; setState('fall', 5000); }
    else if (S.downAt) onClick();
    S.downAt = null;
  });

  function onClick() {
    const now = performance.now();
    S.clickTimes = S.clickTimes.filter((t) => now - t < 8000); S.clickTimes.push(now);
    N.aura && N.aura.click(S.clickTimes.length);
    if (S.clickTimes.length >= 10) { S.clickTimes = []; return say(pick('rage', L.rage)); }
    if (emit('charClick').some(Boolean)) return;           // a module handled it (feeding, game, ...)
    if (S.state === 'sleep') return wakeUp(true);
    if (S.todo && S.sign) {
      say(pick('todoDone', L.todo.done)); showSign(null); S.todo = null; save('todo', null);
      N.aura && N.aura.todoDone(); setState('dance', 3000); return;
    }
    if (N.openPanel) { N.openPanel(); if (!S.locked && !S.focusEnd) { setState('wave', 1400); S.smileUntil = now + 2000; } return; }
    if (S.focusEnd) return say('Shh. Focus mode. ' + signText.textContent.slice(6) + ' left.');
    if (S.locked) return;
    S.seq++;
    S.vy = 9; S.y = 0.01; setState('jump', 3000);
    S.smileUntil = now + 3000;
    say(pick('greet', L.greet), { hold: 1400 }).then(() => {
      const r = Math.random();
      if (r < 0.45) askQuestion(); else if (r < 0.8) offerJoke();
      else ask('Coffee catching game?').then((a) => a === 'yes' && runAction('game'));
    });
  }

  // ---------- noticing apps (Windows: main.js watches the foreground app) ----------
  const APP_CATS = [
    ['browser', /^(chrome|msedge|firefox|brave|opera|vivaldi|arc|safari)$/i],
    ['spotify', /^spotify$/i],
    ['design', /^(photoshop|illustrator|afterfx|adobe premiere pro|premiere|figma|lightroom|indesign|canva|davinci|resolve|blender|clipchamp)$/i],
    ['claude', /^claude$/i],
    ['meeting', /^(zoom|ms-teams|teams|webex|ciscowebex|skype)$/i],
    ['chat', /^(whatsapp|discord|slack|telegram|signal|messenger)$/i],
    ['excel', /^excel$/i],
    ['code', /^(code|cursor|windsurf|idea64|pycharm64|webstorm64|devenv|sublime_text|notepad\+\+|windowsterminal|powershell|pwsh|cmd)$/i],
  ];
  K.on('app', (name) => {
    if (!S.settings.noticeApps || !name) return;
    const now = Date.now();
    if (name === S.app.name) {
      if (!S.app.askedLocked && now - S.app.since > 25 * 60000 && !S.focusEnd && !S.locked && !me.shown) {
        S.app.askedLocked = true;
        ask(L.apps.lockedOrCooked).then((a) => a && say(a === 'yes' ? 'Locked in. Respect.' : 'Cooked. Take a break, sahbi.'));
      }
      return;
    }
    const cat = (APP_CATS.find(([, re]) => re.test(name)) || [''])[0];
    S.app = { name, cat, since: now, lastComment: S.app.lastComment, askedLocked: false };
    if (!cat || S.focusEnd || N.quiet() || S.locked || me.shown || now - S.app.lastComment < 120000 || Math.random() > 0.35) return;
    S.app.lastComment = now;
    say(pick('app-' + cat, L.apps[cat]));
  });

  // ---------- weather: Open-Meteo for Paris every 30 minutes ----------
  let weatherTimer = null;
  async function fetchWeather(announce) {
    clearTimeout(weatherTimer);
    weatherTimer = setTimeout(fetchWeather, 30 * 60000);
    try {
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${PARIS.lat}&longitude=${PARIS.lon}&current=temperature_2m,precipitation,rain,showers,snowfall,weather_code,is_day&timezone=auto`;
      const j = await (await fetch(u)).json();
      const c = j.current || {};
      const wasRain = S.weather && S.weather.rain;
      const w = { temp: c.temperature_2m, rain: (c.rain || 0) + (c.showers || 0) > 0.05 || [51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(c.weather_code), snow: (c.snowfall || 0) > 0, code: c.weather_code, at: Date.now() };
      S.weather = w; N.weather = w;
      emit('weather', w, wasRain);
      updateScene();
      if (S.settings.weatherReactions === false) return;
      if (announce || (Math.random() < 0.4 && !N.quiet())) {
        const k = w.rain ? 'rain' : w.temp >= 30 ? 'hot' : w.temp <= 8 ? 'cold' : 'nice';
        if (announce) say(`Paris: ${Math.round(w.temp)}°C. ` + pick('w-' + k, L.weather[k]));
        else if (!me.shown && !S.locked) say(pick('w-' + k, L.weather[k]));
      }
    } catch (e) { if (announce) say('Weather check failed. No internet?'); }
  }
  N.fetchWeather = fetchWeather;

  // ---------- battery (laptops; desktops skip this) ----------
  if (navigator.getBattery) navigator.getBattery().then((b) => {
    let warned = 0;
    const upd = (ev) => {
      S.onBattery = !b.charging;
      if (S.settings.battery === false || b.level === 1 && b.charging && !ev) return;
      if (ev === 'charging' && b.charging) { setState('dance', 4000); say(pick('plug', L.battery.plugged)); warned = 0; return; }
      if (!b.charging && b.level < 0.1 && warned < 2) { warned = 2; S.override = null; say(pick('crit', L.battery.critical)); setState('dance', 2500); }
      else if (!b.charging && b.level < 0.2 && warned < 1) { warned = 1; say(pick('low', L.battery.low)); }
    };
    upd(); b.addEventListener('chargingchange', () => upd('charging')); b.addEventListener('levelchange', () => upd());
  }).catch(() => {});

  // ---------- settings / geometry / power / tray ----------
  function applySettings(s) {
    S.settings = Object.assign({}, s || {});
    root.style.display = S.settings.showChar === false || S.insideHouse ? 'none' : '';
    if (S.settings.showChar === false) me.hide();
    S.lastKey = ''; houseKey = '';
    wake();
    emit('settings', S.settings);
    updateScene();
  }
  N.setSetting = (k, v) => { S.settings[k] = v; K.send('set-setting', k, v); applySettings(S.settings); };
  K.on('geometry', (g) => { S.geo = g; S.x = Math.max(floorMin(), Math.min(floorMax(), S.x)); S.lastKey = ''; houseKey = ''; placeSmoke(); wake(); });
  K.on('settings', applySettings);
  K.on('power', (p) => { S.onBattery = !!p.onBattery; });
  K.on('tray-click', () => { if (N.togglePanel) N.togglePanel(); else runAction('wave'); });
  K.on('action', (a) => { if (a && a.name) runAction(a.name, a.arg); });

  // ---------- start ----------
  Promise.all([K.invoke('get-settings'), K.invoke('get-info')]).then(([s, info]) => {
    S.onBattery = !!(info && info.onBattery);
    N.info = info || {};
    applySettings(s);
    S.x = floorMin() + (floorMax() - floorMin()) * 0.4;
    S.outfit = currentOutfit(); S.lastOutfit = S.outfit;
    if (S.todo) setTimeout(() => holdSign(S.todo.toUpperCase(), 8000), 6000);
    setState('wave', 2600);
    setTimeout(() => say(pick('greet', L.greet)), 400);
    fetchWeather(false);
    K.send('loaded');
    schedule();
    N.started = true;
    emit('start');
  });
})();
