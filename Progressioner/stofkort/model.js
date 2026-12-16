// Stofkort: beregninger uden DOM, så de kan testes med node.
import { BEGREBER, KATEGORIER, KLYNGER, EMNER } from './begreber.js';
import { BOEGER } from './boeger.js';
import { KERNESTOF, OMRAADER, KERNE_KLYNGE, KERNE_BEGREB } from './kernestof.js';

// Afsnit uden emne hører til klimatologien (det første emne, der blev kodet).
for (const bog of BOEGER) for (const a of bog.afsnit) a.emne ??= 'klima';

export { BEGREBER, KATEGORIER, KLYNGER, EMNER, BOEGER, KERNESTOF, OMRAADER, KERNE_KLYNGE, KERNE_BEGREB };

// Kernestofpunkterne for hvert begreb (b.k): enkeltvis rettet, ellers delemnets.
for (const b of BEGREBER) b.k = KERNE_BEGREB[b.id] ?? KERNE_KLYNGE[b.klynge] ?? [];

export const B = Object.fromEntries(BEGREBER.map((b) => [b.id, b]));

// Direkte efterfølgere: hvilke begreber kræver (eller har gavn af) dette?
const efter = {};
for (const b of BEGREBER) {
  for (const r of b.kraever) (efter[r] ??= { kraever: [], godt: [] }).kraever.push(b.id);
  for (const r of b.godt) (efter[r] ??= { kraever: [], godt: [] }).godt.push(b.id);
}
export const bygger = (id) => efter[id] ?? { kraever: [], godt: [] };

// Hele forudsætningskæden (kun «kræver»), uden begrebet selv.
export function forfaedre(id) {
  const set = new Set();
  const gaa = (x) => { for (const r of B[x].kraever) if (!set.has(r)) { set.add(r); gaa(r); } };
  gaa(id);
  return set;
}

// Alt, der direkte eller indirekte kræver begrebet.
export function efterkommere(id) {
  const set = new Set();
  const gaa = (x) => { for (const r of bygger(x).kraever) if (!set.has(r)) { set.add(r); gaa(r); } };
  gaa(id);
  return set;
}

// Dybde i forudsætningsgrafen: 0 for begreber uden forudsætninger.
const dybdeMemo = {};
export function dybde(id) {
  if (dybdeMemo[id] !== undefined) return dybdeMemo[id];
  dybdeMemo[id] = 0;
  const d = B[id].kraever.length ? 1 + Math.max(...B[id].kraever.map(dybde)) : 0;
  return (dybdeMemo[id] = d);
}

export const sider = (s) => (!s ? '' : s[0] === s[1] ? `s. ${s[0]}` : `s. ${s[0]}–${s[1]}`);
// Sidetal, eller afsnitsnummer for bøger uden sider (iBogen).
export const sted = (a) => (!a ? '' : a.s ? sider(a.s) : a.nr ? `afsn. ${a.nr}` : '');

// Gennemgå en bog i rækkefølge og find forudsætninger, der mangler, når
// et begreb indføres eller bruges.
//   'senere'  forklares længere fremme i bogen
//   'opslag'  et emneafsnit bruger noget, fagdisciplinen forklarer (sådan
//             er Vores verden tænkt)
//   'aldrig'  forklares ikke i de læste sider
export function analyserBog(bog) {
  const foerst = {}; // begreb → første afsnit, der indfører det
  bog.afsnit.forEach((a, i) => {
    for (const id of a.indf ?? []) if (!(id in foerst)) foerst[id] = { i, afsnit: a };
  });

  const huller = []; // { afsnit, begreb (det der indføres/bruges), mangler, type, hvor }
  const set = new Set();
  bog.afsnit.forEach((a, i) => {
    const her = new Set(a.indf ?? []);
    const tjek = (begreb, mangler) => {
      if (her.has(mangler)) return;
      const f = foerst[mangler];
      if (f && f.i < i) return;
      const noegle = `${a.id}|${mangler}`;
      if (set.has(noegle)) {
        const h = huller.find((x) => x.noegle === noegle);
        if (begreb && !h.begreber.includes(begreb)) h.begreber.push(begreb);
        return;
      }
      set.add(noegle);
      const type = !f ? 'aldrig' : a.del === 'emne' && f.afsnit.del === 'disciplin' ? 'opslag' : 'senere';
      huller.push({ noegle, afsnit: a, begreber: begreb ? [begreb] : [], mangler, type, hvor: f?.afsnit });
    };
    for (const id of a.indf ?? []) for (const r of B[id].kraever) tjek(id, r);
    for (const id of a.bruger ?? []) tjek(null, id);
  });

  const aldrig = [...new Set(huller.filter((h) => h.type === 'aldrig').map((h) => h.mangler))];
  const daekket = Object.keys(foerst);
  return { foerst, huller, aldrig, daekket };
}

export const ANALYSER = Object.fromEntries(BOEGER.filter((b) => !b.ulaest).map((b) => [b.id, analyserBog(b)]));

// Hvor i bøgerne et begreb indføres, og hvilke huller der rører det.
export function iBoegerne(id) {
  return BOEGER.filter((b) => !b.ulaest).map((bog) => {
    const a = ANALYSER[bog.id];
    const f = a.foerst[id];
    const brugt = bog.afsnit.filter((x) => (x.bruger ?? []).includes(id));
    const huller = a.huller.filter((h) => h.mangler === id || h.begreber.includes(id));
    return { bog, afsnit: f?.afsnit, brugt, huller };
  });
}

export function alleFejl() {
  const ud = [];
  for (const bog of BOEGER) for (const a of bog.afsnit) for (const f of a.fejl ?? []) ud.push({ bog, afsnit: a, ...f });
  return ud;
}

// ---------- kernestoffet ----------
export const K = Object.fromEntries(KERNESTOF.map((k) => [k.id, k]));
export const iKernestof = (kid) => BEGREBER.filter((b) => b.k.includes(kid)).map((b) => b.id);

// Det, et kernestofpunkt bygger på: begreberne i punktet, de forudsætninger
// uden for punktet, der skal på plads først, og hvilke andre punkter de
// forudsætninger hører til.
export function kernestofKaede(kid) {
  const egne = new Set(iKernestof(kid));
  const udenfor = new Set();
  for (const id of egne) for (const f of forfaedre(id)) if (!egne.has(f)) udenfor.add(f);
  const andre = {};
  let ikkeKerne = 0;
  for (const f of udenfor) {
    if (!B[f].k.length) ikkeKerne++;
    for (const k2 of B[f].k) (andre[k2] ??= []).push(f);
  }
  return { egne, udenfor, andre, ikkeKerne };
}

// Begreber, der ikke hører til noget kernestofpunkt.
export const udenForKernestof = () => BEGREBER.filter((b) => !b.k.length).map((b) => b.id);
