# Nadhem: project notes

A Windows desktop buddy (Electron, plain HTML/CSS/JS, no build step): an 8-bit pixel Nadhem living above the
taskbar. Built in stages from the guide "Build your own Kimbo, Windows PC version" (Parts 1 to 7).

## Character
- Character details (look, outfits, visitors) live in the code: `art.js` (LOOK, OUTFITS, `autoOutfit`), `lines.js`, `buddies.js`, `amal-art.js`.
- Outfit rules: pyjamas at night and the work suit on weekday hours win over weather coats.

## Working rules
- Develop on branch `claude/friendly-davinci-l6chj7`, push there. No PRs unless asked.
- Show progress with screenshots; build in stages; keep CPU low (adaptive scheduler, repaint only on change,
  CSS-only animation where possible).
- Real people (party icons) get factual name cards and real slogans only, no invented quotes.
- The user updates on their PC with `git pull` then `npm start` (npm 11 skips install scripts; `tools/ensure-electron.js` fixes Electron).

## Code map
| File | Role |
|---|---|
| `main.js` | Main process: overlay window (transparent, click-through), panel window, data.json (tasks, focus, habits, reminders; `data-patch` broadcasts to both windows), tray menu, settings.json, cursor polling, PowerShell helpers (foreground app; window list for snow) |
| `preload.js` | Allow-listed IPC channels |
| `kimbo.js` | Brain (`window.Nadhem = N`): state machine, bubbles, scheduler (`N.want`, `N.busy`, `N.addTicker`), hit testing (`N.hitTargets`, `N.captureAll`), scenes (`N.scenes`, `N.scene()`, `N.ground(x)`), weather, actions (`N.actions`) |
| `art.js` | All character art in code (`Art.drawPerson(ctx, look, outfit, pose)`), outfits, hair styles (short/long/wavy/afro/bald/swept/bob/curly/buzz), glasses styles, poses incl. `fist`, house, creatures |
| `lines.js` | Everything he says |
| `aura.js` | Aura points, levels, badges |
| `fun.js` | Feeding tray, coffee game |
| `buddies.js` | Visitors (Amal, cousin, delivery, Zitouna, dog, pigeon, robot) and rides |
| `amal-art.js` | Amal's look, 13 outfits, vehicles |
| `snow-art.js`, `snow.js` | Part 4 snow scene: falling snow, piles on taskbar + window tops, snowballs, snowmen dress-up, plow, snowball fight |
| `offices.js` | Party offices at the right end, side by side by default (`settings.office`: both, auto = one per hour, bpp, pt, off) |
| `panthers.js` | Black Panther Party office + Huey P. Newton, Bobby Seale, Kathleen Cleaver, Fred Hampton, Elaine Brown, Assata Shakur |
| `workers.js` | Workers' Party (حزب العمال) office in Tunis + Hamma Hammami, Radhia Nasraoui, Nabil Barakati, Chokri Belaïd |
| `panel.html`, `panel.js` | Control panel window (click Nadhem or the tray): Today, Tasks, Focus, Habits, Show, Do tabs |
| `work-core.js` | Shared by panel + overlay: dates, task sorting, default habits, reminder timing, Paris prayer times |
| `work.js` | Overlay side of the panel: focus timer on his sign, task/reminder/prayer alerts, habit nudges, celebrations, morning plan + evening recap |
| `view-art.js`, `view.js` | Changing view behind everything: Paris, Tunis medina, Sidi Bou Said, Hammamet, Douz, mountains; real sun times, season, Paris weather; modes auto/travel/pick/off; fades near the mouse |
| `browser-stub.js` | Fake `window.kimbo` so `index.html` runs in a browser for tests |

## Testing
- Browser: Playwright against `index.html` (stub settings via `localStorage['stub-settings']`, fake windows via `kimbo.emit('windows', [[id,x,y,w,h], ...])`).
- Electron smoke test: `KIMBO_SMOKE=out.png xvfb-run -a ./node_modules/.bin/electron . --no-sandbox` (prints a SMOKE line, quits). Add `KIMBO_SMOKE_PANEL=panel.png` to capture the panel too.
- Panel in a browser: open `panel.html` (stub data via `localStorage['stub-data']`).
- Windows-only, untested here: tray, PowerShell watchers, snow on real window tops at 125/150% scaling.

## Status
- Done: Parts 1 to 4 (overlay, brain, buddies, snow), Amal, both party offices (side by side), control panel with tasks, focus, habits, reminders, changing views.
- Next: more visitors (waiting for photos), Part 5 rain + beach scenes, Part 6 performance self-test, Part 7 panel, packaging, updates.
