// work-core.js: shared by the overlay (work.js) and the control panel (panel.js).
// Dates, task helpers, default habits, and prayer times for Paris (computed locally, no network).
(function () {
  'use strict';
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (key, n) => { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(y, m - 1, d + n)); };
  const hm = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const fmtMin = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? pad(m % 60) : ''}` : `${m}m`);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---------- tasks: {id, text, due:'YYYY-MM-DD'|null, time:'HH:MM'|null, prio:1|2|3, tag, done, doneAt, createdAt, notified} ----------
  function taskState(t, today = dayKey()) {
    if (t.done) return 'done';
    if (!t.due) return 'someday';
    if (t.due < today) return 'late';
    if (t.due === today) return 'today';
    if (t.due === addDays(today, 1)) return 'tomorrow';
    return 'later';
  }
  function sortTasks(list) {
    const rank = { late: 0, today: 1, tomorrow: 2, later: 3, someday: 4, done: 5 };
    const today = dayKey();
    return list.slice().sort((a, b) => rank[taskState(a, today)] - rank[taskState(b, today)] ||
      (b.prio || 2) - (a.prio || 2) || String(a.due || '').localeCompare(String(b.due || '')) ||
      String(a.time || '99').localeCompare(String(b.time || '99')) || (a.createdAt || 0) - (b.createdAt || 0));
  }
  const todayTasks = (tasks) => sortTasks((tasks || []).filter((t) => !t.done && ['late', 'today'].includes(taskState(t))));

  // ---------- habits: {id, name, icon, target, every (min, 0 = no reminder), from, to (hours), on} ----------
  const DEFAULT_HABITS = [
    { id: 'water', name: 'Water', icon: '💧', target: 8, every: 60, from: 9, to: 21, on: true },
    { id: 'stretch', name: 'Stretch', icon: '🤸', target: 4, every: 100, from: 10, to: 19, on: true },
    { id: 'walk', name: 'Walk outside', icon: '🚶', target: 1, every: 0, from: 12, to: 20, on: true },
    { id: 'read', name: 'Read 20 min', icon: '📖', target: 1, every: 0, from: 20, to: 23, on: true },
  ];

  // ---------- reminders: {id, text, date:'YYYY-MM-DD', time:'HH:MM', repeat: once|daily|weekdays|weekly, createdAt, fired, lastFired} ----------
  function occursOn(r, d) {
    const [y, m, dd] = r.date.split('-').map(Number), start = new Date(y, m - 1, dd);
    if (r.repeat === 'once') return dayKey(d) === r.date;
    if (d < start && dayKey(d) !== r.date) return false;
    if (r.repeat === 'weekdays') return d.getDay() !== 0 && d.getDay() !== 6;
    if (r.repeat === 'weekly') return d.getDay() === start.getDay();
    return true;
  }
  function at(r, d) { const [hh, mm] = (r.time || '09:00').split(':').map(Number); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm); }
  // next time it fires (for display), or null
  function nextReminderAt(r, now = new Date()) {
    if (r.repeat === 'once') return r.fired ? null : at(r, new Date(r.date.replace(/-/g, '/')));
    for (let i = 0; i < 8; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      if (!occursOn(r, d) || r.lastFired === dayKey(d)) continue;
      const t = at(r, d); if (t >= now || i === 0 && r.lastFired !== dayKey(d) && now - t < 2 * 3600e3) return t;
    }
    return null;
  }
  // should it fire now? (due within the last 2 hours, not fired today, set before it was due)
  function reminderDue(r, now = new Date()) {
    if (r.repeat === 'once' ? r.fired : r.lastFired === dayKey(now)) return false;
    if (!occursOn(r, now)) return false;
    const t = at(r, now);
    return t <= now && now - t < 2 * 3600e3 && (!r.createdAt || r.createdAt <= t.getTime() + 60000);
  }

  // ---------- prayer times (praytimes.org method), Paris by default ----------
  const METHODS = { uoif: { name: 'UOIF (12°)', fajr: 12, isha: 12 }, france15: { name: 'France 15°', fajr: 15, isha: 15 }, mwl: { name: 'Muslim World League', fajr: 18, isha: 17 } };
  const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
  const fix = (a, b) => { a -= b * Math.floor(a / b); return a < 0 ? a + b : a; };
  function sun(jd) {
    const D = jd - 2451545.0, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360);
    const L = fix(q + 1.915 * Math.sin(rad(g)) + 0.02 * Math.sin(rad(2 * g)), 360), e = 23.439 - 0.00000036 * D;
    const RA = fix(deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))) / 15, 24);
    return { decl: deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L)))), eqt: q / 15 - RA };
  }
  function prayerTimes(date = new Date(), lat = 48.8566, lng = 2.3522, method = 'uoif') {
    const m = METHODS[method] || METHODS.uoif;
    let y = date.getFullYear(), mo = date.getMonth() + 1; const d = date.getDate();
    if (mo <= 2) { y -= 1; mo += 12; }
    const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    const jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (mo + 1)) + d + B - 1524.5 - lng / (15 * 24);
    const noon = (t) => fix(12 - sun(jd + t).eqt, 24);
    const at = (angle, t, ccw) => {
      const { decl } = sun(jd + t);
      const T = deg(Math.acos((-Math.sin(rad(angle)) - Math.sin(rad(decl)) * Math.sin(rad(lat))) / (Math.cos(rad(decl)) * Math.cos(rad(lat))))) / 15;
      return noon(t) + (ccw ? -T : T);
    };
    const asrAngle = (t) => { const { decl } = sun(jd + t); return -deg(Math.atan(1 / (1 + Math.tan(rad(Math.abs(lat - decl)))))); };
    const raw = {
      fajr: at(m.fajr, 5 / 24, true), sunrise: at(0.833, 6 / 24, true), dhuhr: noon(12 / 24),
      asr: at(asrAngle(13 / 24), 13 / 24, false), maghrib: at(0.833, 18 / 24, false), isha: at(m.isha, 18 / 24, false),
    };
    // high latitudes (Paris in June): fajr/isha no later/earlier than a slice of the night (angle-based rule)
    const night = 24 - (raw.maghrib - raw.sunrise);
    const capF = raw.sunrise - (m.fajr / 60) * night, capI = raw.maghrib + (m.isha / 60) * night;
    if (!isFinite(raw.fajr) || raw.fajr < capF) raw.fajr = capF;
    if (!isFinite(raw.isha) || raw.isha > capI) raw.isha = capI;
    const tz = -new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12).getTimezoneOffset() / 60;
    const out = {};
    for (const [k, v] of Object.entries(raw)) {
      if (!isFinite(v)) { out[k] = null; continue; }
      const h = fix(v + tz - lng / 15 + (k === 'dhuhr' ? 1 / 60 : 0), 24), mins = Math.round(h * 60);
      out[k] = `${pad(Math.floor(mins / 60) % 24)}:${pad(mins % 60)}`;
    }
    return out;
  }
  const PRAYERS = [['fajr', 'Fajr'], ['dhuhr', 'Dhuhr'], ['asr', 'Asr'], ['maghrib', 'Maghrib'], ['isha', 'Isha']];

  window.Work = { pad, dayKey, addDays, hm, fmtMin, uid, taskState, sortTasks, todayTasks, DEFAULT_HABITS, nextReminderAt, reminderDue, METHODS, prayerTimes, PRAYERS };
})();
