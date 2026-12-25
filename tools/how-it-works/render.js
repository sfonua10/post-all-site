// Turns index.html into frames: one picture for every thirtieth of a second, written to the folder given.
// It serves the repository on a local port so the page can load the site's own fonts and logos.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '../..');
const out = path.resolve(process.argv[2] || 'frames');
const only = process.argv[3] ? process.argv[3].split(',').map(Number) : null;
const FPS = 30;
const types = { '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.css': 'text/css' };

(async () => {
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  fs.mkdirSync(out, { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  page.on('pageerror', (e) => { console.error(String(e)); process.exitCode = 1; });
  await page.goto('http://127.0.0.1:' + server.address().port + '/tools/how-it-works/index.html?render');
  await page.waitForFunction('window.READY === true');
  const seconds = await page.evaluate('window.DURATION');

  if (only) {
    for (const s of only) {
      await page.evaluate((ms) => window.seek(ms), s * 1000);
      await page.screenshot({ path: path.join(out, 't' + s.toFixed(2).padStart(5, '0') + '.png') });
    }
  } else {
    const frames = Math.round(seconds * FPS);
    for (let i = 0; i <= frames; i++) {
      await page.evaluate((ms) => window.seek(ms), (i * 1000) / FPS);
      await page.screenshot({ path: path.join(out, 'f' + String(i).padStart(4, '0') + '.png') });
    }
    console.log(frames + 1 + ' frames, ' + seconds + ' seconds');
  }
  await browser.close();
  server.close();
})();
