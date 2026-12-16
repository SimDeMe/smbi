// Kontrol af Geografi C-byggeren (Progressioner/geografi-c-bygger).
//
//   node værktøj/geografi-c-bygger-test.mjs
//
// Tjekker, at
//   - alle id'er er entydige, og alle henvisninger (kræver, godt, fysik,
//     kernestof, skabeloner) peger på noget, der findes,
//   - en forudsætning altid står før det, der bygger på den, i progressionen,
//   - hvert kernestofpunkt har mindst ét underemne med det som hovedfokus,
//   - underemnerne og fysikklodserne peger på begreber og afsnit i stofkortet,
//     og hvert begreb hører hjemme ét sted,
//   - forudsætningerne stemmer med stofkortets: kræver et begreb et begreb
//     fra et andet underemne, står det underemne i «kræver» (direkte eller
//     gennem et andet), og hvert «kræver» har en begrundelse i stofkortet,
//   - fysikklodserne dækker de fysikbegreber, underemnets begreber kræver,
//   - alle bøgernes afsnit og stofkortets begreber er brugt, bortset fra
//     dem, der står på listen over stof uden for byggeren,
//   - lokale links findes på disken,
//   - hele progressionen og det beregnede minimum opfylder kravene, og
//     minimum er klart mindre end de ca. 47 moduler.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { KERNESTOF, FYSIK, EMNER, UNDEREMNER, SKABELONER, RAMMER } from '../Progressioner/geografi-c-bygger/data.js';
import { beregn, minimum, raekkefoelge, sider, AFSNIT, BEGREB, BOEGER, HJEM, UE, stofkortForudsaetninger } from '../Progressioner/geografi-c-bygger/model.js';

const rod = fileURLToPath(new URL('..', import.meta.url));
let fejl = 0;
const tjek = (ok, tekst) => { if (!ok) { fejl++; console.log('  ✗ ' + tekst); } };

const ids = UNDEREMNER.map((u) => u.id);
tjek(new Set(ids).size === ids.length, 'underemnernes id\'er er entydige');
const nr = Object.fromEntries(ids.map((id, i) => [id, i]));
const kIds = new Set(KERNESTOF.map((k) => k.id));
const fIds = new Set(FYSIK.map((f) => f.id));
const eIds = new Set(EMNER.map((e) => e.id));

for (const u of UNDEREMNER) {
  tjek(eIds.has(u.emne), `${u.id}: emnet ${u.emne} findes`);
  for (const k of [...u.k, ...u.ks]) tjek(kIds.has(k), `${u.id}: kernestof ${k} findes`);
  tjek(!u.k.some((k) => u.ks.includes(k)), `${u.id}: samme kernestof både som hovedfokus og berørt`);
  // Hovedfokus skal kunne ses i stofkortet: mindst ét af underemnets begreber hører til punktet
  if (u.b.length) for (const k of u.k) tjek(u.b.some((id) => BEGREB[id]?.k?.includes(k)), `${u.id}: ${k} som hovedfokus, men intet af begreberne hører til ${k} i stofkortet`);
  for (const f of u.fysik) tjek(fIds.has(f), `${u.id}: fysikklods ${f} findes`);
  for (const r of [...u.kraever, ...u.godt]) {
    tjek(nr[r] !== undefined, `${u.id}: henvisningen ${r} findes`);
    tjek(nr[r] < nr[u.id], `${u.id}: ${r} står før i progressionen`);
  }
  for (const b of u.b) tjek(BEGREB[b], `${u.id}: begrebet ${b} findes i stofkortet`);
  for (const a of u.afsnit) tjek(AFSNIT[a], `${u.id}: afsnittet ${a} findes i stofkortet`);
  for (const [a, b] of u.sider?.ngc ?? []) tjek(a <= b && a >= 7 && b <= 190, `${u.id}: Naturgeografi C s. ${a}–${b}`);
  for (const [a, b] of u.sider?.vv ?? []) tjek(a <= b && a >= 3 && b <= 325, `${u.id}: Vores verden s. ${a}–${b}`);
  tjek(u.mod > 0 && u.mod <= 4, `${u.id}: skønnet ${u.mod} moduler`);
  for (const [, type] of u.empiri) tjek(['lab', 'felt', 'data', 'akt'].includes(type), `${u.id}: empiritypen ${type}`);
  const links = [...u.smbi.map(([, url]) => url), ...u.empiri.map(([, , url]) => url).filter(Boolean)];
  for (const url of links) {
    const sti = decodeURI(url.split(/[?#]/)[0]).replace(/^\//, '');
    tjek(existsSync(rod + sti) || existsSync(rod + sti + 'index.html'), `${u.id}: linket ${url} findes`);
  }
}

// ── Stofkortet ──────────────────────────────────────────────────
// Stof, stofkortet har, men byggeren ikke har et underemne til.
const UDENFOR_BEGREBER = ['r.urbanisering', 's.bysystem', 'fn.slum', 'm.byplan', 'fn.varmeoe', 'r.kolonitid', 's.udvteori'];
const UDENFOR_AFSNIT = ['vv.b2', 'vv.b3', 'vv.b4', 'vv.x1', 'vv.d8'];
{
  const set = {};
  for (const f of FYSIK) for (const b of f.b) {
    tjek(BEGREB[b], `fysikklodsen ${f.id}: begrebet ${b} findes i stofkortet`);
    (set[b] ??= []).push(f.id);
  }
  for (const u of UNDEREMNER) for (const b of u.b) (set[b] ??= []).push(u.id);
  for (const [b, hvor] of Object.entries(set)) tjek(hvor.length === 1, `begrebet ${b} hører kun hjemme ét sted (${hvor.join(', ')})`);
  for (const id of Object.keys(BEGREB)) {
    tjek(!!HJEM[id] !== UDENFOR_BEGREBER.includes(id),
      HJEM[id] ? `${id} står på listen over stof uden for byggeren, men har et hjem` : `begrebet ${id} har intet underemne eller fysikklods`);
  }
  const brugt = new Set(UNDEREMNER.flatMap((u) => u.afsnit));
  for (const bog of BOEGER) for (const a of bog.afsnit) {
    tjek(brugt.has(a.id) !== UDENFOR_AFSNIT.includes(a.id),
      brugt.has(a.id) ? `${a.id} står på listen over afsnit uden for byggeren, men er brugt` : `afsnittet ${a.id} (${a.titel}) er ikke knyttet til et underemne`);
  }
  // Et afsnit hører til underemnet, hvis det indfører noget af underemnets
  // stof eller af dets fysik (fx erosionsafsnittet), eller hvis det slet ikke
  // indfører noget, der har et hjem.
  for (const u of UNDEREMNER) {
    const mit = new Set([...u.b, ...u.fysik.flatMap((f) => FYSIK.find((x) => x.id === f).b)]);
    for (const id of u.afsnit) {
      const indf = (AFSNIT[id]?.indf ?? []).filter((b) => HJEM[b]);
      tjek(!indf.length || indf.some((b) => mit.has(b)), `${u.id}: afsnittet ${id} indfører intet af underemnets stof`);
    }
  }
  // Forudsætningerne
  const lukning = (id, s = new Set()) => { for (const r of UE[id].kraever) if (!s.has(r)) { s.add(r); lukning(r, s); } return s; };
  for (const u of UNDEREMNER) {
    const sk = stofkortForudsaetninger(u.id);
    const alle = lukning(u.id);
    for (const [r, hvorfor] of Object.entries(sk.kraever)) {
      tjek(alle.has(r), `${u.id} skal kræve ${r} (stofkortet: ${hvorfor.map(([a, b]) => `${a} kræver ${b}`).join(', ')})`);
    }
    const skAlle = new Set(Object.keys(sk.kraever).flatMap((r) => [r, ...lukning(r)]));
    for (const r of u.kraever) tjek(skAlle.has(r), `${u.id} kræver ${r}, men stofkortet giver ingen begrundelse`);
    for (const [f, hvorfor] of Object.entries(sk.fysik)) {
      tjek(u.fysik.includes(f), `${u.id} skal bruge fysikklodsen ${f} (stofkortet: ${hvorfor.map(([a, b]) => `${a} kræver ${b}`).join(', ')})`);
    }
  }
}

for (const k of KERNESTOF) {
  tjek(UNDEREMNER.some((u) => u.k.includes(k.id)), `${k.id} har mindst ét underemne med det som hovedfokus`);
}
for (const f of FYSIK) tjek(UNDEREMNER.some((u) => u.fysik.includes(f.id)), `fysikklodsen ${f.id} bruges`);

for (const s of SKABELONER) {
  for (const [id, t] of Object.entries(s.valg)) {
    tjek(nr[id] !== undefined, `skabelonen ${s.id}: ${id} findes`);
    tjek(t >= 1 && t <= 5, `skabelonen ${s.id}: tema ${t} for ${id}`);
  }
}

// Hele progressionen: alle krav opfyldt; kun bemærkninger (fx for mange moduler).
{
  const b = beregn(SKABELONER.find((s) => s.id === 'just-in-time').valg);
  const krav = b.adv.filter(([t]) => t === 'fejl');
  tjek(!krav.length, `hele progressionen opfylder kravene (${krav.map(([, a]) => a).join(' | ')})`);
  tjek(b.moduler > RAMMER.moduler, 'hele progressionen er mere, end der er tid til på C');
  tjek(b.fysikInd.partikel === 'fys.partikler', 'partikelmodellen indføres i fysikmodulet i den fulde progression');
}

// Minimum
{
  const m = minimum();
  const b = beregn(m);
  const krav = b.adv.filter(([t]) => t === 'fejl');
  tjek(!krav.length, `minimum opfylder kravene (${krav.map(([, a]) => a).join(' | ')})`);
  tjek(b.moduler <= RAMMER.moduler * 0.6, `minimum bruger højst 60 % af modulerne (${b.moduler})`);
}

// Modellen selv: just in time og rækkefølge
{
  const b = beregn({ 'kl.nedboer': 1, 'kl.tryk': 2 });
  tjek(b.fysikInd.udvidelse === 'kl.nedboer', 'udvidelse indføres i første valgte underemne, der bruger den');
  tjek(b.fysikInd.tryk === 'kl.tryk', 'tryk indføres i termiske tryk, når nedbør ikke bruger det');
  const r = raekkefoelge({ 'kl.brise': 1, 'kl.tryk': 1 });
  tjek(r[0].u.id === 'kl.tryk', 'inden for et tema sorteres efter progressionen');
  const c = beregn({ 'kl.brise': 1, 'kl.tryk': 2 });
  tjek(c.adv.some(([, a]) => a.includes('først kommer senere')), 'en forudsætning i et senere tema giver en bemærkning');
  const d = beregn({ 'kl.brise': 1 });
  tjek(d.adv.some(([, a]) => a.includes('som ikke er med')), 'en manglende forudsætning giver en bemærkning');
  tjek(sider([{ afsnit: [], sider: { ngc: [[10, 12]] } }, { afsnit: [], sider: { ngc: [[12, 13]] } }]) === 4, 'overlappende sider tælles én gang');
}

console.log(fejl ? `\n${fejl} fejl` : 'Alt i orden');
process.exit(fejl ? 1 : 0);
