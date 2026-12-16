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
  BEGREBER, KATEGORIER, KLYNGER, EMNER, BOEGER, B, ANALYSER, forfaedre, analyserBog,
  KERNESTOF, KERNE_KLYNGE, KERNE_BEGREB, iKernestof, udenForKernestof,
} from '../Progressioner/stofkort/model.js';

const rod = fileURLToPath(new URL('..', import.meta.url));
let fejl = 0;
const tjek = (ok, tekst) => { if (!ok) { fejl++; console.log('  ✗ ' + tekst); } };

const ids = BEGREBER.map((b) => b.id);
tjek(new Set(ids).size === ids.length, 'begrebernes id\'er er entydige');
const kat = new Set(KATEGORIER.map((k) => k.id));
const kl = new Set(KLYNGER.map((k) => k.id));
const em = new Set(EMNER.map((e) => e.id));
tjek(new Set(KLYNGER.map((k) => k.id)).size === KLYNGER.length, 'klyngernes id\'er er entydige');
for (const k of KLYNGER) tjek(em.has(k.emne), `klyngen ${k.id}: emnet ${k.emne}`);
for (const e of EMNER) tjek(KLYNGER.some((k) => k.emne === e.id), `emnet ${e.id} har klynger`);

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
    tjek(em.has(a.emne), `${a.id}: emnet ${a.emne}`);
    for (const f of a.fejl ?? []) tjek(!a.s || (f.s >= a.s[0] && f.s <= a.s[1]), `${a.id}: fejlen s. ${f.s} ligger i afsnittet`);
  }
  tjek(bog.afsnit.every((a) => a.s || a.nr), `${bog.id}: hvert afsnit har sidetal eller nummer`);
  for (const e of new Set(bog.afsnit.map((a) => a.emne))) tjek(!!bog.emner?.[e]?.omfang, `${bog.id}: har omfang og note for ${e}`);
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

// Hvert begreb er forklaret i mindst én bog
for (const b of BEGREBER) tjek(BOEGER.some((bog) => ANALYSER[bog.id]?.foerst[b.id]), `${b.id}: forklares i mindst én bog`);

// Kendte huller på tværs af emnerne
tjek(ngc.huller.some((h) => h.afsnit.id === 'ngc.6' && h.mangler === 'f.faseskift' && h.type === 'senere'), 'NGC: fordampningsvarmen kommer først i hydrologikapitlet');
tjek(ngc.huller.some((h) => h.mangler === 'p.fordampning' && h.begreber.includes('s.vandbalance') && h.type === 'senere'), 'NGC: vandbalancen før fordampningen');
tjek(vv.huller.some((h) => h.afsnit.id === 'vv.j2' && h.mangler === 'p.sky' && h.type === 'opslag'), 'VV: Jordanfloden slår skydannelsen op i klimadisciplinen');
tjek(vv.aldrig.includes('m.indvinding'), 'VV: grundvandsindvinding forklares ikke');
tjek(ib.huller.some((h) => h.afsnit.id === 'ib.4.2' && h.mangler === 'f.faseskift' && h.type === 'senere'), 'iBog: vandkapitlet før fordampningsvarmen (5.6)');
tjek(ib.huller.some((h) => h.mangler === 's.vandkredsloeb' && h.begreber.includes('s.vandbalance')), 'iBog: vandbalancen før kredsløbet');

// Kendte huller i geomorfologien
tjek(ngc.huller.some((h) => h.afsnit.id === 'ngc.g2' && h.mangler === 'p.erosion' && h.type === 'senere'), 'NGC: det geologiske kredsløb (kap. 3) før erosionen (kap. 6)');
tjek(ngc.aldrig.includes('p.aeolisk'), 'NGC: klitterne uden vindens transport');
tjek(vv.huller.some((h) => h.afsnit.id === 'vv.j2g' && h.mangler === 'p.maeander' && h.type === 'opslag'), 'VV: Jordanfloden slår mæandrene op i fagdisciplinen');
tjek(vv.aldrig.includes('p.kystparallel'), 'VV: den kystparallelle transport forklares ikke');
tjek(ib.aldrig.includes('p.gletsjer'), 'iBog: gletsjerne forklares ikke');
tjek(ib.huller.some((h) => h.afsnit.id === 'ib.2.5' && h.mangler === 'fn.havstigning' && h.type === 'senere'), 'iBog: kysten før havstigningen (3.1)');

// Kendte huller i pladetektonikken
tjek(ngc.huller.some((h) => h.afsnit.id === 'ngc.t2' && h.mangler === 's.aktualisme' && h.type === 'senere'), 'NGC: Wegener bruger det aktualistiske princip før kapitel 6');
tjek(!ngc.foerst['fn.tsunami'], 'NGC: tsunamier er ikke med');
tjek(vv.huller.some((h) => h.afsnit.id === 'vv.t0' && h.mangler === 'fn.jsboelger' && h.type === 'senere'), 'VV: Jordens opbygning før jordskælvsbølgerne');
tjek(!vv.foerst['rp.magnetstriber'], 'VV: de magnetiske striber er ikke med');
tjek(vv.huller.some((h) => h.afsnit.id === 'vv.v1' && h.mangler === 's.pladetektonik' && h.type === 'opslag'), 'VV: vulkanemnet slår pladetektonikken op i fagdisciplinen');
tjek(ib.huller.some((h) => h.afsnit.id === 'ib.1.1' && h.mangler === 's.pladetektonik' && h.type === 'senere'), 'iBog: superkontinenterne før pladetektonikken');

// Kendte huller i energien
tjek(ngc.huller.some((h) => h.afsnit.id === 'ngc.e5' && h.mangler === 's.elsystem' && h.type === 'aldrig'), 'NGC: lagring uden forklaring af elnettet');
tjek(!ngc.foerst['m.biomasse'] && !ngc.foerst['p.geotermi'], 'NGC: biomasse og geotermi er ikke med');
tjek(vv.huller.some((h) => h.afsnit.id === 'vv.o2' && h.mangler === 'f.poroesitet' && h.type === 'opslag'), 'VV: olieemnet slår porøsiteten op i fagdisciplinen');
tjek(ib.huller.some((h) => h.afsnit.id === 'ib.7.4' && h.mangler === 'p.migration' && h.type === 'senere'), 'iBog: indvindingen før olien er dannet og vandret');
tjek(ib.huller.some((h) => h.mangler === 's.energikilder' && h.type === 'aldrig'), 'iBog: fornybare og ikke-fornybare kilder forklares ikke');

// Kendte huller i produktion, befolkning og bæredygtighed
tjek(ngc.huller.some((h) => h.afsnit.id === 'ngc.p2' && h.mangler === 'r.befvaekst' && h.type === 'senere'), 'NGC: Boserup før befolkningsvæksten');
tjek(ngc.aldrig.includes('p.globalisering') && !ngc.foerst['r.urbanisering'], 'NGC: globaliseringen forklares ikke, og byerne er ikke med');
tjek(vv.huller.some((h) => h.afsnit.id === 'vv.a3' && h.mangler === 'rp.noegletal' && h.type === 'opslag'), 'VV: Afrikaemnet slår de demografiske nøgletal op i fagdisciplinen');
tjek(!vv.foerst['m.verdensmaal'], 'VV: verdensmålene er ikke med');
tjek(ib.huller.some((h) => h.afsnit.id === 'ib.6.3' && h.mangler === 's.befligning' && h.type === 'senere'), 'iBog: dødsraten bruges før befolkningsbegreberne i 6.8');
tjek(ib.huller.some((h) => h.afsnit.id === 'ib.6.8' && h.mangler === 'rp.bnp' && h.type === 'aldrig'), 'iBog: indkomstgrupper uden forklaring af BNI');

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


// Kernestoffet: alle klynger er fordelt, alle punkter findes og har begreber.
const kId = new Set(KERNESTOF.map((k) => k.id));
tjek(KERNESTOF.length === 12, 'læreplanen har 12 kernestofpunkter');
for (const k of KLYNGER) tjek(k.id in KERNE_KLYNGE, `klyngen ${k.id} har kernestof (eller [])`);
for (const id of Object.keys(KERNE_KLYNGE)) tjek(kl.has(id), `kernestof for ukendt klynge ${id}`);
for (const id of Object.keys(KERNE_BEGREB)) tjek(B[id], `kernestof for ukendt begreb ${id}`);
for (const b of BEGREBER) for (const k of b.k) tjek(kId.has(k), `${b.id}: kernestof ${k} findes`);
for (const k of KERNESTOF) tjek(iKernestof(k.id).length >= 3, `${k.id} har begreber`);
tjek(udenForKernestof().length < 40, 'de fleste begreber hører til et kernestofpunkt');

console.log(fejl ? `\n${fejl} fejl` : `Alt i orden (${BEGREBER.length} begreber, ${afsnitIds.length} afsnit)`);
process.exit(fejl ? 1 : 0);
