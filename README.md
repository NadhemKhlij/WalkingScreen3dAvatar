# Nadhem: a desktop buddy

An 8-bit pixel Nadhem who lives at the bottom of your Windows screen, walks around while you work,
talks in speech bubbles and reacts to what's going on. Electron with plain HTML/CSS/JS, no build step.

## Run it on Windows

1. Install **Node.js LTS** from https://nodejs.org.
2. Get the code (in PowerShell):
   ```
   git clone https://github.com/NadhemKhlij/WalkingScreen3dAvatar.git
   cd WalkingScreen3dAvatar
   git checkout claude/friendly-davinci-l6chj7
   npm install
   npm start
   ```
3. He appears just above the taskbar. The tray icon (his face) is in the notification area. You may have to click
   the `^` arrow to see it. Right-click it for **Show Nadhem** / **Quit**.

To get later stages: `git pull`, then `npm start` again.

## Make a real Windows app

```
npm run pack:win        # Intel/AMD PC  -> dist\Nadhem-win32-x64\Nadhem.exe
npm run pack:win-arm    # ARM laptop    -> dist\Nadhem-win32-arm64\Nadhem.exe
```

The app isn't signed, so on first run Windows SmartScreen says *"Windows protected your PC"*:
click **More info**, then **Run anyway**.

## Files

| File | What it is |
|---|---|
| `boot.js` | Loader: runs the newest installed update, and falls back to the built-in copy if an update fails to start |
| `main.js` | Main process: overlay window, tray, settings (`settings.json` in userData), cursor polling |
| `preload.js` | Bridge with allow-listed IPC channels |
| `index.html` | The overlay page |
| `art.js` | All character art, drawn in code (outfits, poses, icons) |
| `lines.js` | Everything he says. Edit this to change his lines |
| `kimbo.js` | His brain: state machine, talking, questions, jokes, sleeping, house, tricks, focus, breaks, apps, weather, battery, scheduler |
| `aura.js` | Daily aura, levels, streak, badges and pop-ups |
| `fun.js` | Feeding tray and the "Catch the coffee" game |
| `buddies.js` | Visitors and their dialogue. Rename them after your friends here |
| `snow.js` | Snow scene: falling snow, piles on the taskbar and window tops, snowballs, snowmen + dress-up, snowplow, snowball fight |
| `snow-art.js` | Snow pixel art: flakes, snowballs, snowman outfits, plow |
| `amal-art.js` | Amal: her look, 13 outfits, and her rides (scooter, convertible, helicopter, private jet) |
| `offices.js` | Party offices at the right end of the floor, side by side (tray > Party office to show one, or switch every hour) |
| `panel.html`, `panel.js` | Control panel: click Nadhem or the tray icon. Tasks, focus timer, habits, reminders, prayer times, what shows, activities |
| `view-art.js`, `view.js` | The changing view behind him (panel > View): Paris live, travel, or pick a place |
| `work-core.js`, `work.js` | Shared task/habit/prayer logic, and Nadhem's reactions (focus sign, alerts, nudges, morning plan, evening recap) |
| `workers.js` | Workers' Party office in Tunis with Hamma Hammami, Radhia Nasraoui, Nabil Barakati and Chokri Belaïd |
| `panthers.js` | Black Panther Party office with Huey P. Newton, Bobby Seale, Kathleen Cleaver, Fred Hampton, Elaine Brown and Assata Shakur |
| `sign.html` | Small window to type a to-do for his sign |
| `browser-stub.js` | Lets `index.html` run in a normal browser for previews |
| `tools/sheet.html` | Sprite sheet of every outfit × pose |
| `tools/buddies-sheet.html` | House, buddies, animals, robot |
| `tools/make-icons.js` | Regenerates `assets/` icons from `art.js` (`npm run icons`) |

## Testing checklist (on the PC)

- [ ] He appears just above the taskbar, with no taskbar button, at 100% and 150% display scaling.
- [ ] Clicks pass through everywhere except on him and his bubble.
- [ ] Clicking him makes him jump and say hi; dragging him says "Put me down!" and he falls back down.
- [ ] Tray icon shows his face; right-click opens the menu (Talk, Joke, Feed, Coffee game, Focus, Hold a sign, Invite a buddy...).
- [ ] Answering YES / NO in his bubble works.
- [ ] Feeding works by clicking a snack and by dragging it onto him.
- [ ] Clicking the house while he naps inside makes him come out.
- [ ] Notice my apps: switching to Chrome, Spotify, VS Code etc. makes him comment now and then.
- [ ] Snow (tray > Scene > Snow, automatic December to February): snow piles up on the taskbar and on the tops of open windows.
- [ ] Moving or closing a window drops its snow to the floor; parts of a window top hidden behind another window get no snow.
- [ ] Swiping the mouse through a pile kicks snow up; snowballs can be dragged and thrown, and 3 stacked make a snowman.
- [ ] Clicking a snowman opens "Looking sharp." (hats, faces, arms, scarves). Tray > Snow > Call the plow: he jumps out of the way.
- [ ] An achievement pop-up appears (e.g. finish a focus session, or "Coffee catcher").
