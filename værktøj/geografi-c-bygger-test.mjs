// Kontrol af Geografi C-byggeren (Progressioner/geografi-c-bygger).
//
//   node værktøj/geografi-c-bygger-test.mjs
//
// Tjekker, at
//   - alle id'er er entydige, og alle henvisninger (kræver, godt, fysik,
//     kernestof, skabeloner) peger på noget, der findes,
//   - en forudsætning altid står før det, der bygger på den, i progressionen,
//   - hvert kernestofpunkt har mindst ét underemne med det som hovedfokus,
//   - sidetallene ligger inden for bøgerne,
//   - lokale links findes på disken,
//   - hele progressionen og det beregnede minimum opfylder kravene, og
//     minimum er klart mindre end de ca. 47 moduler.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { KERNESTOF, FYSIK, EMNER, UNDEREMNER, SKABELONER, RAMMER } from '../Progressioner/geografi-c-bygger/data.js';
import { beregn, minimum, raekkefoelge, sider } from '../Progressioner/geografi-c-bygger/model.js';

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
  for (const f of u.fysik) tjek(fIds.has(f), `${u.id}: fysikklods ${f} findes`);
  for (const r of [...u.kraever, ...u.godt]) {
    tjek(nr[r] !== undefined, `${u.id}: henvisningen ${r} findes`);
    tjek(nr[r] < nr[u.id], `${u.id}: ${r} står før i progressionen`);
  }
  for (const [a, b] of u.ngc) tjek(a <= b && a >= 7 && b <= 190, `${u.id}: Naturgeografi C s. ${a}–${b}`);
  for (const [a, b] of u.vv) tjek(a <= b && a >= 3 && b <= 325, `${u.id}: Vores verden s. ${a}–${b}`);
  tjek(u.mod > 0 && u.mod <= 4, `${u.id}: skønnet ${u.mod} moduler`);
  for (const [, type] of u.empiri) tjek(['lab', 'felt', 'data', 'akt'].includes(type), `${u.id}: empiritypen ${type}`);
  const links = [...u.smbi.map(([, url]) => url), ...u.empiri.map(([, , url]) => url).filter(Boolean)];
  for (const url of links) {
    const sti = decodeURI(url.split(/[?#]/)[0]).replace(/^\//, '');
    tjek(existsSync(rod + sti) || existsSync(rod + sti + 'index.html'), `${u.id}: linket ${url} findes`);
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
  tjek(c.adv.some(([, a]) => a.includes('kommer efter')), 'en forudsætning i et senere tema giver en advarsel');
  const d = beregn({ 'kl.brise': 1 });
  tjek(d.adv.some(([, a]) => a.includes('ikke er valgt')), 'en manglende forudsætning giver en advarsel');
  tjek(sider([{ ngc: [[10, 12]] }, { ngc: [[12, 13]] }]) === 4, 'overlappende sider tælles én gang');
}

console.log(fejl ? `\n${fejl} fejl` : 'Alt i orden');
process.exit(fejl ? 1 : 0);
