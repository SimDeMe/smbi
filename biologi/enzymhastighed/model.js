// Den fælles model bag figur, tal og grafer.
//
//   hastighed = fart(temp) · antal enzymer, der virker · andel af dem, der er i gang
//
// Temperaturdelen hentes fra søstersiden «Enzymer» (../enzymer/model.js), så de
// to sider altid har samme optimum og samme regel for varig denaturering:
//   fart(temp)     fordobles pr. 10 °C (Q10 = 2) og er 1 ved 37 °C
//   nu(temp)       andelen af friske enzymer, der har mistet formen
//   varig(…,temp)  andelen, der ikke får den tilbage ved afkøling
//
// Mængdedelen er samme princip som ../enzymer/model-konc.js: brugt substrat
// erstattes, så det samlede antal (frie + bundne) er fast. K er det antal frie
// substrater, der får en plads fyldt lige så hurtigt, som en omdannelse varer.
// K er målt i figuren (beholder.js), hvor molekylerne støder tilfældigt
// sammen; model.test.mjs kontrollerer, at figur og model giver samme hastighed.
//
// Forenklinger: fart(temp) skalerer både sammenstød og omdannelse, så K ikke
// afhænger af temperaturen. Tallene viser princippet og er ikke målinger.
import { KURVER } from '../enzymer/model.js';

const TEMP = KURVER.temp;
export const OPTIMUM = TEMP.optimum;               // °C
export const OMDANNELSE = 2;                       // s pr. reaktion ved 37 °C
export const GRAENSER = { t: [0, 70], e: [1, 15], s: [5, 100] };

// pladser: hvor mange substrater enzymet skal bruge til én reaktion. Ved
// opbygning kan det første substrat slippe igen, før det andet kommer; ellers
// ville mange enzymer med ét substrat hver gå i stå, når der er lidt substrat.
export const SLIP = 0.5;                           // slip pr. OMDANNELSE
export const REAKTIONER = {
  breakdown: { navn: 'Nedbrydning', pladser: 1, K: 29 },
  synthesis: { navn: 'Opbygning',   pladser: 2, K: 29 }
};

export const fart = t => TEMP.grund(t);
export const andelUdfoldet = t => TEMP.nu(t);
export const andelVarig = hoejeste => TEMP.varig(hoejeste, hoejeste);
/* Friske enzymers hastighed i % af den højeste */
export const procentAfHoejeste = t => 100 * fart(t) * (1 - andelUdfoldet(t)) / TEMP.top;

/* Andelen af de virkende enzymer, der er ved at omdanne substrat.
   Den findes, hvor frie + bundne substrater tilsammen giver S. */
export function andelIGang(virker, S, reaktion){
  const { pladser: n, K } = REAKTIONER[reaktion];
  if (!(S > 0)) return 0;
  const fordeling = frit => {
    const x = K / frit;             // ventetid på ét substrat, målt i omdannelser
    if (n === 1){ const igang = 1 / (1 + x); return { igang, bundet: igang }; }
    const igang = 1 / (1 + 2 * x + SLIP * x * x);
    return { igang, bundet: 2 * igang + x * igang };
  };
  let lav = 0, hoej = S;
  for (let i = 0; i < 50; i++){
    const frit = (lav + hoej) / 2;
    if (frit + virker * fordeling(frit).bundet > S) hoej = frit; else lav = frit;
  }
  return fordeling((lav + hoej) / 2).igang;
}

/* Reaktioner pr. minut, når netop så mange enzymer virker */
export const hastighed = (t, virker, S, reaktion) =>
  60 / OMDANNELSE * fart(t) * virker * andelIGang(virker, S, reaktion);

/* Kurven: friske enzymer, i gennemsnit over mange forsøg */
export const friskHastighed = (t, E, S, reaktion) =>
  hastighed(t, E * (1 - andelUdfoldet(t)), S, reaktion);

/* ── Det enkelte enzym ───────────────────────────────────
   Hvert enzym er enten foldet eller ej. «styrke» (0-1) siger, hvor meget
   varme det tåler. Styrkerne er jævnt fordelt, så andelen, der har mistet
   formen, følger kurven så tæt, som et helt antal enzymer kan. */
export const udfoldes = (styrke, t) => andelUdfoldet(t) > styrke;
export const oedelaegges = (styrke, t) => andelVarig(t) > styrke;

export const friskeStyrker = antal =>
  Array.from({ length: antal }, (_, i) => (i + 0.5) / antal);

/* Et ekstra enzym får en styrke midt i det største hul mellem de andre */
export function ekstraStyrke(styrker){
  const s = [0, ...[...styrker].sort((a, b) => a - b), 1];
  let bedst = 0.5, hul = 0;
  for (let i = 1; i < s.length; i++)
    if (s[i] - s[i - 1] > hul){ hul = s[i] - s[i - 1]; bedst = (s[i] + s[i - 1]) / 2; }
  return bedst;
}

/* Hvor mange enzymer er gået tabt for altid — ud over dem, der alligevel
   ville have mistet formen ved den temperatur, det er nu? */
export const tabtForAltid = (denaturerede, antal, t) =>
  Math.max(0, denaturerede - Math.round(antal * andelUdfoldet(t)));
