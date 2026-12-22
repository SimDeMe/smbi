// node biologi/enzymhastighed/model.test.mjs     (ca. et minut)
// Kontrollerer, at figurens molekyler giver den hastighed, kurven viser, og at
// denaturering følger søstersiden biologi/enzymer/.
import assert from 'node:assert/strict';
import * as M from './model.js';
import { Beholder } from './beholder.js';
import { KURVER, hastighed as soester, denatureret } from '../enzymer/model.js';

// fast tilfældighed, så testen giver det samme hver gang
function terning(a){ return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const naer = (a, b, d, hvad) => assert.ok(Math.abs(a - b) <= d, `${hvad}: ${a} skulle være ${b} ± ${d}`);
const koer = (b, s) => { for (let i = 0; i < s * 60; i++) b.skridt(1 / 60); };

/* 1. Samme temperaturkurve og samme varige skade som biologi/enzymer/ */
for (let t = 0; t <= 70; t++) naer(M.procentAfHoejeste(t), soester(KURVER.temp, t), 1e-9, `kurven ved ${t} °C`);
for (const [hoej, t] of [[65, 37], [50, 20], [45, 37], [43, 30], [42, 10], [39, 5]]) for (const e of [5, 10, 15]){
  const b = new Beholder({ t: hoej, e, s: 30, reaktion: 'breakdown', tilfaeldig: terning(e) });
  koer(b, 4); b.saetTemp(t); koer(b, 6);
  naer(b.denaturerede(), e * denatureret(KURVER.temp, t, t, hoej), 0.51, `denaturerede ${hoej}→${t} °C`);
}

/* 2. Kogt enzym virker ikke igen; koldt gør; friske enzymer hjælper */
{ const b = new Beholder({ t: 37, e: 10, s: 30, reaktion: 'breakdown', tilfaeldig: terning(1) });
  b.saetTemp(5); koer(b, 5); b.saetTemp(37); koer(b, 5); assert.equal(b.varigt(), 0);
  b.saetTemp(65); koer(b, 4); assert.equal(b.virker(), 0); assert.equal(b.maaling().prMin, 0);
  b.saetTemp(37); koer(b, 20); assert.equal(b.varigt(), 10); assert.equal(b.haendelser.length, 0);
  b.saetEnzymer(12); assert.equal(b.varigt(), 10); assert.equal(b.virker(), 2);
  b.saetReaktion('synthesis'); assert.equal(b.varigt(), 10);
  b.nyeEnzymer(); assert.equal(b.virker(), 12); }

/* 3. Yderpunkter og mætning */
for (const r of Object.keys(M.REAKTIONER)){
  const dobbelt = s => M.hastighed(37, 5, 2 * s, r) / M.hastighed(37, 5, s, r);
  assert.ok(dobbelt(100) < 1.4 && dobbelt(100) < dobbelt(10) - 0.3, 'mætning: ekstra substrat hjælper mindre og mindre');
  assert.ok(M.hastighed(37, 5, 1e6, r) <= 5 * 60 / M.OMDANNELSE, 'aldrig over enzymernes loft');
  assert.ok(M.hastighed(37, 10, 60, r) > 1.8 * M.hastighed(37, 5, 60, r), 'næsten i takt med enzymmængden');
  assert.ok(M.hastighed(37, 15, 5, r) < 2.5 * M.hastighed(37, 5, 5, r), 'enzymerne deler et knapt substrat');
  assert.equal(M.hastighed(37, 0, 30, r), 0);
  assert.ok(M.friskHastighed(70, 15, 100, r) < 0.02 * M.friskHastighed(M.OPTIMUM, 15, 100, r));
}
/* 4. Talt i figuren = beregnet = kurven, for flere temperaturer og mængder */
let vaerst = 0, antal = 0;
for (const reaktion of Object.keys(M.REAKTIONER))
  for (const [e, s] of [[10, 30], [5, 100], [15, 100], [15, 10]])
    for (const t of [5, 20, 37, 40, 45, 50]){
      const b = new Beholder({ t, e, s, reaktion, tilfaeldig: terning(antal * 97 + 5) });
      koer(b, 4 + 4 / M.fart(t));
      let n = 0; const f = b.faerdig; b.faerdig = function(z){ n++; f.call(this, z); };
      const sek = Math.min(1500, 300 / M.fart(t)); koer(b, sek);
      const maalt = 60 * n / sek, model = M.hastighed(t, b.virker(), s, reaktion), kurve = M.friskHastighed(t, e, s, reaktion);
      // 5 % systematisk (denaturerede enzymer spærrer lidt for vejen) + tre standardafvigelser for et tilfældigt antal
      const tolerance = 0.05 * model + 3 * 60 * Math.sqrt(Math.max(n, 1)) / sek;
      naer(maalt, model, tolerance, `${reaktion} t=${t} E=${e} S=${s}`);
      // kurven er gennemsnittet; et helt antal enzymer rammer den på et halvt enzym nær
      naer(model, kurve, 0.5 * M.hastighed(t, 1, s, reaktion) + 1e-6, `kurve ${reaktion} t=${t} E=${e} S=${s}`);
      if (n > 300) vaerst = Math.max(vaerst, Math.abs(maalt / model - 1));
      if (process.argv.includes('--tabel')) console.log(reaktion.padEnd(10), `t=${t} E=${e} S=${s}`.padEnd(18), 'talt', maalt.toFixed(1).padStart(6), 'beregnet', model.toFixed(1).padStart(6), 'kurve', kurve.toFixed(1).padStart(6));
      antal++;
    }

console.log(`Alle tjek bestået. ${antal} forsøg; største afvigelse mellem talt og beregnet (mindst 300 reaktioner): ${(100 * vaerst).toFixed(1)} %. Optimum ${M.OPTIMUM} °C.`);
