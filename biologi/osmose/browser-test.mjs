// Kør med en lokal server på port 8777: node biologi/osmose/browser-test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROD = `http://localhost:${process.env.PORT || 8777}/biologi/osmose/`;
const b = await chromium.launch();
const fejl = [];
const aabn = async (q, o = {}) => {
  const c = await b.newContext({ viewport: { width: 1366, height: 625 }, ...o }), p = await c.newPage();
  p.on('pageerror', e => fejl.push(e.message)); await p.goto(ROD + q); await p.locator('#t-inde0').waitFor(); return p;
};
const t = (p, id) => p.locator('#' + id).innerText();
await Promise.all([
  (async () => {                       // sprængning, ny væske hjælper ikke, ny celle gør
    const p = await aabn('', { reducedMotion: 'reduce' });
    await p.getByRole('button', { name: 'Rent vand' }).click(); assert.equal(await t(p, 't-vol0'), 'sprængt');
    await p.getByRole('button', { name: 'Kropsvæske' }).click(); assert.equal(await t(p, 't-vol0'), 'sprængt');
    await p.getByRole('button', { name: 'Ny celle' }).click(); assert.equal(await t(p, 't-vol0'), '100 %');
    await p.locator('#ude').focus(); for (let i = 0; i < 10; i++) await p.keyboard.press('ArrowRight');
    assert.equal(await t(p, 'ude-tal'), '400 mmol/L'); assert.equal(await t(p, 't-inde0'), '400');
    await p.getByRole('button', { name: 'Begge' }).click(); await p.getByRole('button', { name: 'Rent vand' }).click();
    assert.match(await t(p, 't-tryk1'), /^6,\d bar$/); assert.match(await t(p, 'forklaring2'), /turgor/);
    await p.waitForTimeout(600); assert.match(p.url(), /ude=0&inde=300&celle=begge/);
  })(),
  (async () => {                       // gamle links og projektor
    const p = await aabn('?projektor=1#ude=100&inde=200', { reducedMotion: 'reduce' });
    assert.equal(await t(p, 'ude-tal'), '100 mmol/L'); assert.match(await t(p, 't-vol0'), /%|sprængt/);
    assert.equal(await p.locator('nav').isVisible(), false);
  })(),
  (async () => {                       // partiklerne følger modellen, og saltet bliver i cellen
    const p = await aabn('#celle=plante&ude=300');
    const r = await p.evaluate(async () => {
      const { Skaal } = await import('./skaal.js'), { nyCelle, skridt } = await import('./model.js');
      return ['blod', 'plante'].map(type => {
        const s = new Skaal(nyCelle(type), false); s.placer({ x: 0, y: 0, b: 900, h: 400 }, 300);
        const salt = () => s.salt.filter(p => p.inde).length, vand = () => s.vand.filter(p => p.inde).length;
        const foer = [salt(), vand()];
        for (let i = 0; i < 600; i++) { skridt(s.celle, 700, 1 / 60); s.opdater(1 / 60, 700); }
        return { foer, efter: [salt(), vand()], maal: s.maalVand(), forkert: [...s.salt, ...s.vand].filter(p => p.inde !== s.form.inde(p.x, p.y, 0)).length };
      });
    });
    for (const x of r) {
      assert.equal(x.efter[0], x.foer[0], 'salt må ikke krydse'); assert.ok(Math.abs(x.efter[1] - x.maal) <= 3, `vand ${x.efter[1]} mod ${x.maal}`);
      assert.ok(x.efter[1] < x.foer[1]); assert.ok(x.forkert <= 1, `${x.forkert} på den forkerte side`);
    }
    await p.locator('#ude').fill('800'); await p.waitForTimeout(6500);
    assert.ok(Math.abs(parseInt(await t(p, 't-inde0')) - 800) < 15);
    await p.getByRole('button', { name: 'Pause' }).click(); assert.equal(await p.locator('#pause').innerText(), 'Fortsæt');
  })(),
  ...[[1280, 577], [1366, 625], [1536, 730], [390, 750]].map(async ([width, height]) => {
    for (const celle of ['blod', 'begge']) {
      const p = await aabn('#ude=0&celle=' + celle, { viewport: { width, height }, reducedMotion: 'reduce' });
      const m = await p.evaluate(() => ({ bred: document.documentElement.scrollWidth, felt: document.getElementById('felt').getBoundingClientRect().bottom, panel: (e => e.scrollHeight - e.clientHeight)(document.querySelector('.panel')), figur: document.getElementById('laerred').clientHeight }));
      assert.ok(m.bred <= width, 'vandret rulning'); assert.ok(m.figur > 240, `figur ${m.figur}`);
      if (width > 860) { assert.ok(m.felt <= height, `${width}: felt ${m.felt}`); assert.ok(m.panel <= 1, `${width} ${celle}: panel +${m.panel}`); }
      await p.context().close();
    }
  }),
]);
assert.deepEqual(fejl, []);
await b.close();
console.log('Osmose i browseren: alle tjek bestået');
