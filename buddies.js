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
    amal: {
      name: 'Amal', kind: 'person', amal: true, hearts: true, weight: 3,
      rides: { walk: 3, scooter: 3, car: 2, heli: 1.2, jet: 0.6 },
      arrive: {
        scooter: [['b', 'Trottinette gang!'], ['n', 'Fais attention, habibti!']],
        car: [['b', 'Need a ride, beau gosse?'], ['n', 'Amal?! Whose car is this?'], ['b', 'Mine. Today.']],
        heli: [['b', 'I was in the neighbourhood.'], ['n', 'In a HELICOPTER?!'], ['b', 'Traffic in Paris, you know.']],
        jet: [['b', 'Just landed from Tunis!'], ['n', 'Private jet?! Main character energy.'], ['b', 'I brought you mlewi.'], ['food', 'mlewi']],
      },
      scripts: [
        [['b', 'Coucou habibi!'], ['n', 'Amal! Ya 3omri!'], ['hearts'], ['b', 'Tu manges bien au moins ?'], ['n', 'Euh... define "bien".']],
        [['b', 'Dance with me!'], ['n', 'Yalla!'], ['hearts'], ['dance'], ['b', 'Hahaha, you dance like a robot']],
        [['b', 'Take a break, you work too much.'], ['n', 'Five more minutes...'], ['b', 'Nadhem.'], ['n', 'Ok ok, break.'], ['hearts']],
        [['b', 'Did you drink water today?'], ['n', '...coffee counts?'], ['b', 'Non.'], ['n', 'Ok I will drink water.']],
        [['b', "Kahwa ? Je t'invite."], ['n', 'Bien sûr!'], ['hearts'], ['b', "It's a date."]],
        [['b', 'Tu me manques.'], ['n', "I'm right here, on your screen!"], ['hearts'], ['b', 'Not the same, habibi.']],
        [['b', 'How is Zitouna?'], ['n', 'Grumpy. As usual.'], ['b', 'Like his dad.'], ['n', 'Hey!']],
        [['b', 'Bravo mon cœur, I am proud of you.'], ['n', 'Yezzi, you make me shy.'], ['hearts']],
      ],
      click: ['Coucou!', 'Habibi ❤', 'Tu me manques', 'Bisous!', 'Drink water!', 'Bravo mon cœur', 'Yezzi men el khidma!'],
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
  let v = null;   // the visitor on screen
  let veh = null; // a parked car / helicopter / jet while its driver is out
  const SC = 2;
  const AA = window.AmalArt;
  const sizeOf = (def) => def.size || (def.kind === 'person' ? { w: 48, h: 54 } : { w: 32, h: 32 });
  const FORM_SIZE = (b) => (b.form && b.form !== 'person' ? AA.SIZES[b.form] : b.sz);
  const SPEED = { person: 1.5, scooter: 3.2, car: 5, heli: 4, jet: 6 };
  const ctxNow = () => { const w = S.settings.weatherReactions !== false ? N.weather : null; return { scene: N.scene ? N.scene() : null, raining: w && w.rain, cold: w && w.temp <= 8 }; };

  function create(id) {
    const def = BUDDIES[id]; const sz = sizeOf(def);
    const el = document.createElement('canvas'); el.className = 'buddy';
    document.body.appendChild(el);
    const b = { id, def, el, ctx: el.getContext('2d'), sz, x: 0, alt: 0, dir: -1, state: 'walk', frame: 0, frameAt: 0, blinkUntil: 0, nextBlink: 0, key: '', form: 'person' };
    b.look = def.amal ? Object.assign({}, AA.AMAL, AA.pickGlasses()) : def.look;
    b.outfit = def.amal ? AA.pickOutfit(ctxNow()) : def.outfit;
    b.bubble = new N.Bubble(() => { const fs = FORM_SIZE(b); return { cx: b.x + (fs.w * SC) / 2, top: S.geo.floorY - N.ground(b.x + fs.w) - b.alt - fs.h * SC + (b.form === 'person' && def.kind === 'person' ? 14 : 4) }; }, id);
    el.addEventListener('click', () => { b.bubble.say(N.pick('bclick-' + id, def.click), { hold: 1800 }); if (def.hearts) hearts(); });
    return b;
  }
  function buddyRect() {
    if (!v) return null;
    const fs = FORM_SIZE(v), person = v.form === 'person' && v.def.kind === 'person';
    return { x: v.x + (person ? 16 : 0), y: S.geo.floorY - N.ground(v.x + fs.w) - v.alt - fs.h * SC, w: person ? 64 : fs.w * SC, h: fs.h * SC };
  }
  N.hitTargets.push(buddyRect);

  function sizeCanvas(el, w, h) { if (el.width !== w || el.height !== h) { el.width = w; el.height = h; el.style.width = w * SC + 'px'; el.style.height = h * SC + 'px'; } }
  function drawVisitor(now) {
    const fs = FORM_SIZE(v); sizeCanvas(v.el, fs.w, fs.h);
    const talk = v.bubble.typing && Math.floor(now / 110) % 2 === 0;
    const blink = now < v.blinkUntil;
    const rotor = v.form === 'heli' ? Math.floor(now / 70) % 2 : 0;
    const key = [v.form, v.state, v.frame, talk, blink, rotor].join('|');
    if (key !== v.key) {
      v.key = key; v.ctx.clearRect(0, 0, fs.w, fs.h);
      const pose = { name: v.state === 'walk' ? 'walk' : v.state === 'dance' ? 'dance' : v.state === 'wave' ? 'wave' : 'stand', frame: v.frame, talk, blink, smile: v.def.amal ? !talk : v.state === 'dance' };
      if (v.form === 'scooter') AA.drawScooter(v.ctx, v.look, v.outfit, Object.assign(pose, { name: 'stand' }));
      else if (v.form === 'car') AA.drawCar(v.ctx, v.look, v.outfit, pose);
      else if (v.form === 'heli') AA.drawHeli(v.ctx, v.look, v.outfit, Object.assign(pose, { frame: rotor }));
      else if (v.form === 'jet') AA.drawJet(v.ctx);
      else if (v.def.kind === 'person') Art.drawPerson(v.ctx, v.look, v.outfit, pose);
      else if (v.def.kind === 'zitouna') Art.drawCreature(v.ctx, 'zitouna', { pose: v.state === 'walk' ? 'walk' : v.state === 'lie' ? 'lie' : 'sit', frame: v.frame, talk, blink });
      else Art.drawCreature(v.ctx, v.def.kind, { frame: v.state === 'stand' ? 0 : v.frame, talk, blink });
    }
    // art faces: people front, animals/scooter/car/heli right, jet left
    const flips = v.form === 'jet' ? v.dir > 0 : (v.form !== 'person' || v.def.kind !== 'person') && v.dir < 0 && (v.state === 'walk' || v.form !== 'person');
    v.el.style.transform = `translate(${Math.round(v.x)}px, ${Math.round(S.geo.floorY - N.ground(v.x + fs.w) - v.alt - fs.h * SC)}px)${flips ? ' scaleX(-1)' : ''}`;
  }
  function drawVeh(now) {
    const fs = AA.SIZES[veh.kind]; sizeCanvas(veh.el, fs.w, fs.h);
    const rotor = veh.kind === 'heli' && veh.spin ? Math.floor(now / 90) % 2 : 0;
    const key = veh.kind + rotor + veh.stairs;
    if (key !== veh.key) {
      veh.key = key; const c = veh.el.getContext('2d'); c.clearRect(0, 0, fs.w, fs.h);
      if (veh.kind === 'car') AA.drawCar(c, null, null, {});
      else if (veh.kind === 'heli') AA.drawHeli(c, null, null, { frame: rotor });
      else { AA.drawJet(c); if (veh.stairs) AA.drawStairs(c); }
    }
    const flip = veh.kind === 'jet' ? veh.dir > 0 : veh.dir < 0;
    veh.el.style.transform = `translate(${Math.round(veh.x)}px, ${Math.round(S.geo.floorY - fs.h * SC)}px)${flip ? ' scaleX(-1)' : ''}`;
  }

  N.addTicker((f, now) => {
    if (veh) drawVeh(now);
    if (!v) return;
    if (now > v.nextBlink) { v.blinkUntil = now + 140; v.nextBlink = now + 2000 + Math.random() * 4000; }
    if (v.state === 'walk') {
      const dx = v.target - v.x, sp = (SPEED[v.form] || 1.5) * f * (v.def.kind === 'person' || v.form !== 'person' ? 1 : 1);
      if (Math.abs(dx) <= sp) { v.x = v.target; v.alt = v.altTo; v.state = 'stand'; if (v.arrive) { const a = v.arrive; v.arrive = null; a(); } }
      else {
        v.x += Math.sign(dx) * sp; v.dir = Math.sign(dx);
        const p = 1 - Math.abs(v.target - v.x) / Math.max(1, Math.abs(v.target - v.x0));
        v.alt = v.alt0 + (v.altTo - v.alt0) * (v.ease ? v.ease(p) : p);
      }
      if (now - v.frameAt > 220) { v.frame ^= 1; v.frameAt = now; }
    } else if (v.state === 'dance') {
      if (now - v.frameAt > 260) { v.frame ^= 1; v.frameAt = now; }
    }
    drawVisitor(now);
  });

  // move to x (and to an altitude, for the helicopter and the jet)
  const walk = (x, alt = v.alt, ease) => new Promise((res) => { v.x0 = v.x; v.alt0 = v.alt; v.altTo = alt; v.ease = ease; v.target = x; v.state = 'walk'; v.arrive = res; N.want('buddy', v.form === 'person' ? 33 : 0); });
  function pickRide(rides) {
    const total = Object.values(rides).reduce((a, b) => a + b, 0); let r = Math.random() * total;
    for (const [k, w] of Object.entries(rides)) { if ((r -= w) <= 0) return k; }
    return 'walk';
  }
  function park(kind, x, dir) {
    const el = document.createElement('canvas'); el.className = 'vehicle';
    document.body.appendChild(el);
    veh = { kind, el, x, dir, key: '', spin: kind === 'heli', stairs: kind === 'jet' };
    N.want('veh', kind === 'heli' ? 60 : 200);
    if (kind === 'heli') setTimeout(() => { if (veh) { veh.spin = false; N.want('veh', 1000); } }, 2500);
  }
  function unpark() { if (veh) { veh.el.remove(); veh = null; N.want('veh', null); } }
  // where she steps out of each ride (sprite px from the vehicle's left, facing right)
  const DOOR = { car: 54, heli: 66, jet: 40 };

  async function visit(id, forceRide) {
    if (v || S.insideHouse || N.focusActive() || (N.game && N.game.on)) return false;
    if (!(id && BUDDIES[id])) {
      const pool = Object.keys(BUDDIES).flatMap((k) => Array(Math.round((BUDDIES[k].weight || 1) * 2)).fill(k));
      id = pool[Math.floor(Math.random() * pool.length)];
    }
    if (S.state === 'sleep') N.setState('idle', 500);
    v = create(id);
    const tok = ++S.seq;
    N.me.finish(null);
    S.locked = true; N.setState('idle', 120000, true);
    const fromRight = N.center() < S.geo.width / 2;
    const side = fromRight ? 1 : -1;
    const w = v.sz.w * SC;
    const standX = fromRight ? N.center() + 40 : N.center() - 40 - w;
    let ride = v.def.rides ? forceRide || pickRide(v.def.rides) : 'walk';
    const room = fromRight ? S.geo.width - N.center() : N.center();
    if (ride === 'jet' && room < 520) ride = 'heli';
    if (ride === 'heli' && room < 330) ride = 'car';
    if (ride === 'car' && room < 300) ride = 'scooter';
    v.ride = ride;
    v.dir = -side;

    if (ride === 'walk' || ride === 'scooter') {
      v.form = ride === 'scooter' ? 'scooter' : 'person';
      v.x = fromRight ? S.geo.width + 10 : -w - 10;
      await walk(standX);
    } else {
      const fs = AA.SIZES[ride], vw = fs.w * SC;
      // the ride stops with its door just beyond where she will stand
      const doorPx = (ride === 'jet' ? (fromRight ? DOOR.jet : fs.w - DOOR.jet) : (fromRight ? fs.w - DOOR[ride] : DOOR[ride])) * SC;
      const doorX = fromRight ? standX + w + 30 : standX - 30;
      const parkX = Math.max(-vw / 3, Math.min(S.geo.width - vw * 2 / 3, doorX - doorPx));
      v.form = ride;
      v.x = fromRight ? S.geo.width + 20 : -vw - 20;
      if (ride === 'heli') { v.alt = 320; await walk(parkX, 0, (p) => p * p); }
      else if (ride === 'jet') { v.alt = 140; await walk(parkX, 0, (p) => Math.min(1, p * 1.6)); }
      else await walk(parkX);
      if (tok !== S.seq) return cleanup(tok);
      park(ride, parkX, v.dir);
      v.form = 'person'; v.alt = 0;
      v.x = parkX + doorPx - w / 2; v.key = '';
      await N.sleep(400);
      await walk(standX);
    }
    N.want('buddy', null);
    v.dir = -side;
    const steps = [...(v.def.arrive && v.def.arrive[ride] || []), ...N.pick('bscript-' + id, v.def.scripts)];
    for (const step of steps) {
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
      if (veh) {
        // back to the ride, then off it goes
        const fs = AA.SIZES[veh.kind], vw = fs.w * SC;
        const doorPx = (veh.kind === 'jet' ? (fromRight ? DOOR.jet : fs.w - DOOR.jet) : (fromRight ? fs.w - DOOR[veh.kind] : DOOR[veh.kind])) * SC;
        await walk(veh.x + doorPx - w / 2);
        const kind = veh.kind, px = veh.x; unpark();
        v.form = kind; v.x = px; v.key = '';
        await N.sleep(300);
        const out = fromRight ? -vw - 40 : S.geo.width + 40;   // keep going the same way
        if (kind === 'heli') await walk(px + (out - px) * 0.25, 360, (p) => p);
        else if (kind === 'jet') await walk(out, 220, (p) => Math.max(0, p - 0.35) * 1.6);
        else await walk(out);
        if (kind === 'heli') await walk(out, 360);
      } else {
        await walk(fromRight ? S.geo.width + 20 : -w - 20);
      }
    }
    return cleanup(tok);
  }
  function cleanup(tok) {
    N.want('buddy', null); unpark();
    if (v) { v.bubble.destroy(); v.el.remove(); v = null; }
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
    if (S.settings.buddies === false || S.settings.showChar === false || N.quiet() || S.focusEnd || S.locked || S.state === 'sleep' || S.insideHouse) return;
    visit();
  }
  N.on('start', scheduleNext);
  N.actions.buddy = (id) => visit(id === 'surprise' ? null : id).then((ok) => ok === false && N.say('Not now, busy.'));
  N.visitBuddy = visit;
})();
