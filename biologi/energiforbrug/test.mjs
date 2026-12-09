// Test af beregningsmodellen mod håndregnede tal.   node biologi/energiforbrug/test.mjs
import assert from 'node:assert/strict';
import { bmrKcal, beregn, bmi, bmiTekst, DAGE, AKTIVITETER, AKT, KCAL_TIL_KJ } from './model.js';

const næsten = (a, b, tol = 1e-6, tekst = '') => assert.ok(Math.abs(a - b) <= tol, `${tekst} ${a} ≠ ${b}`);

// Basalstofskifte, kvinde 17 år, 168 cm, 60 kg
const k = { koen: 'k', alder: 17, hoejde: 168, vaegt: 60 };
næsten(bmrKcal({ ...k, formel: 'mifflin' }), 10*60 + 6.25*168 - 5*17 - 161, 1e-9, 'Mifflin kvinde');   // 1404
næsten(bmrKcal({ ...k, formel: 'mifflin' }), 1404, 1e-9);
næsten(bmrKcal({ ...k, formel: 'harris' }), 447.593 + 9.247*60 + 3.098*168 - 4.330*17, 1e-9, 'Harris kvinde');
// Mand 40 år, 180 cm, 80 kg: Mifflin = 800 + 1125 − 200 + 5 = 1730
næsten(bmrKcal({ koen: 'm', alder: 40, hoejde: 180, vaegt: 80, formel: 'mifflin' }), 1730, 1e-9, 'Mifflin mand');
næsten(bmrKcal({ koen: 'm', alder: 40, hoejde: 180, vaegt: 80, formel: 'harris' }), 88.362 + 13.397*80 + 4.799*180 - 5.677*40, 1e-9, 'Harris mand');
assert.equal(bmrKcal({ formel: 'egen', egenKcal: 1800 }), 1800);

// Kun søvn (BMR · 1,0) og resten stillesiddende (1,3): 8 t søvn + 16 t · 1,3
{
  const r = beregn({ bmr: 2400, tider: { soevn: 8 } });
  // BMR/24 = 100 kcal/t → 800 + 16·130 = 2880
  næsten(r.total, 2880, 1e-9, 'søvn + rest');
  næsten(r.extra, 480, 1e-9, 'extra = 16 t · 0,3 · 100');
  næsten(r.pal, 1.2, 1e-9);
  assert.equal(r.rest, 16);
}
// Cykle 1 t MET 6,8 ved BMR/24 = 100 → samlet 680, heraf 580 udover BMR
{
  const r = beregn({ bmr: 2400, tider: { soevn: 8, cykleRask: 1 } });
  const p = r.poster.find(p => p.id === 'cykleRask');
  næsten(p.samlet, 680, 1e-9); næsten(p.extra, 580, 1e-9);
  næsten(r.bmr + r.extra, r.total, 1e-9, 'BMR + extra = total uden DIT');
}
// Hele døgnet fordelt → resten er 0
{
  const r = beregn({ bmr: 2400, tider: { soevn: 8, skole: 16 } });
  assert.equal(r.rest, 0);
  næsten(r.total, 800 + 16 * 150, 1e-9);
}
// Kostens varmeudvikling: +10 %, PAL uændret
{
  const uden = beregn({ bmr: 2400, tider: { soevn: 8 } });
  const med = beregn({ bmr: 2400, tider: { soevn: 8 }, dit: true });
  næsten(med.total, uden.total * 1.1, 1e-9);
  næsten(med.pal, uden.pal, 1e-12);
}
// Alle eksempeldøgn: højst 24 timer, total = BMR + udover + (rest), PAL fornuftig
for (const [id, d] of Object.entries(DAGE)) {
  const sum = Object.values(d.tider).reduce((s, t) => s + t, 0);
  assert.ok(sum <= 24, `${id} over 24 t`);
  for (const a of Object.keys(d.tider)) assert.ok(AKT[a], `${id}: ukendt aktivitet ${a}`);
  const r = beregn({ bmr: 1404, tider: d.tider });
  assert.ok(r.pal > 1.1 && r.pal < 2.4, `${id}: PAL ${r.pal}`);
  næsten(r.bmr + r.extra, r.poster.reduce((s, p) => s + p.samlet, 0), 1e-9, `${id} sum`);
}
// Alle aktiviteter har MET ≥ 1, så »udover basalstofskiftet« aldrig er negativt
assert.ok(AKTIVITETER.every(a => a.met >= 1));
// BMI: 60 kg / 1,68² m² = 21,26 → 21,3
assert.equal(bmi({ hoejde: 168, vaegt: 60 }), 21.3);
assert.equal(bmi({ hoejde: 180, vaegt: 81 }), 25);
assert.deepEqual([18.4, 18.5, 24.9, 25, 29.9, 30].map(v => bmiTekst(v, 18)),
  ['undervægt', 'normalvægt', 'normalvægt', 'overvægt', 'overvægt', 'svær overvægt']);
assert.equal(bmiTekst(21.3, 17), 'andre grænser <18 år');
// Enhed
næsten(1000 * KCAL_TIL_KJ, 4184, 1e-9);
console.log('energiforbrug/model.js: alle tests bestået');
