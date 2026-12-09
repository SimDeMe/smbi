// Stamtavler: hvilke genotyper kan personerne have, hvis arvegangen er dominant,
// recessiv eller X-bunden recessiv? Modellen bruger de samme genotyper som
// model.js: 'AA', 'Aa', 'aa' og for mænd på X 'AY' og 'aY'. A er den dominante
// allel. Ved dominant arv giver A egenskaben; ved de to recessive giver aa (eller
// aY) den.
//
// Forudsætning (står også i simuleringen): en person, der gifter sig ind udefra,
// har ingen forældre i stamtavlen og regnes ikke for bærer af den sjældne allel.
// Uden den kan X-bunden recessiv ikke skilles fra autosomal recessiv: hver
// stamtavle, der passer til X-bunden recessiv, passer også til autosomal
// recessiv, hvis de indgiftede må være bærere.
import { koensceller, samlet } from './model.js';

export const ARVEGANGE = ['dominant', 'recessiv', 'xrec'];
export const ARV_NAVN = { dominant: 'Dominant', recessiv: 'Recessiv', xrec: 'X-bunden recessiv' };
const ROMER = { I: 0, II: 1, III: 2, IV: 3 };

/* Gør en beskrivelse (se stamtavle-data.js) til noget, man kan regne på.
   Børn kender deres forældre, og en person i anden generation eller senere uden
   forældre i stamtavlen er indgiftet. */
export function lavTavle(def){
  const person = new Map();
  for (const p of def.personer){
    person.set(p.id, { ...p, gen: ROMER[p.id.split('-')[0]], mand: p.k === 'm', mor: null, far: null, boern: [] });
  }
  for (const par of def.par){
    for (const b of par.boern){
      Object.assign(person.get(b), { mor: par.mor, far: par.far });
    }
    for (const id of [par.mor, par.far]) person.get(id).boern.push(...par.boern);
  }
  for (const p of person.values()) p.ude = p.gen > 0 && !p.mor;
  const raekkefoelge = [...person.values()].sort((a, b) => a.gen - b.gen);
  return { ...def, person, raekkefoelge, generationer: Math.max(...raekkefoelge.map(p => p.gen)) + 1 };
}

/* de genotyper, personens egenskab (og køn) tillader */
export function tilladt(arv, p, medIndgiftede = true){
  const ude = medIndgiftede && p.ude;
  if (arv === 'dominant') return p.syg ? (ude ? ['Aa'] : ['AA', 'Aa']) : ['aa'];
  if (arv === 'xrec' && p.mand) return [p.syg ? 'aY' : 'AY'];
  return p.syg ? ['aa'] : (ude ? ['AA'] : ['AA', 'Aa']);
}

/* kan et barn med genotypen barn komme af de to forældre? */
const kanFaa = (mor, far, barn) =>
  koensceller(mor).some(a => koensceller(far).some(s => samlet(a, s) === barn));

/* Hver persons mulige genotyper, når stamtavlen følger arvegangen arv, eller
   null, hvis stamtavlen ikke kan følge den. Forældre kommer før børn. */
export function muligeGenotyper(tavle, arv, medIndgiftede = true){
  const rk = tavle.raekkefoelge, valgt = {}, mulige = {};
  rk.forEach(p => { mulige[p.id] = new Set(); });
  let loesninger = 0;
  (function ind(i){
    if (i === rk.length){
      loesninger++;
      rk.forEach(p => mulige[p.id].add(valgt[p.id]));
      return;
    }
    const p = rk[i];
    for (const g of tilladt(arv, p, medIndgiftede)){
      if (p.mor && !kanFaa(valgt[p.mor], valgt[p.far], g)) continue;
      valgt[p.id] = g;
      ind(i + 1);
    }
  })(0);
  return loesninger ? mulige : null;
}

/* de arvegange, stamtavlen kan følge */
export const arvegangeDerPasser = (tavle, medIndgiftede = true) =>
  ARVEGANGE.filter(a => muligeGenotyper(tavle, a, medIndgiftede));

/* de genotyper, eleven kan vælge mellem for en person */
export const genotypeValg = (arv, p) => arv === 'xrec' && p.mand ? ['AY', 'aY'] : ['AA', 'Aa', 'aa'];

/* en bærer er rask, men har allelen a (ved dominant arv findes ingen) */
export const erBaerer = (arv, p, g) => arv !== 'dominant' && !p.syg && g.includes('a');
