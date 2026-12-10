// Kontrol af stofkortet (Progressioner/stofkort).
//
//   node værktøj/stofkort-test.mjs
//
// Tjekker, at id'er er entydige, at alle henvisninger findes, at der ikke
// er ring i forudsætningerne, at lokale links findes, og at analysen af
// bøgerne finder nogle kendte huller.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  BEGREBER, KATEGORIER, KLYNGER, BOEGER, B, ANALYSER, forfaedre, analyserBog,
} from '../Progressioner/stofkort/model.js';

const rod = fileURLToPath(new URL('..', import.meta.url));
let fejl = 0;
const tjek = (ok, tekst) => { if (!ok) { fejl++; console.log('  ✗ ' + tekst); } };

const ids = BEGREBER.map((b) => b.id);
tjek(new Set(ids).size === ids.length, 'begrebernes id\'er er entydige');
const kat = new Set(KATEGORIER.map((k) => k.id));
const kl = new Set(KLYNGER.map((k) => k.id));

for (const b of BEGREBER) {
  tjek(kat.has(b.kat), `${b.id}: kategorien ${b.kat}`);
  tjek(kl.has(b.klynge), `${b.id}: klyngen ${b.klynge}`);
  tjek(b.kort.length > 10, `${b.id}: har en forklaring`);
  for (const r of [...b.kraever, ...b.godt]) tjek(!!B[r], `${b.id}: henvisningen ${r} findes`);
  tjek(!b.kraever.some((r) => b.godt.includes(r)), `${b.id}: samme begreb både i kræver og godt`);
  for (const [, url] of b.sim) {
    const sti = decodeURI(url.split(/[?#]/)[0]).replace(/^\//, '');
    tjek(existsSync(rod + sti) || existsSync(rod + sti + 'index.html'), `${b.id}: linket ${url} findes`);
  }
}

// Ingen ring: et begreb må ikke være sin egen forudsætning.
for (const b of BEGREBER) tjek(!forfaedre(b.id).has(b.id), `${b.id}: ring i forudsætningerne`);

const afsnitIds = [];
for (const bog of BOEGER) {
  for (const a of bog.afsnit) {
    afsnitIds.push(a.id);
    for (const r of [...(a.indf ?? []), ...(a.bruger ?? [])]) tjek(!!B[r], `${a.id}: begrebet ${r} findes`);
    tjek(!(a.indf ?? []).some((r) => (a.bruger ?? []).includes(r)), `${a.id}: samme begreb indført og brugt`);
    if (a.s) tjek(a.s[0] <= a.s[1], `${a.id}: sidetal ${a.s}`);
    for (const f of a.fejl ?? []) tjek(!a.s || (f.s >= a.s[0] && f.s <= a.s[1]), `${a.id}: fejlen s. ${f.s} ligger i afsnittet`);
  }
  tjek(bog.afsnit.every((a) => a.s || a.nr), `${bog.id}: hvert afsnit har sidetal eller nummer`);
  if (bog.afsnit.every((a) => a.s)) {
    const s = bog.afsnit.map((a) => a.s[0]);
    tjek(s.every((x, i) => i === 0 || x >= s[i - 1]), `${bog.id}: afsnittene står i siderækkefølge`);
  }
}
tjek(new Set(afsnitIds).size === afsnitIds.length, 'afsnittenes id\'er er entydige');

// Kendte huller
const ngc = ANALYSER.ngc;
tjek(ngc.huller.some((h) => h.mangler === 'f.temperatur' && h.type === 'senere'), 'NGC: temperatur forklares efter strålingen');
tjek(ngc.aldrig.includes('s.kulstof'), 'NGC: kulstofkredsløbet forklares ikke');
tjek(ngc.aldrig.includes('rp.klimadiagram'), 'NGC: klimadiagrammet forklares ikke');
const vv = ANALYSER.vv;
tjek(vv.huller.some((h) => h.mangler === 'p.drivhus' && h.type === 'opslag'), 'VV: emneafsnittet slår drivhuseffekten op i fagdisciplinen');

const ib = ANALYSER.ibog;
tjek(ib.huller.some((h) => h.mangler === 'r.aarstider' && h.begreber.includes('s.milankovic') && h.type === 'senere'), 'iBog: Milanković før årstiderne');
tjek(ib.aldrig.includes('f.varmekap'), 'iBog: varmekapacitet forklares ikke');
tjek(!!ib.foerst['rp.klimadiagram'], 'iBog: hydrotermfiguren forklares');

// Analysen selv
{
  const bog = { afsnit: [
    { id: 'a', s: [1, 1], indf: ['p.adiabatisk'] },
    { id: 'b', s: [2, 2], indf: ['f.gaslov'] },
  ] };
  const r = analyserBog(bog);
  tjek(r.huller.some((h) => h.mangler === 'f.gaslov' && h.type === 'senere'), 'en forudsætning senere i bogen findes');
  tjek(r.aldrig.includes('f.faseskift'), 'en forudsætning, der mangler, findes');
}

console.log(fejl ? `\n${fejl} fejl` : `Alt i orden (${BEGREBER.length} begreber, ${afsnitIds.length} afsnit)`);
process.exit(fejl ? 1 : 0);
