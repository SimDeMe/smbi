// B-niveau, fanen Hæmning. Udsnittet har 8 enzymer, S substratmolekyler og I
// hæmmermolekyler. Som på koncentrationsfanen omdanner hvert optaget aktivt
// sted ét substratmolekyle pr. sekund, så hastigheden er antallet af aktive
// steder, der er optaget af substrat. Ingen Michaelis-Menten.
//
// To slags hæmmere:
//
// Konkurrerende: hæmmeren passer i det aktive sted og slipper igen. Substrat og
//   hæmmer kæmper om de samme steder, og hæmmeren binder lige så godt som
//   substratet (samme K). Med e ledige steder er
//
//     ES = e · S / (K + e)      EI = e · I / (K + e)      E = e + ES + EI
//
//   og det giver en andengradsligning i e (se konkurrerende()). De bundne
//   molekyler er ikke frie, så substratet kan godt løbe tør, når der er mange
//   enzymer. Hastigheden er ES. Med meget substrat vinder substratet næsten
//   alle steder, så loftet er det samme som uden hæmmer.
//
// Varig (irreversibel): hver hæmmer binder sig fast i ét aktivt sted og slipper
//   aldrig igen. Der er min(E, I) enzymer slukket for altid, og de E − min(E, I)
//   enzymer, der er tilbage, arbejder som uden hæmmer. Loftet falder altså.
//   Modellen forudsætter, at alle hæmmere har nået at binde sig.
//
// Idealiseret model; tallene viser princippet og er ikke målinger.
import { K } from './model-konc.js';

export const ENZYMER = 8;
export const MAKS_S = 40;
export const MAKS_I = 24;

/* Ledige aktive steder ved ligevægt, og hvordan de andre fordeler sig */
function konkurrerende(E, S, I){
  const b = K + S + I - E;
  const ledige = (-b + Math.sqrt(b * b + 4 * E * K)) / 2;
  return { substrat: ledige * S / (K + ledige), haemmer: ledige * I / (K + ledige) };
}

/* Aktive steder optaget af substrat og af hæmmer. type: 'k' konkurrerende, 'v' varig */
export function bundet(type, S, I){
  if (type === 'k') return konkurrerende(ENZYMER, S, I);
  const slukket = Math.min(ENZYMER, I);
  return { substrat: konkurrerende(ENZYMER - slukket, S, 0).substrat, haemmer: slukket };
}
export const hastighed = (type, S, I) => bundet(type, S, I).substrat;
export const uden = S => hastighed('k', S, 0);

/* Den højeste hastighed, man kan nå med uendeligt meget substrat */
export const loft = (type, I) => type === 'v' ? ENZYMER - Math.min(ENZYMER, I) : ENZYMER;

/* Hvor mange aktive steder tegnes med substrat og med hæmmer (hele tal). Den
   største rest afgør, hvem der får det sidste sted, så ingen af dem favoriseres. */
export function tegnet(type, S, I){
  const b = bundet(type, S, I);
  let s = Math.floor(b.substrat + 1e-9), h = Math.floor(b.haemmer + 1e-9);
  let rest = Math.round(b.substrat + b.haemmer) - s - h;
  const fs = b.substrat - s, fh = b.haemmer - h;
  if (rest > 0 && fs >= fh){ s++; rest--; }
  if (rest > 0) h++;
  if (rest > 1) s++;
  return { S: Math.min(s, S), I: Math.min(h, I) };
}

// De fire undersøgelser. x er det, skyderen ændrer, valg det, der holdes fast.
// Substratet løber til 40 og hæmmeren til 24 (varig: 12, for ved 8 er alle slukket).
export const MODI = {
  k: {
    s: {
      akse: 'Substrat (molekyler i udsnittet)', navn: 'Substrat', max: MAKS_S, tik: 5, start: 4,
      fast: 'Hæmmere', valg: [4, 8, 16], standard: 8, enhed: 'hæmmere',
      antal: (x, valg) => ({ S: x, I: valg })
    },
    h: {
      akse: 'Hæmmer (molekyler i udsnittet)', navn: 'Hæmmer', max: MAKS_I, tik: 4, start: 0,
      fast: 'Substrat', valg: [8, 16, 32], standard: 16, enhed: 'substrat',
      antal: (x, valg) => ({ S: valg, I: x })
    }
  },
  v: {
    s: {
      akse: 'Substrat (molekyler i udsnittet)', navn: 'Substrat', max: MAKS_S, tik: 5, start: 4,
      fast: 'Hæmmere', valg: [2, 4, 6], standard: 4, enhed: 'hæmmere',
      antal: (x, valg) => ({ S: x, I: valg })
    },
    h: {
      akse: 'Hæmmer (molekyler i udsnittet)', navn: 'Hæmmer', max: 12, tik: 2, start: 0,
      fast: 'Substrat', valg: [8, 16, 32], standard: 16, enhed: 'substrat',
      antal: (x, valg) => ({ S: valg, I: x })
    }
  }
};
