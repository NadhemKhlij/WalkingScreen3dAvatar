// tools/ensure-electron.js: newer npm versions skip dependency install scripts by default,
// which leaves the electron package without its binary. Download it here if it's missing.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const dir = path.join(__dirname, '..', 'node_modules', 'electron');
if (!fs.existsSync(dir)) {
  console.error('Electron is not installed. Run: npm install');
  process.exit(1);
}
if (!fs.existsSync(path.join(dir, 'path.txt'))) {
  console.log('Downloading the Electron binary (one time only)...');
  const r = spawnSync(process.execPath, [path.join(dir, 'install.js')], { stdio: 'inherit', cwd: dir });
  if (r.status !== 0) process.exit(r.status || 1);
}
