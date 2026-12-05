// boot.js — picks which copy of the code to run.
// The built-in copy ships inside the app; one-click updates install a newer copy into userData/code.
// If an installed update fails to start, we fall back to the built-in copy so the app never breaks.
const { app } = require('electron');
const path = require('path');
const fs = require('fs');

const builtin = __dirname;
const userData = app.getPath('userData');
const installed = path.join(userData, 'code');
const bootingFlag = path.join(userData, 'code-booting');   // written before starting an installed update
const failedFlag = path.join(userData, 'code-failed');     // version that failed to start

function version(dir) {
  try { return JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version; } catch { return null; }
}
function newer(a, b) { // true if a > b
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0); }
  return false;
}
function read(f) { try { return fs.readFileSync(f, 'utf8').trim(); } catch { return null; } }

let root = builtin;
const iv = version(installed), bv = version(builtin);
if (iv && newer(iv, bv)) {
  // a previous launch of this version never finished loading -> treat it as broken
  if (read(bootingFlag) === iv) { try { fs.writeFileSync(failedFlag, iv); fs.unlinkSync(bootingFlag); } catch {} }
  if (read(failedFlag) !== iv) root = installed;
}

process.env.KIMBO_ROOT = root;
process.env.KIMBO_BUILTIN = builtin;
process.env.KIMBO_BOOT_FLAG = root === builtin ? '' : bootingFlag;
if (root !== builtin) { try { fs.mkdirSync(userData, { recursive: true }); fs.writeFileSync(bootingFlag, iv); } catch {} }

try {
  require(path.join(root, 'main.js'));
} catch (err) {
  console.error('Installed update failed to start, using the built-in version.', err);
  try { fs.writeFileSync(failedFlag, iv || ''); fs.unlinkSync(bootingFlag); } catch {}
  process.env.KIMBO_ROOT = builtin;
  process.env.KIMBO_BOOT_FLAG = '';
  require(path.join(builtin, 'main.js'));
}
