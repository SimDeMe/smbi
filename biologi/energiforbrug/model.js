/* ═══════════════════════════════════════════════════════════
   Energiforbrug i døgnet — beregningsmodellen (ren logik, ingen DOM).

   Energiforbrug = basalstofskifte + udgiften til aktiviteter udover
   basalstofskiftet (+ evt. kostens varmeudvikling).

   Alt regnes internt i kcal pr. døgn; visningen omregner til kJ
   (1 kcal = 4,184 kJ).

   Aktivitet: hver aktivitet har en MET-værdi, her brugt som et
   MULTIPLUM AF PERSONENS EGET BASALSTOFSKIFTE (som FAO's »physical
   activity ratio«). En time med MET m koster altså m · BMR/24.
   Døgnets 24 timer fordeles; det, eleven ikke har fordelt, regnes
   som stillesiddende (REST_MET).
   ═══════════════════════════════════════════════════════════ */

export const KCAL_TIL_KJ = 4.184;
export const REST_ID = 'rest';
export const REST_MET = 1.3;
export const DIT_ANDEL = 0.10;      // kostens varmeudvikling ≈ 10 % af (BMR + aktivitet)

/* ── Basalstofskifte (kcal/døgn) ─────────────────────────── */
export const FORMLER = {
  mifflin: {
    navn: 'Mifflin–St Jeor',
    kilde: 'Mifflin et al. 1990',
    beregn: ({ koen, alder, hoejde, vaegt }) =>
      10 * vaegt + 6.25 * hoejde - 5 * alder + (koen === 'm' ? 5 : -161),
  },
  harris: {
    navn: 'Harris–Benedict (revideret)',
    kilde: 'Roza & Shizgal 1984',
    beregn: ({ koen, alder, hoejde, vaegt }) => koen === 'm'
      ? 88.362 + 13.397 * vaegt + 4.799 * hoejde - 5.677 * alder
      : 447.593 + 9.247 * vaegt + 3.098 * hoejde - 4.330 * alder,
  },
};

/** Basalstofskifte i kcal/døgn. formel: 'mifflin' | 'harris' | 'egen' (egenKcal). */
export function bmrKcal({ formel, koen, alder, hoejde, vaegt, egenKcal }) {
  if (formel === 'egen') return egenKcal;
  return FORMLER[formel].beregn({ koen, alder, hoejde, vaegt });
}

/* ── BMI ─────────────────────────────────────────────────── */
/** Body mass index i kg/m², afrundet til én decimal. */
export function bmi({ hoejde, vaegt }) {
  const m = hoejde / 100;
  return Math.round(vaegt / (m * m) * 10) / 10;
}

/** WHO's grænser for voksne. Under 18 år gælder alders- og kønsopdelte grænser. */
export function bmiTekst(v, alder) {
  if (alder < 18) return 'andre grænser <18 år';
  if (v < 18.5) return 'undervægt';
  if (v < 25) return 'normalvægt';
  if (v < 30) return 'overvægt';
  return 'svær overvægt';
}

/* ── Energibalance og vægt ───────────────────────────────── */
export const KCAL_PR_KG = 7700;     // energien i 1 kg fedtvæv, ca. 32 MJ
export const BMI_STOP = 16;         // under dette gælder modellen ikke

/** Hvor mange kcal/døgn basalstofskiftet ændrer sig pr. kg kropsvægt.
    Ved indtastet basalstofskifte bruges Mifflins tal. */
export function bmrPrKg({ formel, koen }) {
  if (formel === 'harris') return koen === 'm' ? 13.397 : 9.247;
  return 10;
}

/**
 * Vægten dag for dag, når indtaget holdes fast (alt i kcal/døgn og kg).
 * forbrug er forbruget ved startvægten; det følger vægten med forbrugPrKg.
 * stop = sidste dag, før vægten ville komme under BMI_STOP (ellers null).
 */
export function vaegtforloeb({ vaegt, hoejde, indtag, forbrug, forbrugPrKg, dage }) {
  const mindst = BMI_STOP * (hoejde / 100) ** 2;
  const punkter = [vaegt];
  let w = vaegt, stop = null;
  for (let d = 1; d <= dage; d++) {
    const ny = w + (indtag - forbrug - forbrugPrKg * (w - vaegt)) / KCAL_PR_KG;
    if (ny < w && ny < mindst) { stop = d - 1; break; }
    w = ny;
    punkter.push(w);
  }
  return { punkter, stop, ligevaegt: vaegt + (indtag - forbrug) / forbrugPrKg };
}

/* ── Aktiviteter ─────────────────────────────────────────── */
export const KATEGORIER = {
  soevn:     { navn: 'Søvn',                 farve: '#7A4FD6', tekst: '#fff' },
  hvile:     { navn: 'Hvile og stillesiddende', farve: '#6FB7E3', tekst: '#17211F' },
  hverdag:   { navn: 'Hverdag',              farve: '#FFB300', tekst: '#17211F' },
  bevaegelse:{ navn: 'Transport og gang',    farve: '#0FA593', tekst: '#fff' },
  motion:    { navn: 'Motion og sport',      farve: '#E8336D', tekst: '#fff' },
};

/* max = største værdi på skyderen (timer). MET er afrundede, typiske værdier
   i den størrelsesorden, Compendium of Physical Activities (Ainsworth et al.)
   angiver — ikke en gengivelse af en bestemt tabelrække. */
export const AKTIVITETER = [
  { id: 'soevn',     kat: 'soevn',      navn: 'Søvn',                                kort: 'Søvn',      met: 1.0,  max: 14 },
  { id: 'sidde',     kat: 'hvile',      navn: 'Sidde og slappe af (tv, mobil, samtale)', kort: 'Sidde',   met: 1.3,  max: 12 },
  { id: 'transport', kat: 'hvile',      navn: 'Transport i bus, tog eller bil',      kort: 'Bus/bil',   met: 1.3,  max: 6 },
  { id: 'skole',     kat: 'hverdag',    navn: 'Undervisning og lektier (siddende)',  kort: 'Skole',     met: 1.5,  max: 12 },
  { id: 'spise',     kat: 'hverdag',    navn: 'Spise og drikke',                     kort: 'Spise',     met: 1.5,  max: 4 },
  { id: 'pleje',     kat: 'hverdag',    navn: 'Bad, tøj på og personlig pleje',      kort: 'Pleje',     met: 2.0,  max: 3 },
  { id: 'madlavning',kat: 'hverdag',    navn: 'Madlavning og stående gøremål',       kort: 'Mad',       met: 1.8,  max: 4 },
  { id: 'rengoering',kat: 'hverdag',    navn: 'Rengøring og husarbejde',             kort: 'Husarbejde',met: 3.3,  max: 6 },
  { id: 'gaa',       kat: 'bevaegelse', navn: 'Gå i almindeligt tempo (ca. 5 km/t)', kort: 'Gå',        met: 3.5,  max: 6 },
  { id: 'gaaRask',   kat: 'bevaegelse', navn: 'Rask gang (ca. 6,5 km/t)',            kort: 'Rask gang', met: 5.0,  max: 4 },
  { id: 'cykleRolig',kat: 'bevaegelse', navn: 'Cykle roligt (under 16 km/t)',        kort: 'Cykle',     met: 4.0,  max: 4 },
  { id: 'cykleRask', kat: 'bevaegelse', navn: 'Cykle rask (16–19 km/t)',             kort: 'Cykle rask',met: 6.8,  max: 4 },
  { id: 'yoga',      kat: 'motion',     navn: 'Yoga og udstrækning',                 kort: 'Yoga',      met: 2.5,  max: 3 },
  { id: 'styrke',    kat: 'motion',     navn: 'Styrketræning, let til moderat',      kort: 'Styrke',    met: 3.5,  max: 3 },
  { id: 'styrkeHaard',kat: 'motion',    navn: 'Styrketræning, hård',                 kort: 'Hård styrke',met: 6.0, max: 3 },
  { id: 'svoem',     kat: 'motion',     navn: 'Svømning, roligt',                    kort: 'Svømning',  met: 5.8,  max: 3 },
  { id: 'loeb',      kat: 'motion',     navn: 'Løb, roligt (ca. 8 km/t)',            kort: 'Løb',       met: 8.3,  max: 3 },
  { id: 'loebRask',  kat: 'motion',     navn: 'Løb, rask (ca. 11 km/t)',             kort: 'Rask løb',  met: 10.5, max: 3 },
  { id: 'holdsport', kat: 'motion',     navn: 'Holdsport (fodbold, håndbold, basket)', kort: 'Holdsport', met: 8.0, max: 4 },
];
export const AKT = Object.fromEntries(AKTIVITETER.map(a => [a.id, a]));

/** Trin på skyderne, i timer (15 minutter). */
export const TRIN = 0.25;

/* ── Eksempeldøgn (timer) — resten regnes som stillesiddende ── */
export const DAGE = {
  skoledag: { navn: 'Almindelig skoledag',
    tider: { soevn: 8, pleje: 0.5, spise: 1, skole: 8, madlavning: 0.5, cykleRolig: 0.5, gaa: 0.5, holdsport: 1 } },
  weekend:  { navn: 'Afslappet weekenddag',
    tider: { soevn: 9, pleje: 0.5, spise: 1.5, madlavning: 1, rengoering: 1, gaa: 1, cykleRolig: 0.5 } },
  sport:    { navn: 'Dag med hård træning',
    tider: { soevn: 8.5, pleje: 0.5, spise: 1.5, skole: 6, cykleRask: 0.5, loeb: 1, styrke: 0.75, holdsport: 1.5 } },
  tom:      { navn: 'Start forfra (kun søvn)',
    tider: { soevn: 8 } },
};

/* ── Selve regnestykket ─────────────────────────────────── */
/**
 * @param bmr    basalstofskifte, kcal/døgn
 * @param tider  { aktivitets-id: timer }
 * @param dit    medregn kostens varmeudvikling?
 * Returnerer alt i kcal.
 */
export function beregn({ bmr, tider, dit = false }) {
  const perTime = bmr / 24;
  const poster = [];
  let sum = 0;
  for (const a of AKTIVITETER) {
    const t = tider[a.id];
    if (t === undefined) continue;
    sum += t;
    poster.push(post(a.id, a.navn, a.kat, t, a.met, perTime));
  }
  const rest = Math.max(0, 24 - sum);
  poster.push(post(REST_ID, 'Stillesiddende (resten af døgnet)', 'hvile', rest, REST_MET, perTime));

  const extra = poster.reduce((s, p) => s + p.extra, 0);
  const aktivitetTotal = poster.reduce((s, p) => s + p.samlet, 0);   // = bmr + extra
  const ditKcal = dit ? DIT_ANDEL * aktivitetTotal : 0;
  return {
    bmr, poster, rest, fordelt: sum,
    extra, ditKcal,
    total: aktivitetTotal + ditKcal,
    pal: aktivitetTotal / bmr,
  };
}

function post(id, navn, kat, timer, met, perTime) {
  return {
    id, navn, kat, timer, met,
    samlet: met * perTime * timer,            // aktivitetens samlede energi
    extra: (met - 1) * perTime * timer,       // heraf udover basalstofskiftet
  };
}

/** Tommelfingerregel for PAL (grænser som i FAO/WHO/UNU 2001). */
export function palTekst(pal) {
  if (pal < 1.7) return 'stillesiddende til let aktiv livsstil';
  if (pal < 2.0) return 'moderat aktiv livsstil';
  return 'meget aktiv livsstil';
}
