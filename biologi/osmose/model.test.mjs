// node biologi/osmose/model.test.mjs
import assert from 'node:assert/strict';
import { nyCelle, skridt, indeni, turgor, tonicitet, procentNaCl, CELLER } from './model.js';
import { blodForm, planteForm, KUGLEVOLUMEN } from './form.js';
const koer = (type, ude, s = 60, start = 300) => { const c = nyCelle(type, start); for (let i = 0; i < s * 20; i++) skridt(c, ude, 0.05); return c; };
const naer = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} skulle være ${b} ± ${d}`);

naer(koer('blod', 300).V, 1, 1e-9);                       // isotonisk: intet sker
for (const u of [160, 200, 600, 1100]) {                  // ligevægt uden væg: samme koncentration
  const c = koer('blod', u); assert.equal(c.sprunget, false); naer(indeni(c), u, 1);
}
naer(koer('blod', 600).V, 0.7, 0.002);                    // 0,4 + 0,6·300/600
for (const u of [0, 100, 150]) assert.ok(koer('blod', u).sprunget, `skal sprænges ved ${u}`);
{ const c = koer('blod', 0); for (let i = 0; i < 400; i++) skridt(c, 300, 0.05); assert.ok(c.sprunget, 'hæmolyse kan ikke gøres om'); }
{ const c = koer('plante', 0); assert.equal(c.sprunget, false); naer(turgor(c), 6.9, 0.3); naer(turgor(c), indeni(c) * 0.0248, 0.05); }
{ const c = koer('plante', 1100); assert.ok(c.V < 0.4); assert.equal(turgor(c), 0); for (let i = 0; i < 1200; i++) skridt(c, 0, 0.05); assert.ok(turgor(c) > 6, 'plasmolyse kan gøres om'); }
for (const V of [0.6, 1.3]) { const c = { ...nyCelle('blod'), V }; naer(indeni(c) * (V - CELLER.blod.b), 180, 1e-9); }  // fast antal partikler
for (const s of [50, 600]) naer(koer('blod', s, 20, s).V, 1, 1e-9);
assert.deepEqual([0, 300, 315, 320].map(u => tonicitet(u)), ['hypo', 'iso', 'iso', 'hyper']);
naer(procentNaCl(300), 0.88, 0.005);
naer(KUGLEVOLUMEN, CELLER.blod.spraeng, 0.03);            // geometrien giver sprænggrænsen
for (const V of [0.55, 1, 1.3, 1.57]) { const f = blodForm(V), p = { x: 200, y: 180 }; f.skubInd(p, 5); assert.ok(f.inde(p.x, p.y, 5)); p.x = 20; p.y = 1; f.skubUd(p, 5); assert.ok(!f.inde(p.x, p.y, -4)); }
for (const V of [0.33, 1, 1.07]) { const f = planteForm(V), p = { x: 230, y: 140 }; f.skubInd(p, 5); assert.ok(f.inde(p.x, p.y, 5)); }
console.log('Osmosemodellen: alle tjek bestået. Kuglevolumen', KUGLEVOLUMEN.toFixed(3));
