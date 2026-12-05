// tools/ensure-electron.js: makes sure node_modules/electron has its binary.
// Newer npm versions skip dependency install scripts by default, and Electron's own installer can
// exit "successfully" without downloading anything. So: try the official installer, and if the binary
// still isn't there, download the release zip ourselves and unpack it.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const dir = path.join(__dirname, '..', 'node_modules', 'electron');
const dist = path.join(dir, 'dist');
const isWin = process.platform === 'win32';
const exeName = isWin ? 'electron.exe' : process.platform === 'darwin' ? 'Electron.app/Contents/MacOS/Electron' : 'electron';

function installed() {
  try { return fs.readFileSync(path.join(dir, 'path.txt'), 'utf8') === exeName && fs.existsSync(path.join(dist, exeName)); } catch { return false; }
}

async function manualDownload() {
  const version = require(path.join(dir, 'package.json')).version;
  const arch = process.env.npm_config_arch || process.arch;
  const plat = process.platform;
  const file = `electron-v${version}-${plat}-${arch}.zip`;
  const url = `https://github.com/electron/electron/releases/download/v${version}/${file}`;
  console.log('Downloading ' + url);
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
  const total = Number(res.headers.get('content-length')) || 0;
  const chunks = []; let got = 0, lastPct = -1;
  for await (const chunk of res.body) {
    chunks.push(chunk); got += chunk.length;
    if (total) { const pct = Math.floor((got / total) * 100); if (pct % 10 === 0 && pct !== lastPct) { lastPct = pct; process.stdout.write(pct + '% '); } }
  }
  console.log('');
  const zip = path.join(os.tmpdir(), file);
  fs.writeFileSync(zip, Buffer.concat(chunks));
  fs.rmSync(dist, { recursive: true, force: true });
  fs.mkdirSync(dist, { recursive: true });
  console.log('Unpacking...');
  const r = isWin
    ? spawnSync('tar', ['-xf', zip, '-C', dist], { stdio: 'inherit' })            // Windows 10+ ships bsdtar, which reads zip
    : spawnSync('unzip', ['-oq', zip, '-d', dist], { stdio: 'inherit' });
  if (r.status !== 0) {
    if (isWin) {
      const ps = spawnSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -Force -LiteralPath '${zip}' -DestinationPath '${dist}'`], { stdio: 'inherit' });
      if (ps.status !== 0) throw new Error('Could not unpack ' + zip);
    } else throw new Error('Could not unpack ' + zip);
  }
  fs.writeFileSync(path.join(dist, 'version'), version);
  fs.writeFileSync(path.join(dir, 'path.txt'), exeName);
  try { fs.unlinkSync(zip); } catch {}
}

(async () => {
  if (!fs.existsSync(dir)) { console.error('Electron is not installed. Run: npm install'); process.exit(1); }
  if (installed()) return;
  console.log('Downloading the Electron binary (one time only)...');
  spawnSync(process.execPath, [path.join(dir, 'install.js')], { stdio: 'inherit', cwd: dir });
  if (installed()) return;
  console.log("Electron's installer didn't finish, downloading it directly instead.");
  try { await manualDownload(); } catch (e) { console.error(e.message || e); process.exit(1); }
  if (!installed()) { console.error('Electron still is not installed. Delete node_modules and run npm install again.'); process.exit(1); }
  console.log('Electron is ready.');
})();
