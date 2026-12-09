// B-niveau: hastigheden delt op i to årsager,
//
//   hastighed = uden skade · andel med formen
//
// Temperatur: «uden skade» stiger jævnt med temperaturen. Andelen med formen
// er den del, der er foldet lige nu (ligevægt), gange den del, der i
// gennemsnit ikke er blevet varigt ødelagt i løbet af forsøget (første ordens
// henfald). Derfor ligger optimum lavere, jo længere forsøget varer. Et forsøg
// på 10 minutter giver omtrent samme optimum som kurven på C-niveau.
//
// pH: «uden skade» er andelen af aktive steder, hvor begge sidegrupper har den
// rette ladning (to pKa-værdier, én på hver side af optimum). Formen går tabt
// ved de samme grænser som på C-niveau.
//
// Idealiseret model med rigeligt substrat og friske enzymer til hver måling.
// Tallene er valgt for at vise princippet og er ikke målinger.
import { KURVER } from './model.js';

const R_GAS = 8.314e-3;   // kJ/(mol·K)
const Q10   = 2;          // uden skade fordobles farten pr. 10 °C
const TM_K  = 323;        // K, halvdelen er foldet ud lige nu (ca. 50 °C)
const DH    = 300;        // kJ/mol, udfoldningens entalpi
const K37   = 0.01;       // varig skade pr. minut ved 37 °C
const EA    = 300;        // kJ/mol, den varige skades aktiveringsenergi

export const VARIGHEDER = [1, 10, 60];   // minutter

function foldet(temp){
  const K = Math.exp(-(DH / R_GAS) * (1 / (temp + 273.15) - 1 / TM_K));
  return 1 / (1 + K);
}

/* Gennemsnitlig andel, der ikke er varigt ødelagt i løbet af minutter */
function bevaret(temp, minutter){
  const x = minutter * K37 * Math.exp((EA / R_GAS) * (1 / 310.15 - 1 / (temp + 273.15)));
  return x < 1e-9 ? 1 : -Math.expm1(-x) / x;
}

const formen = (temp, minutter) => foldet(temp) * bevaret(temp, minutter);
const raa = temp => Math.pow(Q10, (temp - 37) / 10);

// 100 % er den højeste hastighed i det korteste forsøg
let TOP = 0;
for (let t = 0; t <= 80; t += 0.5) TOP = Math.max(TOP, raa(t) * formen(t, VARIGHEDER[0]));

export const TEMP = {
  id: 'temp', navn: 'Temperatur', akse: 'Temperatur (°C)',
  min: 0, max: 80, trin: 1, tik: 10, start: 20, loft: 150,
  uden: t => 100 * raa(t) / TOP,
  form: formen,
  optimum: {}
};
export const hastighed = (k, x, minutter) => k.uden(x) * k.form(x, minutter);

for (const m of VARIGHEDER){
  let bedst = 0;
  for (let t = 0; t <= 80; t++){
    const v = hastighed(TEMP, t, m);
    if (v > bedst){ bedst = v; TEMP.optimum[m] = t; }
  }
}

// afstanden fra optimum til hver af de to pKa-værdier
const SPREDNING = 1.45;
const andelUdenH = (ph, pKa) => 1 / (1 + Math.pow(10, pKa - ph));

function phKurve(id){
  const c = KURVER[id];
  const opt = c.optimum, pKa1 = opt - SPREDNING, pKa2 = opt + SPREDNING;
  // gruppe 1 skal have afgivet sin H⁺, gruppe 2 skal stadig have sin
  const gruppe1 = ph => andelUdenH(ph, pKa1);
  const gruppe2 = ph => 1 - andelUdenH(ph, pKa2);
  const top = gruppe1(opt) * gruppe2(opt);
  return {
    id, navn: c.navn, sted: c.sted, substrat: c.substrat, akse: 'pH',
    min: c.min, max: c.max, trin: c.trin, tik: c.tik, start: c.start, loft: 110,
    gruppe1, gruppe2,
    uden: ph => 100 * gruppe1(ph) * gruppe2(ph) / top,
    form: ph => 1 - c.nu(ph),
    optimum: { 1: opt, 10: opt, 60: opt }
  };
}

export const PH = {
  pepsin:  phKurve('pepsin'),
  amylase: phKurve('amylase'),
  trypsin: phKurve('trypsin')
};
