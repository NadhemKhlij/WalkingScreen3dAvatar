// panel.js: the control panel window (opened by clicking Nadhem or the tray icon).
// Tabs: Today, Tasks, Focus, Habits, Show (what is on screen), Do (activities). Data lives in main.js (data.json)
// and is shared with the overlay, which makes Nadhem react (reminders, focus sign, celebrations).
(function () {
  'use strict';
  const K = window.kimbo, W = window.Work;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const P = {
    settings: {}, data: {}, tab: 'today', filter: 'open', editTask: null, editHabit: null, ticker: null,
    draft: { text: '', due: 'today', date: '', time: '', prio: 2 },
  };
  const D = (k, def) => (P.data[k] == null ? def : P.data[k]);
  const tasks = () => D('tasks', []);
  const focusCfg = () => Object.assign({ work: 25, brk: 5, long: 15, every: 4, hush: true, autoBreak: true }, D('focus', {}));
  const habits = () => D('habits', W.DEFAULT_HABITS);
  function patch(key, value) { P.data[key] = value; K.send('data-patch', key, value); render(); }
  function setS(key, value) { P.settings[key] = value; K.send('panel-setting', key, value); render(); }
  const act = (name, arg) => K.send('panel-action', name, arg);
  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1600); }

  // ---------- tabs ----------
  const TABS = [['today', '☀', 'Today'], ['tasks', '✔', 'Tasks'], ['focus', '⏱', 'Focus'], ['habits', '💧', 'Habits'], ['view', '🏙', 'View'], ['show', '👁', 'Show'], ['do', '🎮', 'Do']];
  function renderTabs() {
    $('tabs').innerHTML = TABS.map(([id, ic, l]) => `<button data-tab="${id}" class="${P.tab === id ? 'on' : ''}"><i>${ic}</i>${l}</button>`).join('');
  }
  function render() {
    renderTabs();
    const d = new Date();
    $('sub').textContent = `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} · ${W.hm(d)}` + (P.settings.dnd ? ' · do not disturb' : '');
    const keep = document.activeElement && document.activeElement.id;
    const pos = keep && document.activeElement.selectionStart;
    const scroll = $('main').scrollTop;
    $('main').innerHTML = VIEWS[P.tab]();
    $('main').scrollTop = scroll;
    if (keep && $(keep)) { const el = $(keep); el.focus(); if (pos != null && el.setSelectionRange) try { el.setSelectionRange(pos, pos); } catch {} }
    tick();
    if (P.tab === 'view') drawThumbs();
  }

  // ---------- shared bits ----------
  function stats() {
    const today = W.dayKey(), log = D('log', {})[today] || {};
    const done = tasks().filter((t) => t.done && t.doneAt && W.dayKey(new Date(t.doneAt)) === today).length;
    const open = W.todayTasks(tasks()).length;
    const hl = D('habitLog', {})[today] || {};
    const hs = habits().filter((h) => h.on);
    const hp = hs.length ? Math.round((hs.reduce((a, h) => a + Math.min(1, (hl[h.id] || 0) / h.target), 0) / hs.length) * 100) : 0;
    return { done, open, focus: log.focus || 0, sessions: log.sessions || 0, habits: hp, streak: streak() };
  }
  function activeOn(key) {
    const l = D('log', {})[key] || {};
    return (l.focus || 0) > 0 || tasks().some((t) => t.done && t.doneAt && W.dayKey(new Date(t.doneAt)) === key);
  }
  function streak() {
    let n = 0, k = W.dayKey();
    if (!activeOn(k)) k = W.addDays(k, -1);
    while (activeOn(k) && n < 999) { n++; k = W.addDays(k, -1); }
    return n;
  }
  function weekBars(metric) {
    const today = W.dayKey(), rows = [];
    for (let i = 6; i >= 0; i--) {
      const k = W.addDays(today, -i), l = D('log', {})[k] || {};
      const v = metric === 'focus' ? l.focus || 0 : tasks().filter((t) => t.done && t.doneAt && W.dayKey(new Date(t.doneAt)) === k).length;
      const [y, m, d] = k.split('-').map(Number);
      rows.push({ k, v, label: DAYS[new Date(y, m - 1, d).getDay()].slice(0, 2), today: i === 0 });
    }
    const max = Math.max(1, ...rows.map((r) => r.v));
    return `<div class="week">${rows.map((r) => `<div class="${r.today ? 'today' : ''}" title="${r.v}">${r.v ? (metric === 'focus' ? W.fmtMin(r.v) : r.v) : ''}<i style="height:${Math.round((r.v / max) * 46) + 2}px"></i>${r.label}</div>`).join('')}</div>`;
  }
  function dueLabel(t) {
    const st = W.taskState(t);
    const time = t.time ? ' ' + t.time : '';
    if (st === 'today') return 'today' + time;
    if (st === 'tomorrow') return 'tomorrow' + time;
    if (st === 'late') return 'late · ' + t.due.slice(5).replace('-', '/') + time;
    if (st === 'later') { const [y, m, d] = t.due.split('-').map(Number); return DAYS[new Date(y, m - 1, d).getDay()] + ' ' + d + ' ' + MONTHS[m - 1] + time; }
    if (st === 'done') return t.doneAt ? 'done ' + W.hm(new Date(t.doneAt)) : 'done';
    return t.time ? time.trim() : '';
  }
  function taskRow(t, compact) {
    const st = W.taskState(t);
    if (P.editTask === t.id) {
      return `<div class="task"><input id="edit-text" class="grow" value="${esc(t.text)}" data-edit="${t.id}" maxlength="120">
        <input id="edit-date" type="date" value="${esc(t.due || '')}" style="width:128px"><input id="edit-time" type="time" value="${esc(t.time || '')}" style="width:84px">
        <button class="small go" data-act="task-save" data-id="${t.id}">OK</button></div>`;
    }
    return `<div class="task ${st === 'done' ? 'done' : ''}">
      <span class="prio p${t.prio || 2}"></span>
      <button class="chk ${t.done ? 'on' : ''}" data-act="task-toggle" data-id="${t.id}" title="Done">${t.done ? '✓' : ''}</button>
      <span class="tx" dir="auto" data-act="task-edit" data-id="${t.id}">${esc(t.text)}${t.tag ? ` <span class="muted">#${esc(t.tag)}</span>` : ''}</span>
      <span class="meta ${st === 'late' ? 'late' : ''}">${esc(dueLabel(t))}</span>
      ${compact ? '' : `<span class="acts">
        ${t.done ? '' : `<button class="ghost" data-act="task-focus" data-id="${t.id}" title="Focus on it">⏱</button>
        <button class="ghost" data-act="task-sign" data-id="${t.id}" title="Nadhem holds it up">📌</button>
        <button class="ghost" data-act="task-push" data-id="${t.id}" title="Move to tomorrow">↷</button>`}
        <button class="ghost" data-act="task-del" data-id="${t.id}" title="Delete">✕</button></span>`}
    </div>`;
  }

  // ---------- TODAY ----------
  function viewToday() {
    const s = stats(), h = new Date().getHours();
    const hello = h < 5 ? 'Still up, sahbi?' : h < 12 ? 'Sbah el khir, Nadhem.' : h < 18 ? 'Wa sahbi, good afternoon.' : 'Masa el khir, Nadhem.';
    const list = W.todayTasks(tasks());
    const run = D('focusRun', null);
    let html = `<div class="hello">${hello}</div>
      <div class="stats">
        <div class="stat"><b>${s.done}</b><span>done today</span></div>
        <div class="stat"><b>${s.open}</b><span>left today</span></div>
        <div class="stat"><b>${W.fmtMin(s.focus)}</b><span>focus</span></div>
        <div class="stat"><b>${s.streak}🔥</b><span>day streak</span></div>
      </div>`;
    if (run) html += `<div class="card row" style="background:var(--night);color:#5ff4ff"><span class="grow">${run.phase === 'work' ? '⏱ Focusing' : '☕ Break'}${run.taskText ? ': ' + esc(run.taskText) : ''}</span><b id="mini-clock"></b></div>`;
    html += `<h2>TODAY'S TASKS <button class="small" data-tab="tasks">+ add</button></h2><div class="card">`;
    html += list.length ? list.slice(0, 8).map((t) => taskRow(t, true)).join('') + (list.length > 8 ? `<div class="muted" style="padding-top:4px">+ ${list.length - 8} more</div>` : '') :
      `<div class="empty">Nothing due today. ${s.done ? 'All clear, W.' : 'Add one in Tasks.'}</div>`;
    html += '</div>';
    const next = nextUp();
    if (next.length) html += `<h2>COMING UP</h2><div class="card">${next.map((n) => `<div class="row" style="padding:2px 0"><b style="width:46px">${n.at}</b><span class="grow" dir="auto">${esc(n.text)}</span></div>`).join('')}</div>`;
    html += `<h2>HABITS · ${s.habits}%</h2><div class="card">${habits().filter((x) => x.on).map(habitRow).join('') || '<div class="empty">No habits yet.</div>'}</div>`;
    if (P.settings.prayer) html += `<h2>PRAYER TIMES · PARIS</h2>${prayerRow()}`;
    html += `<h2>THIS WEEK · FOCUS</h2>${weekBars('focus')}`;
    return html;
  }
  function nextUp() {
    const now = new Date(), today = W.dayKey(now), t0 = W.hm(now), out = [];
    for (const t of tasks()) if (!t.done && t.due === today && t.time && t.time >= t0) out.push({ at: t.time, text: t.text });
    for (const r of D('reminders', [])) { const at = nextReminderAt(r); if (at && W.dayKey(at) === today && W.hm(at) >= t0) out.push({ at: W.hm(at), text: '🔔 ' + r.text }); }
    if (P.settings.prayer) { const pt = W.prayerTimes(now, undefined, undefined, P.settings.prayerMethod); for (const [k, l] of W.PRAYERS) if (pt[k] && pt[k] >= t0) out.push({ at: pt[k], text: '🕌 ' + l }); }
    return out.sort((a, b) => a.at.localeCompare(b.at)).slice(0, 5);
  }
  function prayerRow() {
    const pt = W.prayerTimes(new Date(), undefined, undefined, P.settings.prayerMethod), t0 = W.hm();
    const nextK = (W.PRAYERS.find(([k]) => pt[k] && pt[k] >= t0) || [])[0];
    return `<div class="prayers">${W.PRAYERS.map(([k, l]) => `<div class="${k === nextK ? 'next' : ''}">${l}<b>${pt[k] || '--:--'}</b></div>`).join('')}</div>`;
  }

  // ---------- TASKS ----------
  function viewTasks() {
    const dr = P.draft;
    let html = `<div class="card">
      <div class="row"><input id="new-task" class="grow" placeholder="New task… (try: call Mama tomorrow 19h !)" maxlength="120" dir="auto" value="${esc(dr.text)}"><button class="go" data-act="task-add">ADD</button></div>
      <div class="row wrap" style="margin-top:6px">
        <div class="seg">${[['today', 'Today'], ['tomorrow', 'Tomorrow'], ['date', 'Date'], ['none', 'Someday']].map(([v, l]) => `<button class="${dr.due === v ? 'on' : ''}" data-act="draft-due" data-v="${v}">${l}</button>`).join('')}</div>
        ${dr.due === 'date' ? `<input id="draft-date" type="date" value="${esc(dr.date)}" style="width:128px">` : ''}
        <input id="draft-time" type="time" value="${esc(dr.time)}" style="width:84px" title="Remind me at">
        <div class="seg" title="Priority">${[[1, 'low'], [2, 'normal'], [3, '!!']].map(([v, l]) => `<button class="${dr.prio === v ? 'on' : ''}" data-act="draft-prio" data-v="${v}">${l}</button>`).join('')}</div>
      </div>
      <div class="muted" style="margin-top:4px">Words work too: today, demain, lundi, friday, 19h30, #tag, ! for important.</div>
    </div>`;
    const all = W.sortTasks(tasks());
    const F = { open: (t) => !t.done, today: (t) => ['late', 'today'].includes(W.taskState(t)), soon: (t) => ['tomorrow', 'later'].includes(W.taskState(t)), someday: (t) => W.taskState(t) === 'someday', done: (t) => t.done };
    const counts = Object.fromEntries(Object.entries(F).map(([k, f]) => [k, all.filter(f).length]));
    html += `<div class="chips">${[['open', 'All open'], ['today', 'Today'], ['soon', 'Upcoming'], ['someday', 'Someday'], ['done', 'Done']].map(([v, l]) => `<button class="${P.filter === v ? 'on' : ''}" data-act="filter" data-v="${v}">${l} ${counts[v]}</button>`).join('')}</div>`;
    const list = all.filter(F[P.filter]);
    if (!list.length) return html + `<div class="card empty">${P.filter === 'done' ? 'Nothing finished yet. Yalla!' : 'No tasks here. Mrigel.'}</div>`;
    const NAMES = { late: 'LATE', today: 'TODAY', tomorrow: 'TOMORROW', later: 'LATER', someday: 'SOMEDAY', done: 'DONE' };
    let last = '', body = '';
    for (const t of (P.filter === 'done' ? list.sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)).slice(0, 40) : list)) {
      const st = W.taskState(t);
      if (st !== last && P.filter !== 'done') { body += `<div class="group ${st}">${NAMES[st]}</div>`; last = st; }
      body += taskRow(t);
    }
    html += `<div class="card">${body}</div>`;
    if (P.filter === 'done') html += `<div class="row"><span class="grow"></span><button class="small" data-act="clear-done">Clear done</button></div>`;
    return html;
  }
  // "call Mama demain 19h !" -> {text:'call Mama', due, time, prio}
  function parseTask(str) {
    let text = ' ' + str + ' ', due, time, prio, tag;
    const today = W.dayKey();
    const take = (re, fn) => { text = text.replace(re, (...m) => { fn(m); return ' '; }); };
    take(/\s(!{1,3})(?=\s)/, () => { prio = 3; });
    take(/\s#([\p{L}\d_-]+)(?=\s)/u, (m) => { tag = m[1]; });
    take(/\s(?:at\s|à\s)?(\d{1,2})(?::|h)(\d{2})?(?=\s)/i, (m) => { const h = +m[1], mi = +(m[2] || 0); if (h < 24 && mi < 60) time = `${W.pad(h)}:${W.pad(mi)}`; });
    take(/\s(today|aujourd'hui|auj|tonight|ce soir|lyoum)(?=\s)/i, () => { due = today; });
    take(/\s(tomorrow|demain|ghodwa)(?=\s)/i, () => { due = W.addDays(today, 1); });
    const WD = [['sunday', 'dimanche'], ['monday', 'lundi'], ['tuesday', 'mardi'], ['wednesday', 'mercredi'], ['thursday', 'jeudi'], ['friday', 'vendredi'], ['saturday', 'samedi']];
    WD.forEach((names, i) => take(new RegExp(`\\s(?:on\\s)?(${names.join('|')})(?=\\s)`, 'i'), () => { let n = (i - new Date().getDay() + 7) % 7; if (n === 0) n = 7; due = W.addDays(today, n); }));
    return { text: text.replace(/\s+/g, ' ').trim(), due, time, prio, tag };
  }
  function addTask() {
    const inp = $('new-task'); const raw = (inp ? inp.value : P.draft.text).trim(); if (!raw) return;
    const p = parseTask(raw), dr = P.draft, today = W.dayKey();
    const due = p.due !== undefined ? p.due : dr.due === 'today' ? today : dr.due === 'tomorrow' ? W.addDays(today, 1) : dr.due === 'date' ? (dr.date || today) : null;
    const t = { id: W.uid(), text: p.text || raw, due, time: p.time || dr.time || null, prio: p.prio || dr.prio, tag: p.tag || null, done: false, createdAt: Date.now() };
    P.draft = { text: '', due: dr.due, date: dr.date, time: '', prio: 2 };
    patch('tasks', tasks().concat(t));
    toast('Added: ' + t.text.slice(0, 30));
    setTimeout(() => $('new-task') && $('new-task').focus(), 0);
  }
  const updTask = (id, fn) => patch('tasks', tasks().map((t) => (t.id === id ? Object.assign({}, t, fn(t)) : t)));

  // ---------- FOCUS ----------
  function viewFocus() {
    const c = focusCfg(), run = D('focusRun', null), s = stats();
    const open = W.sortTasks(tasks().filter((t) => !t.done));
    const phase = run ? (run.phase === 'work' ? 'FOCUS' : run.long ? 'LONG BREAK' : 'BREAK') + (run.paused != null ? ' · PAUSED' : '') : 'READY';
    let html = `<div class="clock ${run && run.phase !== 'work' ? 'brk' : ''}">
        <div class="ph">${phase}${run ? ` · ROUND ${run.round || 1}` : ''}</div>
        <div class="big" id="big-clock">${W.pad(c.work)}:00</div>
        ${run && run.taskText ? `<div dir="auto">${esc(run.taskText)}</div>` : ''}
        <div class="bar"><i id="clock-bar" style="width:0"></i></div>
      </div>
      <div class="row" style="margin:8px 0">`;
    if (!run) html += `<button class="go grow" data-act="focus-start">▶ START ${c.work} MIN</button>`;
    else {
      html += run.paused != null ? `<button class="go grow" data-act="focus-resume">▶ RESUME</button>` : `<button class="grow" data-act="focus-pause">❚❚ PAUSE</button>`;
      if (run.phase !== 'work') html += `<button class="go" data-act="focus-skip">Skip break</button>`;
      html += `<button class="stop" data-act="focus-stop">■ STOP</button>`;
    }
    html += `</div>`;
    if (!run) {
      html += `<h2>WORK ON</h2><select id="focus-task" style="width:100%"><option value="">Nothing specific</option>${open.map((t) => `<option value="${t.id}" ${P.focusTask === t.id ? 'selected' : ''}>${esc(t.text.slice(0, 50))}</option>`).join('')}</select>`;
    }
    html += `<h2>LENGTHS</h2><div class="card">
      <div class="seg" style="margin-bottom:8px">${[[25, 5], [50, 10], [90, 15], [15, 3]].map(([w, b]) => `<button class="${c.work === w && c.brk === b ? 'on' : ''}" data-act="focus-preset" data-w="${w}" data-b="${b}">${w}/${b}</button>`).join('')}</div>
      <div class="row wrap"><span>Work</span><input id="f-work" type="number" min="1" max="180" value="${c.work}" style="width:56px"><span>Break</span><input id="f-brk" type="number" min="1" max="60" value="${c.brk}" style="width:52px">
      <span>Long</span><input id="f-long" type="number" min="1" max="60" value="${c.long}" style="width:52px"><span>every</span><input id="f-every" type="number" min="2" max="10" value="${c.every}" style="width:44px"></div>
      ${toggle('focus.hush', 'Quiet while focusing', 'No visitors, chatter or office slogans', c.hush)}
      ${toggle('focus.autoBreak', 'Start the break by itself', 'Then he tells you when to get back to work', c.autoBreak)}
    </div>
    <h2>TODAY · ${s.sessions} SESSION${s.sessions === 1 ? '' : 'S'} · ${W.fmtMin(s.focus)}</h2>${weekBars('focus')}`;
    return html;
  }
  function startFocus() {
    const c = focusCfg(), sel = $('focus-task'), id = sel ? sel.value : P.focusTask;
    const t = tasks().find((x) => x.id === id);
    patch('focusRun', { phase: 'work', mins: c.work, startedAt: Date.now(), endsAt: Date.now() + c.work * 60000, taskId: t ? t.id : null, taskText: t ? t.text : null, round: 1 });
    toast('Locked in. ' + c.work + ' minutes.');
  }
  function leftMs(run) { return run.paused != null ? run.paused : Math.max(0, run.endsAt - Date.now()); }
  function tick() {
    const run = D('focusRun', null), big = $('big-clock'), bar = $('clock-bar'), mini = $('mini-clock');
    if (run) {
      const left = leftMs(run), m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
      const txt = `${W.pad(m)}:${W.pad(s)}`;
      if (big) big.textContent = txt; if (mini) mini.textContent = txt;
      if (bar) bar.style.width = Math.min(100, 100 - (left / (run.mins * 60000)) * 100) + '%';
    }
    $('sub').textContent = $('sub').textContent.replace(/\d\d:\d\d/, W.hm());
  }

  // ---------- HABITS + REMINDERS + PRAYER ----------
  function habitRow(h) {
    const n = (D('habitLog', {})[W.dayKey()] || {})[h.id] || 0;
    return `<div class="habit ${n >= h.target ? 'full' : ''}" style="padding:4px 0">
      <span class="ic">${esc(h.icon || '•')}</span>
      <div class="grow"><div class="row"><span class="grow">${esc(h.name)}</span><span class="muted">${n}/${h.target}</span></div>
      <div class="pips">${Array.from({ length: Math.min(h.target, 16) }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></div>
      <button class="small" data-act="habit-minus" data-id="${h.id}">−</button><button class="small go" data-act="habit-plus" data-id="${h.id}">+1</button>
    </div>`;
  }
  function viewHabits() {
    let html = `<h2>HABITS <button class="small" data-act="habit-new">+ new habit</button></h2>`;
    for (const h of habits()) {
      html += `<div class="card" style="${h.on ? '' : 'opacity:.6'}">${habitRow(h)}
        <div class="row" style="margin-top:4px"><span class="muted grow">${h.every ? `reminds every ${W.fmtMin(h.every)}, ${h.from}h–${h.to}h` : 'no reminder'}${h.on ? '' : ' · paused'}</span>
        <button class="ghost" data-act="habit-edit" data-id="${h.id}">✎ edit</button></div>`;
      if (P.editHabit === h.id) {
        html += `<div class="edit">
          <span>Name</span><input id="h-name" value="${esc(h.name)}" maxlength="30">
          <span>Icon</span><input id="h-icon" value="${esc(h.icon)}" maxlength="4" style="width:60px">
          <span>Per day</span><input id="h-target" type="number" min="1" max="16" value="${h.target}" style="width:60px">
          <span>Remind</span><div class="row"><input id="h-every" type="number" min="0" max="600" value="${h.every}" style="width:64px"><span class="muted">min (0 = never), from</span><input id="h-from" type="number" min="0" max="23" value="${h.from}" style="width:48px"><span class="muted">to</span><input id="h-to" type="number" min="1" max="24" value="${h.to}" style="width:48px"></div>
        </div><div class="row" style="margin-top:6px"><button class="small" data-act="habit-onoff" data-id="${h.id}">${h.on ? 'Pause' : 'Resume'}</button><button class="small stop" data-act="habit-del" data-id="${h.id}">Delete</button><span class="grow"></span><button class="small go" data-act="habit-save" data-id="${h.id}">Save</button></div>`;
      }
      html += '</div>';
    }
    const rs = D('reminders', []);
    html += `<h2>REMINDERS</h2><div class="card">
      <div class="row"><input id="r-text" class="grow" placeholder="e.g. Call Mama" maxlength="80" dir="auto"></div>
      <div class="row wrap" style="margin-top:6px"><input id="r-date" type="date" value="${W.dayKey()}" style="width:128px"><input id="r-time" type="time" value="${W.hm(new Date(Date.now() + 3600e3))}" style="width:84px">
      <select id="r-rep"><option value="once">Once</option><option value="daily">Every day</option><option value="weekdays">Weekdays</option><option value="weekly">Every week</option></select>
      <button class="go" data-act="rem-add">ADD</button></div>
      ${rs.length ? rs.map((r) => { const at = nextReminderAt(r); return `<div class="task"><span class="tx" dir="auto">🔔 ${esc(r.text)}</span><span class="meta">${at ? `${at.getDate()} ${MONTHS[at.getMonth()]} ${W.hm(at)}` : 'done'}${r.repeat !== 'once' ? ' · ' + r.repeat : ''}</span><button class="ghost" data-act="rem-del" data-id="${r.id}">✕</button></div>`; }).join('') : '<div class="muted" style="margin-top:6px">Nadhem tells you at the time, with a sign and a jingle.</div>'}
    </div>`;
    html += `<h2>PRAYER TIMES · PARIS</h2><div class="card">${toggle('prayer', 'Remind me at prayer times', 'Computed on this PC, no internet needed', P.settings.prayer)}
      <div class="row" style="margin:6px 0"><span class="muted">Method</span><select id="p-method">${Object.entries(W.METHODS).map(([k, m]) => `<option value="${k}" ${P.settings.prayerMethod === k ? 'selected' : ''}>${m.name}</option>`).join('')}</select></div>
      ${prayerRow()}</div>`;
    return html;
  }
  const nextReminderAt = (r) => W.nextReminderAt(r);

  // ---------- SHOW: what is on screen ----------
  function toggle(key, label, sub, on) {
    return `<div class="tg" data-act="toggle" data-key="${key}"><span class="grow">${label}${sub ? `<small>${sub}</small>` : ''}</span><span class="sw ${on ? 'on' : ''}"></span></div>`;
  }
  function seg(key, opts, cur) {
    return `<div class="seg">${opts.map(([v, l]) => `<button class="${cur === v ? 'on' : ''}" data-act="seg" data-key="${key}" data-v="${v}">${l}</button>`).join('')}</div>`;
  }
  const on = (k, def = true) => (P.settings[k] == null ? def : !!P.settings[k]);
  // settings.office is one of both | auto | bpp | pt | off; the panel shows it as one switch per office
  const officeHas = (id) => { const o = P.settings.office || 'both'; return o === 'both' || o === 'auto' || o === id; };
  function officeToggle(what) {
    const o = P.settings.office || 'both';
    if (what === 'turns') return setS('office', o === 'auto' ? 'both' : 'auto');
    const bpp = what === 'bpp' ? !officeHas('bpp') : officeHas('bpp'), pt = what === 'pt' ? !officeHas('pt') : officeHas('pt');
    setS('office', bpp && pt ? (o === 'auto' ? 'auto' : 'both') : bpp ? 'bpp' : pt ? 'pt' : 'off');
  }
  function viewShow() {
    const s = P.settings;
    return `<h2>ON SCREEN</h2><div class="card">
      ${toggle('showChar', 'Nadhem', 'Hide him and everything goes quiet', on('showChar'))}
      ${toggle('showHouse', 'His house', 'Where he naps', on('showHouse'))}
      ${toggle('buddies', 'Visitors', 'Amal, Zitouna and friends drop by every 10 to 20 min', on('buddies'))}
    </div>
    <h2>PARTY OFFICES</h2><div class="card">
      ${toggle('office:bpp', 'Black Panther Party office', 'Huey, Bobby, Kathleen, Fred, Elaine, Assata', officeHas('bpp'))}
      ${toggle('office:pt', 'Parti des Travailleurs office', 'Hamma, Radhia, Nabil, Chokri', officeHas('pt'))}
      ${(s.office || 'both') === 'both' || s.office === 'auto' ? toggle('office:turns', 'Take turns, one per hour', 'Off: both stand side by side', s.office === 'auto') : ''}
      ${toggle('officeChat', 'Comrades speak up', 'A slogan every few minutes', on('officeChat'))}
      ${toggle('autoSalute', 'Nadhem salutes on his own', 'Walks over and raises a fist now and then', on('autoSalute'))}</div>
    <h2>WEATHER SCENE</h2><div class="card">${seg('scene', [['auto', 'Auto (weather + season)'], ['snow', 'Snow'], ['off', 'Off']], s.scene || 'auto')}
      <div style="margin-top:8px">${seg('snowIntensity', [['light', 'Light snow'], ['medium', 'Medium'], ['blizzard', 'Blizzard']], s.snowIntensity || 'medium')}</div>
      ${toggle('snowWindows', 'Snow piles on my windows', '', on('snowWindows'))}
      ${toggle('snowBalls', 'Snowballs', '', on('snowBalls'))}
      ${toggle('snowPlow', 'Snowplow', '', on('snowPlow'))}</div>
    <h2>QUIET</h2><div class="card">${toggle('dnd', 'Do not disturb', 'No chatter, visitors or questions. Reminders still come.', on('dnd', false))}</div>`;
  }

  // ---------- DO: activities ----------
  const ACTS = [['wave', '👋', 'Wave'], ['talk', '💬', 'Talk'], ['joke', '😂', 'Joke'], ['trick', '🎩', 'Trick'], ['dance', '🕺', 'Dance'], ['pushups', '💪', 'Push-ups'], ['coffee', '☕', 'Coffee'], ['feed', '🍕', 'Feed'],
    ['game', '🎯', 'Coffee game'], ['sleep', '😴', 'Nap'], ['weather', '⛅', 'Weather'], ['sign', '📋', 'Hold a sign'], ['salute', '✊', 'Raise a fist'], ['snowman', '⛄', 'Snowman'], ['snowball', '❄', 'Snow fight'], ['plow', '🚜', 'Plow']];
  const BUDS = [['surprise', 'Surprise me'], ['amal', 'Amal'], ['zitouna', 'Zitouna'], ['cousin', 'Cousin'], ['delivery', 'Delivery'], ['dog', 'Dog'], ['pigeon', 'Pigeon'], ['robot', 'Robot']];
  function viewDo() {
    const s = P.settings;
    return `<h2>DO IT NOW</h2><div class="grid">${ACTS.map(([a, ic, l]) => `<button data-act="run" data-v="${a}"><i>${ic}</i>${l}</button>`).join('')}</div>
    <h2>INVITE SOMEONE</h2><div class="row"><select id="buddy" class="grow">${BUDS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select><button class="go" data-act="invite">Invite</button></div>
    <h2>ON HIS OWN</h2><div class="card">
      ${toggle('roam', 'Walks around', 'Off: he stays put and just hangs out', on('roam'))}
      <div class="tg" style="cursor:default"><span class="grow">How much he talks</span>${seg('chatty', [['quiet', 'Quiet'], ['normal', 'Normal'], ['chatty', 'Chatty']], s.chatty || 'normal')}</div>
      ${toggle('brief', 'Morning plan + evening recap', 'Your day in one bubble, at the start and end of work', on('brief'))}
      ${toggle('reminders', 'Task + reminder alerts', 'At the time you set', on('reminders'))}
      ${toggle('habitReminders', 'Habit nudges', 'Water, stretch… as set in Habits', on('habitReminders'))}
      ${toggle('noticeApps', 'Notices my apps', 'Comments on what you have open', on('noticeApps'))}
      ${toggle('weatherReactions', 'Weather comments', '', on('weatherReactions'))}
      ${toggle('battery', 'Battery warnings', '', on('battery'))}
      ${toggle('sounds', 'Sounds', '', on('sounds'))}
      ${toggle('voice', 'Talking blips', '', on('voice'))}
      ${toggle('startAtLogin', 'Start with Windows', '', on('startAtLogin', false))}
    </div>`;
  }

  // ---------- VIEW: the changing backdrop ----------
  function viewView() {
    const s = P.settings, V = window.ViewArt, m = s.view || 'auto';
    return `<h2>WHAT'S BEHIND HIM</h2><div class="card">${seg('view', [['auto', 'Paris, live'], ['travel', 'Travel'], ['pick', 'I pick'], ['off', 'Off']], m)}
      <div class="muted" style="margin-top:6px">${{ auto: 'Paris rooftops. Follows the real sunrise and sunset, the season and the Paris weather.', travel: 'A new place every few hours. Nadhem tells you where you landed.', pick: 'Stays on the place you choose below.', off: 'No backdrop.' }[m]}</div>
      ${m === 'travel' ? `<div class="row" style="margin-top:8px"><span>Change every</span>${seg('viewEvery', [[1, '1h'], [3, '3h'], [6, '6h'], [24, 'day']], s.viewEvery || 3)}</div>` : ''}</div>
    <h2>PLACES <span class="muted">click to pick</span></h2><div class="places">${V.ORDER.map((id) => `<button class="place ${m === 'pick' && s.viewPlace === id ? 'on' : ''}" data-act="place" data-v="${id}"><canvas data-place="${id}" width="200" height="52"></canvas><span>${esc(V.PLACES[id].name)}<br><small class="muted">${esc(V.PLACES[id].sub)}</small></span></button>`).join('')}</div>
    <h2>LOOK</h2><div class="card">
      <div class="tg" style="cursor:default"><span class="grow">Time of day</span>${seg('viewTime', [['auto', 'Real'], ['dawn', 'Dawn'], ['day', 'Day'], ['dusk', 'Sunset'], ['night', 'Night']], s.viewTime || 'auto')}</div>
      <div class="tg" style="cursor:default"><span class="grow">Height</span>${seg('viewHeight', [['low', 'Low'], ['medium', 'Medium'], ['tall', 'Tall']], s.viewHeight || 'medium')}</div>
      <div class="tg" style="cursor:default"><span class="grow">Strength</span>${seg('viewOpacity', [[100, '100%'], [75, '75%'], [50, '50%'], [30, '30%']], +(s.viewOpacity || 100))}</div>
      ${toggle('viewFade', 'Fade when my mouse is near', 'So it never hides what you are working on', on('viewFade'))}
    </div>`;
  }
  function drawThumbs() {
    const V = window.ViewArt; if (!V) return;
    document.querySelectorAll('canvas[data-place]').forEach((c) => {
      const L = V.light(new Date(), P.settings.viewTime, 'clear'); V.render(c.getContext('2d'), c.dataset.place, L);
    });
  }

  const VIEWS = { view: viewView, today: viewToday, tasks: viewTasks, focus: viewFocus, habits: viewHabits, show: viewShow, do: viewDo };

  // ---------- events ----------
  function habitPlus(id, d) {
    const k = W.dayKey(), log = Object.assign({}, D('habitLog', {})), day = Object.assign({}, log[k] || {});
    day[id] = Math.max(0, (day[id] || 0) + d); log[k] = day;
    for (const key of Object.keys(log)) if (key < W.addDays(k, -60)) delete log[key];
    patch('habitLog', log);
  }
  const HANDLERS = {
    'task-add': addTask,
    'task-toggle': (el) => updTask(el.dataset.id, (t) => ({ done: !t.done, doneAt: t.done ? null : Date.now() })),
    'task-edit': (el) => { P.editTask = el.dataset.id; render(); setTimeout(() => $('edit-text') && $('edit-text').focus(), 0); },
    'task-save': saveEdit,
    'task-del': (el) => patch('tasks', tasks().filter((t) => t.id !== el.dataset.id)),
    'task-push': (el) => updTask(el.dataset.id, () => ({ due: W.addDays(W.dayKey(), 1), notified: false })),
    'task-sign': (el) => { const t = tasks().find((x) => x.id === el.dataset.id); if (t) { act('todo', t.text); toast('He is holding it up.'); } },
    'task-focus': (el) => { P.focusTask = el.dataset.id; P.tab = 'focus'; render(); },
    'draft-due': (el) => { P.draft.text = ($('new-task') || {}).value || ''; P.draft.due = el.dataset.v; render(); },
    'draft-prio': (el) => { P.draft.text = ($('new-task') || {}).value || ''; P.draft.prio = +el.dataset.v; render(); },
    filter: (el) => { P.filter = el.dataset.v; render(); },
    'clear-done': () => patch('tasks', tasks().filter((t) => !t.done)),
    'focus-start': startFocus,
    'focus-pause': () => { const r = D('focusRun', null); if (r) patch('focusRun', Object.assign({}, r, { paused: leftMs(r), endsAt: null })); },
    'focus-resume': () => { const r = D('focusRun', null); if (r) patch('focusRun', Object.assign({}, r, { endsAt: Date.now() + r.paused, paused: null })); },
    'focus-stop': () => patch('focusRun', Object.assign({}, D('focusRun', {}), { stop: true })),
    'focus-skip': () => { const r = D('focusRun', null); if (r) patch('focusRun', Object.assign({}, r, { endsAt: Date.now(), paused: null })); },
    'focus-preset': (el) => patch('focus', Object.assign(focusCfg(), { work: +el.dataset.w, brk: +el.dataset.b })),
    'habit-plus': (el) => habitPlus(el.dataset.id, 1),
    'habit-minus': (el) => habitPlus(el.dataset.id, -1),
    'habit-edit': (el) => { P.editHabit = P.editHabit === el.dataset.id ? null : el.dataset.id; render(); },
    'habit-new': () => { const h = { id: W.uid(), name: 'New habit', icon: '⭐', target: 1, every: 0, from: 9, to: 21, on: true }; P.editHabit = h.id; patch('habits', habits().concat(h)); },
    'habit-onoff': (el) => patch('habits', habits().map((h) => (h.id === el.dataset.id ? Object.assign({}, h, { on: !h.on }) : h))),
    'habit-del': (el) => { P.editHabit = null; patch('habits', habits().filter((h) => h.id !== el.dataset.id)); },
    'habit-save': (el) => {
      const v = (id) => $(id).value, n = (id, lo, hi) => Math.max(lo, Math.min(hi, Math.round(+v(id) || 0)));
      P.editHabit = null;
      patch('habits', habits().map((h) => (h.id === el.dataset.id ? Object.assign({}, h, { name: v('h-name').trim() || h.name, icon: v('h-icon').trim() || h.icon, target: n('h-target', 1, 16), every: n('h-every', 0, 600), from: n('h-from', 0, 23), to: n('h-to', 1, 24) }) : h)));
    },
    'rem-add': () => {
      const text = $('r-text').value.trim(); if (!text) return $('r-text').focus();
      patch('reminders', D('reminders', []).concat({ id: W.uid(), text, date: $('r-date').value || W.dayKey(), time: $('r-time').value || '09:00', repeat: $('r-rep').value, createdAt: Date.now() }));
      toast('Reminder set.');
    },
    'rem-del': (el) => patch('reminders', D('reminders', []).filter((r) => r.id !== el.dataset.id)),
    toggle: (el) => {
      const k = el.dataset.key;
      if (k.startsWith('office:')) return officeToggle(k.slice(7));
      if (k.startsWith('focus.')) { const c = focusCfg(); c[k.slice(6)] = !c[k.slice(6)]; return patch('focus', c); }
      const def = !['dnd', 'startAtLogin', 'prayer'].includes(k);   // others default to on
      setS(k, !(P.settings[k] == null ? def : P.settings[k]));
    },
    seg: (el) => setS(el.dataset.key, /^\d+$/.test(el.dataset.v) ? +el.dataset.v : el.dataset.v),
    place: (el) => { P.settings.view = 'pick'; K.send('panel-setting', 'view', 'pick'); setS('viewPlace', el.dataset.v); },
    run: (el) => { act(el.dataset.v); if (el.dataset.v !== 'sign') K.send('panel-hide'); },
    invite: () => { act('buddy', $('buddy').value); K.send('panel-hide'); },
  };
  function saveEdit() {
    const id = $('edit-text') && $('edit-text').dataset.edit; if (!id) return;
    const text = $('edit-text').value.trim(), due = $('edit-date').value || null, time = $('edit-time').value || null;
    P.editTask = null;
    if (!text) return patch('tasks', tasks().filter((t) => t.id !== id));
    updTask(id, (t) => ({ text, due, time, notified: t.due === due && t.time === time ? t.notified : false }));
  }
  document.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-tab]');
    if (tab) { P.tab = tab.dataset.tab; P.editTask = null; render(); $('main').scrollTop = 0; return; }
    const el = e.target.closest('[data-act]');
    if (el && HANDLERS[el.dataset.act]) HANDLERS[el.dataset.act](el);
  });
  document.addEventListener('change', (e) => {
    const id = e.target.id;
    if (id === 'focus-task') P.focusTask = e.target.value;
    if (['f-work', 'f-brk', 'f-long', 'f-every'].includes(id)) {
      const c = focusCfg(), k = { 'f-work': 'work', 'f-brk': 'brk', 'f-long': 'long', 'f-every': 'every' }[id];
      c[k] = Math.max(1, Math.min(180, Math.round(+e.target.value || c[k]))); patch('focus', c);
    }
    if (id === 'p-method') setS('prayerMethod', e.target.value);
    if (id === 'draft-date') P.draft.date = e.target.value;
    if (id === 'draft-time') P.draft.time = e.target.value;
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'new-task') P.draft.text = e.target.value; });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (P.editTask) { P.editTask = null; render(); } else K.send('panel-hide'); return; }
    if (e.key !== 'Enter') return;
    if (e.target.id === 'new-task') addTask();
    else if (['edit-text', 'edit-date', 'edit-time'].includes(e.target.id)) saveEdit();
    else if (e.target.id === 'r-text') HANDLERS['rem-add']();
  });
  $('close').onclick = () => K.send('panel-hide');

  // tiny pixel face for the header
  (function face() {
    const c = $('face').getContext('2d'), px = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    px(3, 3, 10, 11, '#d9a77f'); px(3, 2, 10, 3, '#1a1412'); px(2, 4, 2, 3, '#1a1412'); px(12, 4, 2, 3, '#1a1412'); px(4, 1, 8, 2, '#1a1412');
    px(5, 7, 2, 1, '#3b6b4a'); px(9, 7, 2, 1, '#3b6b4a'); px(4, 10, 8, 4, '#3a2c26'); px(5, 10, 6, 2, '#d9a77f'); px(6, 11, 4, 1, '#ffffff');
    px(1, 7, 2, 3, '#c99670'); px(13, 7, 2, 3, '#c99670'); px(13, 9, 1, 2, '#e2c062');
  })();

  // ---------- data in ----------
  K.on('data', (key, value) => { P.data[key] = value; if (!P.editTask || key !== 'tasks') render(); });
  K.on('settings', (s) => { P.settings = Object.assign({}, s); render(); });
  K.on('panel-open', (tab) => { if (tab) P.tab = tab; render(); if (P.tab === 'tasks') setTimeout(() => $('new-task') && $('new-task').focus(), 30); });
  setInterval(() => { if (document.visibilityState !== 'hidden') tick(); }, 1000);
  setInterval(() => { if (document.visibilityState !== 'hidden' && !P.editTask && !(document.activeElement && document.activeElement.tagName === 'INPUT')) render(); }, 60000);

  Promise.all([K.invoke('get-settings'), K.invoke('get-data')]).then(([s, d]) => {
    P.settings = Object.assign({}, s); P.data = Object.assign({}, d);
    render();
  });
  window.NadhemPanel = { P, parseTask, nextReminderAt, render };
})();
