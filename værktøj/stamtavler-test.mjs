// Kontrol af stamtavlerne i biologi/arvelighed (fanen «Stamtavler»).
//
//   node værktøj/stamtavler-test.mjs
//
// Tjekker for hver familie, at
//   - kun den ene af de tre arvegange (dominant, recessiv, X-bunden recessiv)
//     passer til stamtavlen, når indgiftede ikke regnes for bærere,
//   - hver af de to forkerte arvegange har en forklaring, og at de fremhævede
//     personer findes,
//   - hver person, eleven skal sætte genotype på, kun har én mulig genotype
//     (med og uden antagelsen om de indgiftede), og at forklaringen nævner
//     personen,
//   - tegningen er ordnet: ingen personer oven på hinanden, børn under deres
//     forældre, og nummereringen følger rækkefølgen fra venstre.
import { TAVLER } from '../biologi/arvelighed/stamtavle-data.js';
import {
  ARVEGANGE, ARV_NAVN, lavTavle, muligeGenotyper, arvegangeDerPasser, erBaerer
} from '../biologi/arvelighed/stamtavle-model.js';

let fejl = 0;
const tjek = (ok, tekst) => { if (!ok){ fejl++; console.log('  ✗ ' + tekst); } };

/* modellen selv: en lille stamtavle, vi kender svaret på */
{
  const t = lavTavle({
    personer: [
      { id: 'I-1', k: 'm', syg: false, x: 0 }, { id: 'I-2', k: 'k', syg: false, x: 1 },
      { id: 'II-1', k: 'k', syg: true, x: 0.5 }
    ],
    par: [{ far: 'I-1', mor: 'I-2', boern: ['II-1'] }]
  });
  const r = muligeGenotyper(t, 'recessiv');
  tjek(r && [...r['I-1']].join() === 'Aa' && [...r['II-1']].join() === 'aa', 'raske forældre og sygt barn: begge Aa, barnet aa');
  tjek(muligeGenotyper(t, 'dominant') === null, 'raske forældre kan ikke få et sygt barn ved dominant arv');
  tjek(muligeGenotyper(t, 'xrec') === null, 'en syg pige med rask far passer ikke til X-bunden arv');
}

for (const def of TAVLER){
  console.log(def.id);
  const t = lavTavle(def);
  const ids = def.personer.map(p => p.id);

  // 1. kun én arvegang passer
  const passer = arvegangeDerPasser(t);
  tjek(passer.length === 1 && passer[0] === def.arv, `kun ${def.arv} skal passe, men det gør: ${passer.join(', ') || 'ingen'}`);
  const uden = arvegangeDerPasser(t, false);
  console.log(`  uden antagelsen om de indgiftede passer: ${uden.map(a => ARV_NAVN[a]).join(', ')}`);

  // 2. forklaringerne
  const forkerte = ARVEGANGE.filter(a => a !== def.arv);
  tjek(Object.keys(def.forkert).sort().join() === forkerte.slice().sort().join(), 'forkert skal have de to andre arvegange');
  const fremhaevet = [def.ja, ...Object.values(def.forkert)];
  for (const f of fremhaevet){
    tjek(f.tekst.length > 40 && f.vis.length > 0, 'en forklaring mangler tekst eller personer');
    for (const id of f.vis) tjek(ids.includes(id), `${id} i en forklaring findes ikke`);
  }
  for (const a of forkerte){
    tjek(def.forkert[a].tekst.includes(ARV_NAVN[a]), `forklaringen til ${a} skal nævne ${ARV_NAVN[a]}`);
  }

  // 3. genotyperne, eleven skal sætte
  const med = muligeGenotyper(t, def.arv), uden2 = muligeGenotyper(t, def.arv, false);
  const spoerg = Object.keys(def.spoerg);
  tjek(spoerg.length >= 3, 'mindst tre personer skal have en genotype');
  for (const id of spoerg){
    tjek(ids.includes(id), `${id} findes ikke`);
    if (!med[id]) continue;
    tjek(med[id].size === 1, `${id} har flere mulige genotyper: ${[...med[id]].join(', ')}`);
    tjek(uden2[id].size === 1, `${id} har uden antagelsen om de indgiftede flere genotyper: ${[...uden2[id]].join(', ')}`);
    tjek(def.spoerg[id].startsWith(id), `forklaringen til ${id} skal begynde med personens navn`);
  }
  const svar = Object.fromEntries(spoerg.map(id => [id, [...med[id]][0]]));
  const baerere = spoerg.filter(id => erBaerer(def.arv, t.person.get(id), svar[id]));
  console.log(`  genotyper: ${spoerg.map(id => `${id}=${svar[id]}`).join('  ')}  (bærere: ${baerere.join(', ') || 'ingen'})`);
  tjek(def.arv === 'dominant' ? baerere.length === 0 : true, 'ved dominant arv findes ingen bærere');

  // 4. tegningen
  tjek(new Set(ids).size === ids.length, 'to personer har samme id');
  const gen = id => ['I', 'II', 'III'].indexOf(id.split('-')[0]);
  for (let g = 0; g < t.generationer; g++){
    const række = def.personer.filter(p => gen(p.id) === g).sort((a, b) => a.x - b.x);
    række.forEach((p, i) => {
      tjek(p.id === `${['I', 'II', 'III'][g]}-${i + 1}`, `${p.id} står som nr. ${i + 1} fra venstre i generation ${g + 1}`);
      if (i) tjek(p.x - række[i - 1].x >= 1 - 1e-9, `${p.id} står for tæt på ${række[i - 1].id}`);
    });
  }
  for (const par of def.par){
    const mor = t.person.get(par.mor), far = t.person.get(par.far);
    const boern = par.boern.map(b => t.person.get(b));
    tjek(mor.gen === far.gen && boern.every(b => b.gen === mor.gen + 1), `forældre og børn skal stå i hver sin generation (${par.mor})`);
    tjek(Math.abs(mor.x - far.x) <= 1.0001, `${par.mor} og ${par.far} skal stå ved siden af hinanden`);
    const midt = (mor.x + far.x) / 2, bm = (Math.min(...boern.map(b => b.x)) + Math.max(...boern.map(b => b.x))) / 2;
    tjek(Math.abs(midt - bm) < 1e-9, `børnene til ${par.mor} står ikke midt under forældrene`);
  }
  // en indgiftet person har ingen forældre i stamtavlen, men et barn
  for (const p of t.person.values()){
    if (p.ude) tjek(p.boern.length > 0, `${p.id} er indgiftet, men har ingen børn: den burde ikke være med`);
  }
}

console.log(fejl ? `\n${fejl} fejl` : '\nAlt i orden');
process.exit(fejl ? 1 : 0);
