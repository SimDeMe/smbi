// Test af 3D-hjertet: node biologi/byg-hjertet/browser-test.mjs   (kræver server på 8777)
// Selve opgaven testes af byg-motor/selvtest.mjs; her testes 3D-visningen og reserven.
import { chromium } from '../../værktøj/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
const URL_ = 'http://localhost:8777/biologi/byg-hjertet/';
const uden = (p) => p.route(/cloudflareinsights\.com\//, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));

async function med3D() {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1366, height: 625 }, reducedMotion: 'reduce' });
  const fejl = []; p.on('pageerror', (e) => fejl.push(e.stack)); await uden(p);
  await p.goto(URL_ + '#hjerte'); await p.waitForFunction(() => window.hjerte3D);
  assert.equal(await p.locator('#figur[data-hjerte3d="klar"]').count(), 1);

  // Hver prik skal pege på sin egen del i alle vinkler (det, der ses, hvor prikken er)
  await p.evaluate(() => window.bygFiguren.aktiv().springTil(2));
  const galt = await p.evaluate(() => {
    const m = bygFiguren.aktiv(), ud = [];
    // klapper og tråde må godt ligge foran et hulrum, og papillærmusklerne (intet ord) ligeså
    // de tynde tråde og flige skal ligge et sted under selve prikken (radius 6,5)
    const taet = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6];
    const hulrum = new Set(['hoejreForkammer', 'hoejreKammer', 'venstreForkammer', 'venstreKammer']);
    for (const drej of [-.75, -.4, 0, .17, .45, .75]) for (const vip of [-.2, .06, .45]) {
      hjerte3D.drejTil(drej, vip);
      for (const q of m.fig.pladser) {
        const o = hjerte3D.model.ordVed(...q.maal);
        const ok = o === q.ord || (hulrum.has(q.ord) && ['sejlklapper', 'senetraade'].includes(o))
          || (['sejlklapper', 'senetraade', 'lommeklapper'].includes(q.ord) && taet.some((a) => hjerte3D.model.ordVed(q.maal[0] + a, q.maal[1]) === q.ord));
        if (!ok) ud.push(`${q.ord} ved ${drej}/${vip}: ${o}`);
      }
    }
    return ud;
  });
  assert.deepEqual(galt, [], 'Prikker, der peger forkert');

  // Drej med musen: prikkerne flytter sig, og Nulstil fører tilbage
  await p.locator('.hjerte-vinkler [data-drej="0"]').click();
  await p.evaluate(() => window.scrollTo(0, document.querySelector('#byg').offsetTop - 68));
  const prik = () => p.locator('#figur .prik').first().getAttribute('cx');
  const foer = await prik(), r = await p.locator('.hjerte-laerred').boundingBox();
  await p.mouse.move(r.x + r.width * .54, r.y + r.height * .85); await p.mouse.down(); await p.mouse.move(r.x + r.width * .7, r.y + r.height * .8, { steps: 6 }); await p.mouse.up();
  await p.waitForTimeout(80);
  assert.notEqual(await prik(), foer, 'Prikkerne skal følge drejningen');
  await p.locator('.hjerte-vinkler [data-drej="0"]').click(); assert.equal(await prik(), foer, 'Nulstil');
  await p.locator('.hjerte-vinkler [data-drej=".2"]').focus(); await p.keyboard.press('Enter'); assert.notEqual(await prik(), foer, 'Drejning med tastatur');

  // Klapperne: pumpeslag, når blodet går ud gennem en lommeklap; ellers fyldning
  await p.evaluate(() => window.bygFiguren.aktiv().springTil(3));
  const aaben = () => p.evaluate(() => Object.fromEntries(Object.entries(hjerte3D.model.klapper).map(([k, v]) => [k, v.aaben])));
  const paaVej = (valg) => p.evaluate((valg) => { const r = bygFiguren.aktiv().rejseNu(); r.vej = r.veje.find((v) => v.valg === valg); r.pos = 12; r.opdater(); }, valg);
  await paaVej('tilbage op i højre forkammer'); await p.waitForTimeout(120);
  assert.deepEqual(await aaben(), { tri: 0, mit: 0, pul: 1, aor: 1 });
  await paaVej('ned gennem sejlklappen'); await p.waitForTimeout(120);
  assert.deepEqual(await aaben(), { tri: 1, mit: 1, pul: 0, aor: 0 });

  // Andre faner bruger ikke lærredet
  await p.locator('#fane-kredsloeb').click(); assert.equal(await p.locator('.hjerte-laerred').isVisible(), false); assert.equal(await p.locator('#figur .dele').isVisible(), true);
  await p.locator('#fane-hjerte').click(); assert.equal(await p.locator('.hjerte-laerred').isVisible(), true);
  // Tabt WebGL: tegningen kommer frem igen med sine egne prikker
  await p.evaluate(() => hjerte3D.model.laerred.dispatchEvent(new Event('webglcontextlost', { cancelable: true })));
  assert.equal(await p.locator('.hjerte-laerred').count(), 0); assert.equal(await p.locator('#figur .dele').isVisible(), true);
  assert.deepEqual(await p.evaluate(() => bygFiguren.aktiv().fig.pladser[0].maal), [395, 76]);
  assert.deepEqual(fejl, []); await b.close();
}
async function reserve() {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1366, height: 625 } }); await uden(p);
  await p.route(/hjerte\.glb/, (r) => r.abort());
  await p.goto(URL_ + '#hjerte'); await p.waitForFunction(() => window.bygFiguren); await p.locator('.hjerte-venter').waitFor({ state: 'detached' });
  assert.equal(await p.locator('.hjerte-laerred').count(), 0); assert.equal(await p.locator('#figur .dele').isVisible(), true); assert.equal(await p.locator('#figur .plads').count(), 5);
  await b.close();
}
await Promise.all([med3D(), reserve()]);
console.log('OK: 3D-hjertet, prikker i alle vinkler, drejning, klapper, faner og reserven uden 3D.');
