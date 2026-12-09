// B-niveau, fanen Virkemåde. Energiprofilen for en reaktion S → P.
//
// x er reaktionens forløb (0 = substrat, 1 = produkter), og E(x) er energien
// i kJ/mol regnet fra substratet. Kurven er produkternes energiforskel
// (DG, glat fra 0 til DG) plus en pukkel, hvis top er overgangstilstanden:
//
//     E(x) = DG · glat(x) + A · exp(−((x − ½) / bredde)²)
//
// A vælges, så toppen ligger præcis Ea over substratet. Aktiveringsenergien
// er højden fra substratet til toppen.
//
// Uden enzym er Ea = 90 kJ/mol. Et enzym, hvis lomme tilpasser sig
// overgangstilstanden (formændring f fra 0 til 1), sænker toppen med op til
// 40 kJ/mol. En stiv lås, der kun passer til substratet (f = 0), binder
// substratet men gør det ikke lettere at nå toppen. Start og slut ligger det
// samme sted med og uden enzym: enzymet ændrer ikke, hvor meget energi
// reaktionen frigiver.
//
// Idealiseret profil; tallene viser princippet og er ikke målinger. Ingen
// Michaelis-Menten, Vmax eller KM.

export const EA_UDEN = 90;           // kJ/mol uden enzym
export const SAENKNING = 40;         // kJ/mol, når formændringen er fuld
export const EA_MED = EA_UDEN - SAENKNING;
export const DG = -20;               // kJ/mol: produkterne ligger lavere end substratet
export const YMIN = -30, YMAKS = 105;

const BREDDE = 0.17;
const glat = x => x * x * (3 - 2 * x);
const pukkel = x => Math.exp(-(((x - 0.5) / BREDDE) ** 2));

/* Aktiveringsenergien ved formændring f (0-1) */
export const ea = f => EA_UDEN - SAENKNING * Math.max(0, Math.min(1, f));

const cache = new Map();
/* Profilen med en given aktiveringsenergi: energi(x) og toppens plads og højde */
export function profil(aktiveringsenergi){
  const noegle = Math.round(aktiveringsenergi * 100);
  if (cache.has(noegle)) return cache.get(noegle);
  const E = (x, A) => DG * glat(x) + A * pukkel(x);
  const top = A => {
    let bedst = -Infinity, ved = 0.5;
    for (let i = 0; i <= 500; i++){
      const x = i / 500, e = E(x, A);
      if (e > bedst){ bedst = e; ved = x; }
    }
    return { e: bedst, x: ved };
  };
  // pukkelens højde justeres, til toppen ligger Ea over substratet
  let A = aktiveringsenergi - DG / 2;
  for (let i = 0; i < 4; i++) A += aktiveringsenergi - top(A).e;
  const t = top(A);
  const p = { energi: x => E(x, A), xTop: t.x, top: t.e };
  cache.set(noegle, p);
  return p;
}
