// work.js: the productive side of Nadhem, in the overlay. Reads the shared data (tasks, focus, habits, reminders)
// that the control panel edits, and makes him react: focus timer on his sign, task and reminder alerts at the time,
// habit nudges, prayer times (optional), celebrations, a morning plan and an evening recap. Click him: panel opens.
(function () {
  'use strict';
  const N = window.Nadhem, S = N.S, K = window.kimbo, W = window.Work, L = window.LINES.work;
  const pick = (k, arr) => N.pick('w-' + k, arr);
  const fill = (str, o) => String(str).replace(/\{(\w+)\}/g, (_, k) => (o[k] == null ? '' : o[k]));

  let data = {};
  const D = (k, def) => (data[k] == null ? def : data[k]);
  const tasks = () => D('tasks', []);
  const habits = () => D('habits', W.DEFAULT_HABITS);
  const focusCfg = () => Object.assign({ work: 25, brk: 5, long: 15, every: 4, hush: true, autoBreak: true }, D('focus', {}));
  function patch(k, v) { data[k] = v; K.send('data-patch', k, v); onData(k, v, true); }
  function logToday(fn) { const k = W.dayKey(), log = Object.assign({}, D('log', {})); log[k] = fn(Object.assign({ focus: 0, sessions: 0 }, log[k] || {})); patch('log', log); }

  // ---------- the panel opens when you click him ----------
  N.openPanel = (tab) => { const r = N.charRect(); K.send('toggle-panel', Math.round(r.x + r.w / 2), tab || null); };
  const idleSecs = () => K.invoke('get-idle').catch(() => 0);

  // ---------- alerts: one at a time, with a jingle and buttons ----------
  let queue = Promise.resolve();
  function alert(text, buttons, opts = {}) {
    const job = queue.then(async () => {
      if (S.settings.showChar === false) return null;
      for (let i = 0; i < 40 && N.me.shown && N.me.btns.style.display === 'flex'; i++) await N.sleep(500);   // someone else is asking
      if (S.state === 'sleep') N.setState('idle', 1500);
      if (S.settings.sounds !== false) N.jingle();
      if (!S.locked && !S.dragging) N.setState('wave', 2200);
      return N.say(text, buttons ? { buttons, timeout: opts.timeout || 60000 } : { hold: opts.hold || 5000 });
    });
    queue = job.catch(() => {});
    return job;
  }

  // ---------- focus: data.focusRun = {phase: work|break, mins, endsAt, paused, round, long, taskId, taskText, stop} ----------
  let run = null, focusTimer = null, completing = false;
  N.focusQuiet = () => !!(run && run.phase === 'work' && focusCfg().hush !== false);
  const leftMs = (r) => (r.paused != null ? r.paused : Math.max(0, (r.endsAt || 0) - Date.now()));
  function startRun(round, taskId) {
    const c = focusCfg(), t = tasks().find((x) => x.id === taskId);
    patch('focusRun', { phase: 'work', mins: c.work, startedAt: Date.now(), endsAt: Date.now() + c.work * 60000, taskId: t ? t.id : null, taskText: t ? t.text : null, round: round || 1 });
  }
  function applyRun(next, prev) {
    run = next;
    if (!run) { clearInterval(focusTimer); focusTimer = null; if (prev) leaveFocus(); return; }
    if (run.stop) { clearInterval(focusTimer); focusTimer = null; run = null; leaveFocus(); N.say(pick('stopped', L.stopped)); patch('focusRun', null); return; }
    const fresh = !prev || prev.phase !== run.phase || prev.startedAt !== run.startedAt;
    if (fresh && run.phase === 'work') {
      S.seq++; N.me.finish(null);
      S.prop = 'laptop'; N.setState('focus', 6 * 3600e3, true);
      const o = { min: run.mins, task: run.taskText, round: run.round };
      N.say(fill(pick(run.taskText ? 'on' : 'start', run.taskText ? L.focusOn : L.focusStart), o), { hold: 2600 });
    }
    if (fresh && run.phase === 'break') {
      S.focusEnd = 0; S.locked = false; N.setState('stretch', 6000);
      N.say(fill(pick('brk', L.breakStart), { min: run.mins }), { hold: 3200 });
    }
    if (!focusTimer) focusTimer = setInterval(focusTick, 1000);
    focusTick();
  }
  function leaveFocus() { S.focusEnd = 0; N.showSign(null); S.locked = false; if (S.state === 'focus') N.setState('idle', 1500); }
  function focusTick() {
    if (!run || completing) return;
    const left = leftMs(run), m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
    const label = run.paused != null ? 'PAUSED' : run.phase === 'work' ? 'FOCUS' : 'BREAK';
    N.showSign(`${label} ${W.pad(m)}:${W.pad(s)}`, true);
    if (run.phase === 'work') { S.focusEnd = Date.now() + Math.max(1000, left); if (S.state !== 'focus' && !S.dragging && S.y === 0 && !N.me.shown) { S.prop = 'laptop'; N.setState('focus', 6 * 3600e3, true); } }
    if (left <= 0 && run.paused == null && !completing) complete();
  }
  async function complete() {
    completing = true;
    const r = run, c = focusCfg();
    try {
      if (r.phase === 'work') {
        logToday((l) => Object.assign(l, { focus: l.focus + r.mins, sessions: l.sessions + 1 }));
        N.aura && N.aura.focus();
        const long = (r.round || 1) % c.every === 0, mins = long ? c.long : c.brk;
        S.focusEnd = 0; S.locked = false; N.showSign('DONE!', true);
        if (S.settings.sounds !== false) N.jingle();
        N.setState('dance', 4000);
        await N.say(fill(pick('end', L.focusEnd), { round: r.round || 1 }), { hold: 2400 });
        const t = r.taskId && tasks().find((x) => x.id === r.taskId && !x.done);
        if (t && (await N.ask(`Did you finish "${t.text.slice(0, 40)}"?`, { timeout: 20000 })) === 'yes') markDone(t.id);
        if (c.autoBreak) patch('focusRun', { phase: 'break', mins, long, startedAt: Date.now(), endsAt: Date.now() + mins * 60000, round: r.round, taskId: r.taskId, taskText: r.taskText });
        else { patch('focusRun', null); }
      } else {
        patch('focusRun', null);
        const a = await alert(fill(pick('brkEnd', L.breakEnd), { round: (r.round || 1) + 1 }), [{ label: 'GO', value: 'yes' }, { label: 'LATER', value: 'no' }], { timeout: 120000 });
        if (a === 'yes' && !run) startRun((r.round || 1) + 1, r.taskId);
      }
    } finally { completing = false; }
  }
  N.actions.focus = () => (run ? patch('focusRun', Object.assign({}, run, { stop: true })) : startRun(1));
  N.stopFocus = () => run && patch('focusRun', Object.assign({}, run, { stop: true }));
  N.startFocus = startRun;

  // ---------- tasks: celebrate what gets done (from the panel or from a bubble) ----------
  let doneIds = null;
  function markDone(id) { patch('tasks', tasks().map((t) => (t.id === id ? Object.assign({}, t, { done: true, doneAt: Date.now() }) : t))); }
  function celebrate(list) {
    const now = new Set(list.filter((t) => t.done).map((t) => t.id));
    if (doneIds) {
      const fresh = list.filter((t) => t.done && !doneIds.has(t.id) && t.doneAt && Date.now() - t.doneAt < 60000);
      if (fresh.length) {
        fresh.forEach(() => N.aura && N.aura.todoDone());
        if (S.todo && fresh.some((t) => t.text.toUpperCase() === String(S.todo).toUpperCase() || t.text === S.todo)) N.runAction('clearSign');
        const left = W.todayTasks(list).length;
        if (!S.locked && !S.dragging) N.setState('dance', 3000);
        N.say(left === 0 && list.some((t) => t.done && t.due === W.dayKey()) ? pick('all', L.allDone) : pick('done', L.taskDone));
      }
    }
    doneIds = now;
  }

  // ---------- data in ----------
  function onData(k, v, local) {
    data[k] = v;
    if (k === 'focusRun') { const prev = run; applyRun(v ? Object.assign({}, v) : null, prev); }
    if (k === 'tasks') celebrate(v || []);
  }
  K.on('data', (k, v) => { if (JSON.stringify(data[k]) !== JSON.stringify(v)) onData(k, v, false); });

  // ---------- alerts at the time: tasks with a time, reminders, prayer ----------
  const shown = new Set();
  function checkAlerts() {
    const now = new Date(), today = W.dayKey(now), t0 = W.hm(now);
    if (S.settings.reminders !== false) {
      for (const t of tasks()) {
        const key = `${t.due} ${t.time}`;
        if (t.done || !t.time || t.due !== today || t.time > t0 || t.notified === key) continue;
        if (W.hm(new Date(now - 2 * 3600e3)) > t.time && now.getHours() >= 2) { setTask(t.id, { notified: key }); continue; }   // over 2h late: don't shout
        setTask(t.id, { notified: key });
        alert(fill(pick('due', L.taskDue), { task: t.text, time: t.time }), [{ label: 'DONE', value: 'done' }, { label: '+15 MIN', value: 'snooze' }]).then((a) => {
          if (a === 'done') markDone(t.id);
          if (a === 'snooze') { const d = new Date(Date.now() + 15 * 60000); setTask(t.id, { due: W.dayKey(d), time: W.hm(d), notified: null }); N.say(pick('snz', L.snoozed)); }
        });
      }
      let changed = false;
      const rs = D('reminders', []).map((r) => {
        if (!W.reminderDue(r, now)) return r;
        changed = true;
        alert(fill(pick('rem', L.reminder), { text: r.text }), [{ label: 'OK', value: 'ok' }, { label: '+10 MIN', value: 'snooze' }]).then((a) => {
          if (a === 'snooze') { const d = new Date(Date.now() + 10 * 60000); patch('reminders', D('reminders', []).concat({ id: W.uid(), text: r.text, date: W.dayKey(d), time: W.hm(d), repeat: 'once', createdAt: Date.now() - 120000 })); }
        });
        return Object.assign({}, r, r.repeat === 'once' ? { fired: true } : { lastFired: today });
      });
      if (changed) patch('reminders', rs.filter((r) => !(r.repeat === 'once' && r.fired && Date.now() - (r.createdAt || 0) > 7 * 86400e3)));
    }
    if (S.settings.prayer) {
      const pt = W.prayerTimes(now, undefined, undefined, S.settings.prayerMethod);
      for (const [k, name] of W.PRAYERS) {
        const id = today + k;
        if (!pt[k] || shown.has(id) || pt[k] > t0 || W.hm(new Date(now - 10 * 60000)) > pt[k]) continue;
        shown.add(id); alert(fill(pick('pr', L.prayer), { name, time: pt[k] }), null, { hold: 6000 });
      }
    }
  }
  const setTask = (id, o) => patch('tasks', tasks().map((t) => (t.id === id ? Object.assign({}, t, o) : t)));

  // ---------- habit nudges (they replace the old hourly break reminder) ----------
  N.activeMinute = () => {};
  const lastNudge = {}; let lastAny = Date.now();
  async function checkHabits() {
    if (S.settings.habitReminders === false || N.quiet() || (run && run.phase === 'work') || N.busyWithSomething() || N.me.shown) return;
    if (Date.now() - lastAny < 8 * 60000) return;
    const h = new Date().getHours(), log = (D('habitLog', {})[W.dayKey()] || {});
    const due = habits().filter((x) => x.on && x.every > 0 && h >= x.from && h < x.to && (log[x.id] || 0) < x.target)
      .filter((x) => Date.now() - (lastNudge[x.id] || (lastNudge[x.id] = Date.now())) >= x.every * 60000);
    if (!due.length || (await idleSecs()) > 300) return;
    const x = due[0], n = log[x.id] || 0;
    lastNudge[x.id] = lastAny = Date.now();
    if (x.id === 'stretch') N.setState('stretch', 5000);
    const q = fill(L.habitAsk[x.id] || L.habitAsk.other, { name: x.name, n, t: x.target });
    const a = await N.ask(`${x.icon || ''} ${q}`.trim(), { timeout: 30000 });
    if (a !== 'yes') return;
    const k = W.dayKey(), all = Object.assign({}, D('habitLog', {})), day = Object.assign({}, all[k] || {});
    day[x.id] = (day[x.id] || 0) + 1; all[k] = day; patch('habitLog', all);
    if (x.id === 'water' && N.aura) N.aura.water(); else N.aura && N.aura.add(10, 'habit');
    N.say(fill(day[x.id] >= x.target ? pick('hd', L.habitDone) : pick('hy', L.habitYes), { name: x.name, n: day[x.id], t: x.target }));
  }

  // ---------- morning plan + evening recap ----------
  async function checkBrief() {
    if (S.settings.brief === false || N.busyWithSomething() || N.me.shown || run) return;
    const now = new Date(), h = now.getHours(), today = W.dayKey(now), b = D('brief', {});
    const weekend = now.getDay() === 0 || now.getDay() === 6;
    if (h >= 7 && h < 12 && b.morning !== today) {
      if ((await idleSecs()) > 120) return;
      patch('brief', Object.assign({}, b, { morning: today }));
      const list = W.todayTasks(tasks()), late = list.filter((t) => W.taskState(t) === 'late').length;
      const text = list.length ? fill(pick('m', L.morning), { n: list.length, s: list.length === 1 ? '' : 's', first: list[0].text }) + (late ? fill(L.morningLate, { late }) : '') : pick('mf', L.morningFree);
      const a = await alert(text, [{ label: 'OPEN PLAN', value: 'open' }, { label: 'OK', value: 'ok' }], { timeout: 45000 });
      if (a === 'open') N.openPanel(list.length ? 'today' : 'tasks');
      return;
    }
    if (h >= (weekend ? 20 : 18) && h < 23 && b.evening !== today) {
      const log = D('log', {})[today] || {}, done = tasks().filter((t) => t.done && t.doneAt && W.dayKey(new Date(t.doneAt)) === today).length;
      if (!done && !log.focus && !tasks().length) return;
      if ((await idleSecs()) > 120) return;
      patch('brief', Object.assign({}, b, { evening: today }));
      const verdict = done >= 3 || log.focus >= 90 ? pick('vg', L.verdictGood) : done || log.focus ? pick('vo', L.verdictOk) : pick('vz', L.verdictZero);
      alert(fill(pick('e', L.evening), { done, focus: W.fmtMin(log.focus || 0), verdict }), [{ label: 'SEE DAY', value: 'open' }, { label: 'OK', value: 'ok' }], { timeout: 45000 })
        .then((a) => a === 'open' && N.openPanel('today'));
    }
  }

  // ---------- start ----------
  N.on('start', () => {
    K.invoke('get-data').then((d) => {
      data = Object.assign({}, d || {});
      doneIds = new Set(tasks().filter((t) => t.done).map((t) => t.id));
      const r = data.focusRun;
      if (r && r.endsAt && r.paused == null && Date.now() - r.endsAt > 60000) {   // ran out while the app was closed
        if (r.phase === 'work') logToday((l) => Object.assign(l, { focus: l.focus + r.mins, sessions: l.sessions + 1 }));
        patch('focusRun', null);
      } else if (r) setTimeout(() => applyRun(Object.assign({}, r), null), 3000);
      setInterval(checkAlerts, 15000); setTimeout(checkAlerts, 5000);
      setInterval(checkHabits, 60000);
      setInterval(checkBrief, 60000); setTimeout(checkBrief, 20000);
    });
  });
  N.work = { data: () => data, patch, alert, checkAlerts, checkHabits, checkBrief, startRun, markDone };
})();
