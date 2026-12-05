// tools/make-icons.js — renders the app icon (1024px + .ico with 16/32/48/256) and tray icons (16/32)
// from art.js, so the icons always match the character. Run: npm run icons  (needs Playwright + Chromium)
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'assets');

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent('<html><body></body></html>');
  await page.addScriptTag({ path: path.join(ROOT, 'art.js') });
  const pngs = await page.evaluate(() => {
    const src = document.createElement('canvas'); src.width = Art.W; src.height = Art.H;
    Art.drawPerson(src.getContext('2d'), null, 'tracksuit', { name: 'stand', smile: true, glasses: true });
    const out = {};
    // app icon: head and shoulders on an orange rounded square
    const icon = (size) => {
      const c = document.createElement('canvas'); c.width = c.height = size;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      const r = size * 0.22;
      x.fillStyle = '#e8743b';
      x.beginPath(); x.moveTo(r, 0); x.arcTo(size, 0, size, size, r); x.arcTo(size, size, 0, size, r); x.arcTo(0, size, 0, 0, r); x.arcTo(0, 0, size, 0, r); x.fill();
      // crop: x 10..38, y 6..40 of the sprite (head + shoulders), keep pixels square
      const sx = 10, sy = 6, sw = 28, sh = 34;
      const k = Math.floor((size * 0.86) / sh) || (size * 0.86) / sh;
      const dw = sw * k, dh = sh * k;
      x.drawImage(src, sx, sy, sw, sh, Math.round((size - dw) / 2), size - dh, dw, dh);
      return c.toDataURL('image/png');
    };
    // tray: just the face, fitted to the square
    const face = (size) => {
      const c = document.createElement('canvas'); c.width = c.height = size;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      x.drawImage(src, 14, 8, 21, 25, 0, 0, size, size);
      return c.toDataURL('image/png');
    };
    for (const s of [1024, 256, 48, 32, 16]) out['icon-' + s] = icon(s);
    out['tray-16'] = face(16); out['tray-32'] = face(32);
    return out;
  });
  await browser.close();

  const buf = (k) => Buffer.from(pngs[k].split(',')[1], 'base64');
  fs.writeFileSync(path.join(OUT, 'icon.png'), buf('icon-1024'));
  fs.writeFileSync(path.join(OUT, 'tray.png'), buf('tray-16'));
  fs.writeFileSync(path.join(OUT, 'tray@2x.png'), buf('tray-32'));

  // .ico with embedded PNGs (supported since Windows Vista)
  const sizes = [16, 32, 48, 256];
  const images = sizes.map((s) => buf('icon-' + s));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  sizes.forEach((s, i) => {
    const e = 6 + i * 16;
    header.writeUInt8(s >= 256 ? 0 : s, e); header.writeUInt8(s >= 256 ? 0 : s, e + 1);
    header.writeUInt8(0, e + 2); header.writeUInt8(0, e + 3);
    header.writeUInt16LE(1, e + 4); header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(images[i].length, e + 8); header.writeUInt32LE(offset, e + 12);
    offset += images[i].length;
  });
  fs.writeFileSync(path.join(OUT, 'icon.ico'), Buffer.concat([header, ...images]));
  console.log('icons written to', OUT);
})();
