// Åbner alle simuleringer i geografi/ og biologi/ og melder konsolfejl,
// filer der ikke kan hentes (4xx/5xx) og om gamle X.html-adresser sender
// videre til X/ med ?søgning og #hash i behold.
//   python3 -m http.server 8777 &   node værktøj/sidetjek.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const PORT = process.env.PORT || 8777;
const ROD = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const sider = [];
for (const fag of ['geografi', 'biologi']) {
  for (const f of fs.readdirSync(path.join(ROD, fag)).sort()) {
    if (f.endsWith('.html')) sider.push(`${fag}/${f.slice(0, -5)}`);
  }
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
let fejl = 0;
for (const side of sider) {
  const page = await ctx.newPage();
  const problemer = [];
  page.on('pageerror', e => problemer.push('JS: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') problemer.push('konsol: ' + m.text()); });
  page.on('response', r => {
    const u = r.url();
    if (r.status() >= 400 && u.includes(`localhost:${PORT}`)) problemer.push(`${r.status()} ${u}`);
  });
  await page.goto(`http://localhost:${PORT}/${side}/`, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  // Gammel adresse skal sende videre med søgning og hash
  // (første hop — siden må selv rette ukendte værdier bagefter)
  const omdir = await ctx.newPage();
  const hop = [];
  omdir.on('framenavigated', f => { if (f === omdir.mainFrame()) hop.push(f.url()); });
  await omdir.goto(`http://localhost:${PORT}/${side}.html?a=1#b=2`, { waitUntil: 'load' });
  await omdir.waitForTimeout(300);
  const forventet = `http://localhost:${PORT}/${side}/?a=1#b=2`;
  if (hop[1] !== forventet) problemer.push('omdirigering: ' + hop.join(' → '));
  await omdir.close();
  const relevante = problemer.filter(p => !/favicon|fonts\.g|cdn|Failed to load resource: net::ERR/.test(p));
  console.log(`${relevante.length ? '✗' : '✓'} ${side}/`);
  for (const p of relevante) console.log('    ' + p);
  fejl += relevante.length ? 1 : 0;
  await page.close();
}
await browser.close();
console.log(`\n${sider.length - fejl}/${sider.length} sider uden fejl`);
process.exit(fejl ? 1 : 0);
