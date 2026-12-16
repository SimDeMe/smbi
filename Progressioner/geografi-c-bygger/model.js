// Beregningerne bag Geografi C-byggeren. Ingen DOM her, så de kan testes
// med node (værktøj/geografi-c-bygger-test.mjs).
import { KERNESTOF, FYSIK, UNDEREMNER, EMNER, RAMMER } from './data.js';
import { BOEGER, B as BEGREB } from '../stofkort/model.js';

export const UE = Object.fromEntries(UNDEREMNER.map((u, i) => [u.id, { ...u, nr: i }]));
const EMNE = Object.fromEntries(EMNER.map((e) => [e.id, e]));
export const omraadeFor = (u) => EMNE[UE[u.id ?? u].emne].omr;

// Valgte underemner i undervisningsrækkefølge: tema for tema, og inden for
// et tema i den faglige progressions rækkefølge.
export function raekkefoelge(valg) {
  return Object.entries(valg)
    .filter(([id, t]) => t > 0 && UE[id])
    .map(([id, t]) => ({ u: UE[id], tema: t }))
    .sort((a, b) => a.tema - b.tema || a.u.nr - b.u.nr);
}

// ── Bøgerne, hentet fra stofkortet ──────────────────────────────
export { BOEGER, BEGREB };
export const AFSNIT = {};
for (const bog of BOEGER) for (const a of bog.afsnit) AFSNIT[a.id] = { ...a, bog };

// Sideintervaller i én bog: stofkortets afsnit plus evt. ekstra sider.
export function bogSider(u, bog) {
  const iv = [...(u.sider?.[bog] ?? [])];
  for (const id of u.afsnit) if (AFSNIT[id].bog.id === bog && AFSNIT[id].s) iv.push([...AFSNIT[id].s]);
  iv.sort((x, y) => x[0] - y[0]);
  const ud = [];
  for (const [a, b] of iv) {
    const sidst = ud.at(-1);
    if (sidst && a <= sidst[1] + 1) sidst[1] = Math.max(sidst[1], b);
    else ud.push([a, b]);
  }
  return ud;
}
// Afsnittene i én bog (til bøger uden sidetal, iBogen).
export const bogAfsnit = (u, bog) => u.afsnit.map((id) => AFSNIT[id]).filter((a) => a.bog.id === bog);

// Faglige fejl og forældede tal i underemnets afsnit.
export function bogFejl(u) {
  return u.afsnit.flatMap((id) => (AFSNIT[id].fejl ?? []).map((f) => ({ ...f, afsnit: AFSNIT[id], bog: AFSNIT[id].bog })));
}

// Antal sider i en bog (Naturgeografi C), uden at tælle overlap mellem underemner dobbelt.
export function sider(liste, bog = 'ngc') {
  const s = new Set();
  for (const u of liste) for (const [a, b] of bogSider(u, bog)) for (let p = a; p <= b; p++) s.add(p);
  return s.size;
}

// ── Forudsætninger fra stofkortet ───────────────────────────────
// Hvem «ejer» et begreb: et underemne eller en fysikklods ('F:id').
export const HJEM = {};
for (const f of FYSIK) for (const b of f.b) HJEM[b] = `F:${f.id}`;
for (const u of UNDEREMNER) for (const b of u.b) HJEM[b] = u.id;

// Det, stofkortet siger, et underemne bygger på: underemner, det kræver eller
// har gavn af, og fysikklodser. Hver post har begrundelsen [begreb, forudsætning].
// En case er et valgfrit eksempel og giver kun «godt at have».
export function stofkortForudsaetninger(id) {
  const ud = { kraever: {}, godt: {}, fysik: {}, fysikGodt: {} };
  for (const b of UE[id].b) {
    const kat = BEGREB[b].kat;
    for (const [liste, haard] of [[BEGREB[b].kraever, kat !== 'case'], [BEGREB[b].godt, false]]) {
      for (const r of liste) {
        const h = HJEM[r];
        if (!h || h === id) continue;
        const fys = h.startsWith('F:');
        const maal = fys ? (haard ? ud.fysik : ud.fysikGodt) : (haard ? ud.kraever : ud.godt);
        (maal[fys ? h.slice(2) : h] ??= []).push([b, r]);
      }
    }
  }
  return ud;
}

const empiriTyper = ['lab', 'felt', 'data'];

export function beregn(valg) {
  const raek = raekkefoelge(valg);
  const pos = Object.fromEntries(raek.map((r, i) => [r.u.id, i]));
  const liste = raek.map((r) => r.u);

  // Fysik just in time: indføres i første valgte underemne, der bruger klodsen.
  const fysikInd = {}; // klods -> underemne-id
  for (const u of liste) for (const f of u.fysik) if (!fysikInd[f]) fysikInd[f] = u.id;

  // Kernestof
  const k = {};
  for (const ks of KERNESTOF) k[ks.id] = { hoved: [], bi: [] };
  for (const u of liste) {
    for (const id of u.k) k[id].hoved.push(u.id);
    for (const id of u.ks) k[id].bi.push(u.id);
  }
  const kStatus = Object.fromEntries(Object.entries(k).map(([id, v]) => [
    id, v.hoved.length ? 'daekket' : v.bi.length ? 'beroert' : 'mangler',
  ]));

  // Empiri
  const empiri = { lab: 0, felt: 0, data: 0 };
  for (const u of liste) for (const [, type] of u.empiri) if (empiriTyper.includes(type)) empiri[type]++;
  const loesning = liste.filter((u) => u.loesning).map((u) => u.id);

  const temaer = new Set(raek.map((r) => r.tema));
  const moduler = liste.reduce((s, u) => s + u.mod, 0);
  const antalSider = sider(liste);

  // Advarsler: [type, tekst]. type er 'fejl' (læreplanens krav er ikke opfyldt)
  // eller 'obs' (bemærkning, fx om progressionen). Rækkefølgen er et ideal, ikke et krav.
  const adv = [];
  for (const u of liste) {
    for (const r of u.kraever) {
      if (pos[r] === undefined) adv.push(['obs', `«${u.titel}» bygger på «${UE[r].titel}», som ikke er med.`]);
      else if (pos[r] > pos[u.id]) adv.push(['obs', `«${u.titel}» bygger på «${UE[r].titel}», som først kommer senere.`]);
    }
  }
  const nyePr = {};
  for (const [f, id] of Object.entries(fysikInd)) (nyePr[id] ??= []).push(f);
  for (const [id, fs] of Object.entries(nyePr)) {
    if (fs.length >= 3 && UE[id].emne !== 'fys') {
      const navne = fs.map((f) => FYSIK.find((x) => x.id === f).navn.toLowerCase()).join(', ');
      adv.push(['obs', `«${UE[id].titel}» skal indføre ${fs.length} fysikklodser på én gang (${navne}). Overvej fysikmodulet eller et underemne, der indfører nogle af dem før.`]);
    }
  }
  for (const ks of KERNESTOF) {
    if (kStatus[ks.id] === 'mangler') adv.push(['fejl', `${ks.id} ${ks.kort} er ikke med.`]);
    else if (kStatus[ks.id] === 'beroert') adv.push(['fejl', `${ks.id} ${ks.kort} er kun berørt. Vælg et underemne med det som hovedfokus.`]);
  }
  if (liste.length) {
    if (temaer.size < RAMMER.temaerMin || temaer.size > RAMMER.temaerMax)
      adv.push(['obs', `${temaer.size} temaer. Vejledningen anbefaler ${RAMMER.temaerMin}–${RAMMER.temaerMax} på C.`]);
    if (!empiri.felt) adv.push(['fejl', 'Intet feltarbejde. Feltarbejde og ekskursioner skal indgå (lp. 3.1).']);
    if (!loesning.length) adv.push(['fejl', 'Intet løsningsorienteret forløb (lp. 3.2).']);
    if (moduler > RAMMER.moduler)
      adv.push(['obs', `${fmt(moduler)} moduler er mere end de ca. ${RAMMER.moduler}, 75 timer giver, og der skal også være plads til prøver og repetition.`]);
    if (antalSider > RAMMER.siderMax)
      adv.push(['obs', `${antalSider} sider i grundbogen alene; omfanget er normalt ${RAMMER.siderMin}–${RAMMER.siderMax} sider i alt.`]);
  }

  return { raek, pos, liste, fysikInd, k, kStatus, empiri, loesning, temaer, moduler, antalSider, adv };
}

export const fmt = (x) => String(Math.round(x * 10) / 10).replace('.', ',');

// Alle hårde forudsætninger, rekursivt, i progressionens rækkefølge.
export function medForudsaetninger(id, ud = new Set()) {
  for (const r of UE[id].kraever) if (!ud.has(r)) { medForudsaetninger(r, ud); ud.add(r); }
  return ud;
}

// Et lille forløb, der dækker alt kernestof som hovedfokus, har feltarbejde og et
// løsningsorienteret forløb. Grådig: tag hele tiden det underemne, der giver mest
// ny dækning pr. modul (inklusive de forudsætninger, det trækker med sig).
export function minimum() {
  const valgt = new Set();
  const krav = new Set([...KERNESTOF.map((k) => k.id), 'felt', 'loesning']);
  const giver = (u) => {
    const g = new Set(u.k.filter((x) => krav.has(x)));
    if (krav.has('felt') && u.empiri.some(([, t]) => t === 'felt')) g.add('felt');
    if (krav.has('loesning') && u.loesning) g.add('loesning');
    return g;
  };
  while (krav.size) {
    let bedst = null;
    for (const u of UNDEREMNER) {
      if (valgt.has(u.id)) continue;
      const pakke = [...medForudsaetninger(u.id), u.id].filter((x) => !valgt.has(x));
      const g = new Set(pakke.flatMap((x) => [...giver(UE[x])]));
      if (!g.size) continue;
      const pris = pakke.reduce((s, x) => s + UE[x].mod, 0);
      const vaerdi = g.size / pris;
      if (!bedst || vaerdi > bedst.vaerdi) bedst = { pakke, g, vaerdi };
    }
    if (!bedst) break;
    for (const x of bedst.pakke) valgt.add(x);
    for (const x of bedst.g) krav.delete(x);
  }
  const tema = { 0: 1, A: 1, B: 2, C: 3 };
  return Object.fromEntries([...valgt].map((id) => [id, tema[omraadeFor(id)]]));
}

export { FYSIK };
