// B-niveau, fanen Koncentration:
//
//   hastighed = antal aktive steder · andel optaget
//
// Bindingen E + S ⇌ ES er i ligevægt, og hvert optaget aktivt sted omdanner ét
// substratmolekyle pr. sekund. Antallet af optagne steder er
//
//   ES = ½ · ((E + S + K) − √((E + S + K)² − 4·E·S))
//
// Udtrykket holder både, når der er rigeligt substrat, og når substratet skal
// deles mellem mange enzymer, fordi de bundne molekyler ikke længere er frie.
// K er det antal frie substratmolekyler, der holder halvdelen af stederne
// optaget. Brugt substrat erstattes, så S er fast (hastigheden i begyndelsen af
// et forsøg). Idealiseret model; tallene viser princippet og er ikke målinger.
export const K = 3;

export function optaget(E, S){
  const sum = E + S + K;
  return (sum - Math.sqrt(sum * sum - 4 * E * S)) / 2;
}
export const hastighed = optaget;   // ét molekyle pr. optaget sted pr. sekund

// en fordobling, der giver mindre end så meget mere, regnes ikke for at hjælpe
const GRAENSE = 0.3;

/* Hvad det hjælper at få mere af: hastighedens stigning ved en fordobling */
export function begraensning(E, S){
  const v = optaget(E, S);
  if (v === 0) return { mereS: null, mereE: null, faktor: E ? 'substrat' : 'enzym' };
  const mereS = optaget(E, 2 * S) / v - 1;
  const mereE = optaget(2 * E, S) / v - 1;
  // den, der alene hjælper at få mere af, er den begrænsende
  const s = mereS >= GRAENSE, e = mereE >= GRAENSE;
  return { mereS, mereE, faktor: e && !s ? 'enzym' : s && !e ? 'substrat' : 'begge' };
}

// De to undersøgelser. x er det, skyderen ændrer, valg det, der holdes fast.
export const MODI = {
  s: {
    akse: 'Substratkoncentration (molekyler i udsnittet)', navn: 'Substrat',
    max: 40, tik: 5, start: 2, loft: 18, ytik: 4,
    fast: 'Enzymer', valg: [4, 8, 16], standard: 8, enhed: 'enzymer',
    antal: (x, valg) => ({ E: valg, S: x })
  },
  e: {
    akse: 'Enzymkoncentration (enzymer i udsnittet)', navn: 'Enzym',
    max: 20, tik: 4, start: 4, loft: 20, ytik: 4,
    fast: 'Substrat', valg: [8, 20, 40], standard: 40, enhed: 'substrat',
    antal: (x, valg) => ({ E: x, S: valg })
  }
};
export const MAKS_ENZYMER = 20;
export const MAKS_SUBSTRAT = 40;
