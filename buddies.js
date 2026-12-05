// buddies.js: visitors and their dialogue. Rename them after real friends and edit their scripts here.
// Script steps: ['b', text] buddy talks, ['n', text] Nadhem talks, ['dance'], ['hearts'], ['food', foodId]
(function () {
  'use strict';
  const N = window.Nadhem, S = N.S;

  const BUDDIES = {
    cousin: {
      name: 'Cousin', kind: 'person', outfit: 'cousin',
      look: { beardStyle: 'none', earringOn: false, hairStyle: 'buzz', skin: '#c99070', skinShade: '#a8714f', skinLight: '#dca584', skinDark: '#8c5a3e', iris: '#4a3020' },
      scripts: [
        [['b', 'Wa cousin! Labes?'], ['n', 'Labes hamdoulah! Chnowa jabek?'], ['b', 'Just visiting. Where is the good couscous?'], ['n', "Sahbi... at my mom's. In Tunis."]],
        [['b', 'Yo, you still working?'], ['n', 'Always.'], ['b', 'Unc behavior.'], ['n', 'Respectfully, leave.']],
        [['b', 'Dance battle. Now.'], ['n', 'You asked for it.'], ['dance'], ['b', 'Ok ok, you win.']],
      ],
      click: ['Wa cousin!', 'Lend me 20 euros?', 'Bro is locked in fr'],
    },
    friend: {
      name: 'Friend', kind: 'person', outfit: 'friend',
      look: { beardStyle: 'none', earringOn: false, hairStyle: 'long', hair: '#3a2418', hairHi: '#5a3a28', skin: '#e8bfa0', skinShade: '#cc9e7e', skinLight: '#f4d4ba', skinDark: '#b0846a', brow: '#3a2418', lip: '#c4545a', iris: '#4a3020' },
      scripts: [
        [['b', 'Hey you! Taking a break?'], ['n', 'For you? Always.'], ['hearts'], ['b', "Don't work too hard, ok?"]],
        [['b', 'Coffee later?'], ['n', 'Kahwa? Bien sûr.'], ['hearts'], ['b', "It's a date."]],
        [['b', 'Dance with me!'], ['n', "Let's go!"], ['hearts'], ['dance']],
      ],
      click: ['Hi!', 'Are you eating well?', 'Proud of you'],
      hearts: true,
    },
    delivery: {
      name: 'Delivery guy', kind: 'person', outfit: 'delivery',
      look: { earringOn: false, skin: '#a87050', skinShade: '#8a5638', skinLight: '#c08a68', skinDark: '#6e4430', beard: '#2a1c14', beardHi: '#3a2a20', stache: '#1c120c' },
      scripts: [
        [['b', 'Delivery for... Nadhem?'], ['n', "That's me!"], ['b', 'One mlewi, extra harissa.'], ['food', 'mlewi'], ['n', 'Ya3tik essa7a!']],
        [['b', 'Uber Eats!'], ['n', "I didn't order anything..."], ['b', 'Someone loves you. Shawarma.'], ['food', 'shawarma'], ['n', 'W.']],
        [['b', 'Pizza for the main character?'], ['n', 'Correct address.'], ['food', 'pizza'], ['b', 'Bon appétit!']],
      ],
      click: ['Five stars please', 'Wrong floor again...', "Où est l'ascenseur ?"],
    },
    zitouna: {
      name: 'Zitouna', kind: 'zitouna', size: { w: 40, h: 32 },
      scripts: [
        [['b', 'Mrrrp.'], ['n', 'Zitouna! Ya 3ini!'], ['b', '...'], ['n', 'Why the grumpy face?'], ['b', 'Meow.']],
        [['b', 'MEOW.'], ['n', 'Ok ok, food is coming.'], ['b', 'MEOW!!'], ['n', 'Sahbi, you ate an hour ago.']],
        [['b', '...'], ['lie'], ['n', 'He just lies down. In the middle of my screen.'], ['b', 'Purrr...']],
        [['b', 'Mrrp?'], ['n', 'Bsiss bsiss bsiss, Zitouna!'], ['b', '*slow blink*'], ['n', 'He loves me. Aura +1000.']],
        [['n', 'Zitouna, ija lehna!'], ['b', '*ignores you*'], ['lie'], ['n', 'Typical.']],
      ],
      click: ['Meow.', 'Mrrp?', '*grumpy stare*', 'Purrr...', '*slow blink*', 'MEOW.'],
      weight: 3,
    },
    dog: {
      name: 'Dog', kind: 'dog',
      scripts: [
        [['b', 'WOOF!'], ['n', 'Good boy! Who is a good boy?'], ['b', 'Woof woof!'], ['dance']],
        [['b', 'Woof?'], ['n', 'No, I have no food. Sorry.'], ['b', '...woof.']],
      ],
      click: ['Woof!', 'Arf arf!', '*wags tail*'],
    },
    pigeon: {
      name: 'Pigeon', kind: 'pigeon',
      scripts: [
        [['b', 'Coo.'], ['n', 'A Parisian pigeon. Classic.'], ['b', 'Coo coo.'], ['n', "Don't steal my croissant."]],
        [['b', 'Coo?'], ['n', 'Wesh le pigeon.'], ['b', 'COO.']],
      ],
      click: ['Coo.', 'Coo coo?', '*judges you*'],
    },
    robot: {
      name: 'Robot', kind: 'robot',
      scripts: [
        [['b', 'BEEP. HELLO HUMAN.'], ['n', 'Yo robot!'], ['b', 'SCANNING... AURA LEVEL: HIGH.'], ['n', 'I know.']],
        [['b', 'DANCE.EXE LOADED'], ['n', 'Show me what you got'], ['dance'], ['b', 'BEEP BOOP. W.']],
      ],
      click: ['BEEP.', 'BOOP.', 'ERROR 404: CHILL NOT FOUND'],
    },
  };
  N.BUDDIES = BUDDIES;

  // ---------- one visitor at a time ----------
  let v = null; // { id, def, el, ctx, x, dir, state, frame, frameAt, blinkUntil, nextBlink, bubble, key }
  const SC = 2;
  const sizeOf = (def) => def.size || (def.kind === 'person' ? { w: 48, h: 54 } : { w: 32, h: 32 });

  function create(id) {
    const def = BUDDIES[id]; const sz = sizeOf(def);
    const el = document.createElement('canvas'); el.className = 'buddy'; el.width = sz.w; el.height = sz.h;
    el.style.width = sz.w * SC + 'px'; el.style.height = sz.h * SC + 'px';
    document.body.appendChild(el);
    const b = { id, def, el, ctx: el.getContext('2d'), sz, x: 0, dir: -1, state: 'walk', frame: 0, frameAt: 0, blinkUntil: 0, nextBlink: 0, key: '' };
    b.bubble = new N.Bubble(() => ({ cx: b.x + (sz.w * SC) / 2, top: S.geo.floorY - N.ground(b.x + sz.w) - sz.h * SC + (def.kind === 'person' ? 14 : 4) }), id);
    el.addEventListener('click', () => b.bubble.say(N.pick('bclick-' + id, def.click), { hold: 1800 }));
    return b;
  }
  N.hitTargets.push(() => (v ? { x: v.x + (v.def.kind === 'person' ? 16 : 0), y: S.geo.floorY - v.sz.h * SC, w: v.def.kind === 'person' ? 64 : v.sz.w * SC, h: v.sz.h * SC } : null));

  N.addTicker((f, now) => {
    if (!v) return;
    if (now > v.nextBlink) { v.blinkUntil = now + 140; v.nextBlink = now + 2000 + Math.random() * 4000; }
    if (v.state === 'walk') {
      const dx = v.target - v.x, sp = 1.5 * f;
      if (Math.abs(dx) <= sp) { v.x = v.target; v.state = 'stand'; if (v.arrive) { const a = v.arrive; v.arrive = null; a(); } }
      else { v.x += Math.sign(dx) * sp; v.dir = Math.sign(dx); }
      if (now - v.frameAt > 220) { v.frame ^= 1; v.frameAt = now; }
    } else if (v.state === 'dance') {
      if (now - v.frameAt > 260) { v.frame ^= 1; v.frameAt = now; }
    }
    const talk = v.bubble.typing && Math.floor(now / 110) % 2 === 0;
    const blink = now < v.blinkUntil;
    const key = [v.state, v.frame, talk, blink].join('|');
    if (key !== v.key) {
      v.key = key; v.ctx.clearRect(0, 0, v.sz.w, v.sz.h);
      if (v.def.kind === 'person') Art.drawPerson(v.ctx, v.def.look, v.def.outfit, { name: v.state === 'walk' ? 'walk' : v.state === 'dance' ? 'dance' : 'stand', frame: v.frame, talk, blink, smile: v.state === 'dance' });
      else if (v.def.kind === 'zitouna') Art.drawCreature(v.ctx, 'zitouna', { pose: v.state === 'walk' ? 'walk' : v.state === 'lie' ? 'lie' : 'sit', frame: v.frame, talk, blink });
      else Art.drawCreature(v.ctx, v.def.kind, { frame: v.state === 'stand' ? 0 : v.frame, talk, blink });
    }
    const flip = v.def.kind !== 'person' && v.dir < 0 && v.state === 'walk' ? ' scaleX(-1)' : '';
    v.el.style.transform = `translate(${Math.round(v.x)}px, ${Math.round(S.geo.floorY - N.ground(v.x + v.sz.w) - v.sz.h * SC)}px)${flip}`;
  });

  const walk = (x) => new Promise((res) => { v.target = x; v.state = 'walk'; v.arrive = res; N.want('buddy', 33); });

  async function visit(id) {
    if (v || S.insideHouse || N.focusActive() || (N.game && N.game.on)) return false;
    if (!(id && BUDDIES[id])) {
      const pool = Object.keys(BUDDIES).flatMap((k) => Array(BUDDIES[k].weight || 1).fill(k));
      id = pool[Math.floor(Math.random() * pool.length)];
    }
    if (S.state === 'sleep') N.setState('idle', 500);
    v = create(id);
    const tok = ++S.seq;
    N.me.finish(null);
    S.locked = true; N.setState('idle', 120000, true);
    const fromRight = N.center() < S.geo.width / 2;
    const w = v.sz.w * SC;
    v.x = fromRight ? S.geo.width + 10 : -w - 10;
    v.dir = fromRight ? -1 : 1;
    const standX = fromRight ? N.center() + 40 : N.center() - 40 - w;
    await walk(standX);
    N.want('buddy', null);
    v.dir = fromRight ? -1 : 1;
    const script = N.pick('bscript-' + id, v.def.scripts);
    for (const step of script) {
      if (tok !== S.seq || !v) break;
      const [kind, arg] = step;
      if (kind === 'b') await v.bubble.say(arg, { hold: 1900 });
      else if (kind === 'n') await N.say(arg, { hold: 1900 });
      else if (kind === 'dance') { v.state = 'dance'; S.locked = false; N.setState('dance', 4200); S.locked = true; await N.sleep(4200); v.state = 'stand'; N.setState('idle', 60000, true); }
      else if (kind === 'hearts') hearts();
      else if (kind === 'lie') { v.state = 'lie'; await N.sleep(1500); }
      else if (kind === 'food') { const food = window.LINES.foods.find((q) => q.id === arg); if (food) await giveFood(food); }
      await N.sleep(250);
    }
    N.aura && N.aura.met(id);
    if (v) {
      v.bubble.hide();
      await walk(fromRight ? S.geo.width + 20 : -w - 20);
      N.want('buddy', null);
      v.bubble.destroy(); v.el.remove(); v = null;
    }
    if (tok === S.seq || S.state === 'idle') { S.locked = false; N.setState('idle', 1500); }
    return true;
  }
  function hearts() {
    const cx = N.center() + (v ? (v.x + v.sz.w - N.center()) / 2 : 0);
    for (let i = 0; i < 7; i++) {
      const h = document.createElement('div'); h.className = 'heart'; h.textContent = '❤';
      h.style.left = (cx + (Math.random() - 0.5) * 60) + 'px'; h.style.top = (S.geo.floorY - 110) + 'px';
      document.body.appendChild(h);
      h.animate([{ transform: 'translateY(0) scale(.6)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${(Math.random() - 0.5) * 40}px, -110px) scale(1.2)`, opacity: 0 }], { duration: 1600 + Math.random() * 600, delay: i * 140 }).onfinish = () => h.remove();
    }
  }
  async function giveFood(food) {
    const el = document.createElement('div'); el.className = 'flying-food'; el.textContent = food.emoji;
    document.body.appendChild(el);
    const sx = v.x + v.sz.w, sy = S.geo.floorY - 70, m = N.mouth();
    await el.animate([{ transform: `translate(${sx - 16}px, ${sy - 16}px)` }, { transform: `translate(${(sx + m.x) / 2 - 16}px, ${Math.min(sy, m.y) - 70}px)` }, { transform: `translate(${m.x - 16}px, ${m.y - 16}px) scale(.5)` }], { duration: 700 }).finished;
    el.remove();
    S.locked = false; N.setState('eat', 1500); S.locked = true;
    await N.sleep(1500);
    N.setState('idle', 60000, true);
  }

  // ---------- schedule: every 10 to 20 minutes ----------
  function scheduleNext() { setTimeout(tryVisit, (10 + Math.random() * 10) * 60000); }
  async function tryVisit() {
    scheduleNext();
    if (S.settings.buddies === false || S.settings.showChar === false || S.locked || S.state === 'sleep' || S.insideHouse) return;
    visit();
  }
  N.on('start', scheduleNext);
  N.actions.buddy = (id) => visit(id === 'surprise' ? null : id).then((ok) => ok === false && N.say('Not now, busy.'));
  N.visitBuddy = visit;
})();
