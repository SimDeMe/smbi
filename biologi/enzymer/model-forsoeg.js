// B-niveau, fanen Forsøg: virtuelle udgaver af øvelserne spytamylase
// (Øvelser/Biologi/spytamylase-nedbrydning-af-stivelse) og bromelin
// (Øvelser/Biologi/bromelin-i-ananas).
//
// Spytamylase: der måles den tid, det tager at spalte stivelsen, så den blå
// jodfarve forsvinder. Hastigheden kommer fra de samme modeller som de andre
// B-faner: temperatur og pH fra model-b.js (med varig skade i løbet af
// forsøget) og enzymmængden fra model-konc.js (0,5 mL spyt = 8 enzymer med
// rigeligt substrat). Referenceglasset (40 °C, pH 7, 0,5 mL spyt, 5 mL
// stivelse) skifter efter 60 sekunder.
//
// Bromelin: gelatinen er stivnet, delvist stivnet eller flydende. Andelen af
// aktivt bromelin efter opvarmning og syre er idealiserede tal, der viser
// princippet; bromelin tåler mere varme end enzymet på fanen Temperatur.
//
// Alle data er simulerede. Målingerne får en tilfældig spredning.
import { TEMP, PH, hastighed } from './model-b.js';
import { optaget } from './model-konc.js';

export const TID_MAKS = 600;          // sekunder, så længe holder man øje
const SPREDNING = 0.1;                // relativ spredning på en tidtagning
const SPREDNING_GEL = 0.12;           // spredning i, hvor meget gelatine der nedbrydes
const SUBSTRAT = 40, ENZYMER_PR_ML = 16;
const REFERENCE = hastighed(TEMP, 40, 1);   // nedbrudt på 1 minut i referenceglasset

const komma = x => String(x).replace('.', ',');

/* Sekunder til farveskiftet, uden spredning. null: stadig blå efter 10 min. */
export function farveskift(f){
  const enzym = optaget(f.spyt * ENZYMER_PR_ML, SUBSTRAT) / optaget(0.5 * ENZYMER_PR_ML, SUBSTRAT);
  const syre = PH.amylase.uden(f.ph) / 100 * PH.amylase.form(f.ph);
  const skal = REFERENCE * f.stivelse / 5;
  // hastighed(…, m) er gennemsnittet over m minutter, så produktet er det nedbrudte
  const nedbrudt = m => hastighed(TEMP, f.temp, m) * m * enzym * syre;
  const slut = TID_MAKS / 60;
  if (nedbrudt(slut) < skal) return null;
  let lav = 0, hoej = slut;
  for (let i = 0; i < 40; i++){
    const midt = (lav + hoej) / 2;
    if (nedbrudt(midt) < skal) lav = midt; else hoej = midt;
  }
  return hoej * 60;
}

/* Bromelin: 0 stivnet, 0,5 delvist, 1 flydende */
const VARME = { 20: 1, 40: 1, 60: 0.75, 80: 0.08, 100: 0 };
const SYRE  = { 0: 1, 2: 0.37, 10: 0 };
function nedbrydning(f){
  return VARME[f.varme] * SYRE[f.syre] * (f.saft / 2) / f.gelatine;
}
function stivhed(f, stoej = 0){
  const d = nedbrydning(f) + stoej;
  const score = d > 0.55 ? 1 : d > 0.2 ? 0.5 : 0;
  // et halvt stykke gelatine stivner dårligt, også uden enzym
  return f.gelatine < 1 ? Math.max(score, 0.5) : score;
}

export const STIVHED = { 0: 'stivnet', 0.5: 'delvist', 1: 'flydende' };

/* ── De to øvelser ─────────────────────────────────────── */
export const FORSOEG = {
  amylase: {
    navn: 'Spytamylase', maaling: 'tid',
    ovelse: '/Øvelser/Biologi/spytamylase-nedbrydning-af-stivelse/spytamylase-nedbrydning-af-stivelse.html',
    faktorer: {
      temp: {
        navn: 'Temperatur', tegn: 'temp.', kort: 'temperaturen', enhed: '°C', fast: 40,
        valg: [15, 25, 40, 60, 80], vis: v => `${v} °C`, loes: [18, 22, 30, 45]
      },
      ph: {
        navn: 'pH', tegn: 'pH', kort: 'pH', fast: 7,
        valg: [2, 5, 7, 9, 11], vis: v => `pH ${v}`, loes: [5, 7, 9]
      },
      spyt: {
        navn: 'Spytmængde', tegn: 'spyt', kort: 'spytmængden', enhed: 'mL spyt', fast: 0.5,
        valg: [0.25, 0.5, 1], vis: v => `${komma(v)} mL spyt`, loes: [0.25, 0.5, 1]
      },
      stivelse: {
        navn: 'Stivelsesmængde', tegn: 'stivelse', kort: 'stivelsesmængden', fast: 5,
        vis: v => `${v} mL stivelse`, loes: [3, 5, 8]
      }
    },
    uafhaengige: ['temp', 'ph', 'spyt'],
    kontroller: { ingen: 'Ingen', vand: 'Vand i stedet for spyt', kogt: 'Kogt spyt' }
  },
  bromelin: {
    navn: 'Bromelin', maaling: 'stivhed',
    ovelse: '/Øvelser/Biologi/bromelin-i-ananas/bromelin-i-ananas.html',
    faktorer: {
      varme: {
        navn: 'Opvarmning af saften', tegn: 'varme', kort: 'opvarmningen', fast: 20,
        valg: [20, 40, 60, 80, 100], loes: [20, 60, 100],
        vis: v => v === 20 ? 'ikke opvarmet' : v === 100 ? 'kogt' : `${v} °C`
      },
      syre: {
        navn: 'Saltsyre i saften', tegn: 'syre', kort: 'syren', fast: 0,
        valg: [0, 2, 10], loes: [0, 2, 10],
        vis: v => v === 0 ? 'ingen syre' : `${v} dråber syre`
      },
      saft: {
        navn: 'Saftmængde', tegn: 'saft', kort: 'saftmængden', fast: 2,
        vis: v => `${v} mL saft`, loes: [1, 2, 3]
      },
      gelatine: {
        navn: 'Gelatinemængde', tegn: 'gelatine', kort: 'gelatinemængden', fast: 1,
        vis: v => v === 1 ? '¼ plade' : v < 1 ? '⅛ plade' : '½ plade', loes: [0.5, 1, 2]
      }
    },
    uafhaengige: ['varme', 'syre'],
    kontroller: { ingen: 'Ingen', vand: 'Vand i stedet for saft' }
  }
};

export const konstante = (id, x) => Object.keys(FORSOEG[id].faktorer).filter(f => f !== x);

/* ── Hypoteser ─────────────────────────────────────────── */
export const HYPOTESER = {
  amylase: {
    temp: {
      varmere: 'Jo varmere, jo hurtigere nedbrydes stivelsen.',
      optimum: 'Der er et optimum: for varmt går det langsommere.',
      ingen: 'Temperaturen betyder ikke noget.'
    },
    ph: {
      syre: 'Amylase virker hurtigere ved pH 7 end i surt miljø.',
      optimum7: 'Amylase har sit optimum omkring pH 7.',
      surt: 'Jo surere, jo hurtigere virker amylase.'
    },
    spyt: {
      dobbelt: 'Dobbelt så meget spyt giver dobbelt hastighed.',
      lidt: 'Mere spyt gør det kun lidt hurtigere.',
      ingen: 'Spytmængden betyder ikke noget.'
    }
  },
  bromelin: {
    varme: {
      oedelaegger: 'Kraftig opvarmning ødelægger bromelin.',
      staerkere: 'Jo varmere saften har været, jo bedre virker den.',
      ingen: 'Opvarmning af saften betyder ikke noget.'
    },
    syre: {
      nedsaetter: 'Syre nedsætter bromelins virkning.',
      mere: 'Syre får bromelin til at virke bedre.',
      ingen: 'Syren betyder ikke noget.'
    }
  }
};

/* ── Selve kørslen ─────────────────────────────────────── */
function normal(tilfaeldig){
  const u = 1 - tilfaeldig(), v = tilfaeldig();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function bland(liste, tilfaeldig){
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--){
    const j = Math.floor(tilfaeldig() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

/* design: { x, vaerdier:[], fast:Set, kontrol, antal }
   Det, der ikke holdes konstant, får sin egen værdi i hver gruppe af glas, så
   det ændrer sig sammen med den uafhængige variabel. */
export function koer(id, design, tilfaeldig = Math.random){
  const ex = FORSOEG[id];
  const vaerdier = [...design.vaerdier].sort((a, b) => a - b);
  const grupper = vaerdier.map(v => ({ vaerdi: v, kontrol: false }));
  if (design.kontrol !== 'ingen') grupper.push({ vaerdi: null, kontrol: true });

  const loest = konstante(id, design.x).filter(f => !design.fast.has(f));
  const tildelt = {};
  for (const f of loest){
    const pulje = bland(ex.faktorer[f].loes, tilfaeldig);
    tildelt[f] = grupper.map((g, i) => pulje[i % pulje.length]);
  }

  grupper.forEach((g, i) => {
    g.forhold = {};
    for (const [f, d] of Object.entries(ex.faktorer))
      g.forhold[f] = f === design.x ? (g.kontrol ? d.fast : g.vaerdi)
                   : loest.includes(f) ? tildelt[f][i] : d.fast;
    // kontrollen er ét glas, som i øvelsen
    g.glas = Array.from({ length: g.kontrol ? 1 : design.antal }, () => {
      const udenEnzym = g.kontrol;
      if (ex.maaling === 'stivhed'){
        const f = udenEnzym ? { ...g.forhold, saft: 0 } : g.forhold;
        return { y: stivhed(f, udenEnzym ? 0 : SPREDNING_GEL * normal(tilfaeldig)) };
      }
      const sand = udenEnzym ? null : farveskift(g.forhold);
      let t = sand === null ? null : Math.max(5, Math.round(sand * Math.exp(SPREDNING * normal(tilfaeldig))));
      if (t !== null && t > TID_MAKS) t = null;
      return { t, y: t === null ? 0 : 1 / t };
    });
    g.snit = g.glas.reduce((a, b) => a + b.y, 0) / g.glas.length;
  });
  return { grupper, loest };
}

/* ── Hvad kan der konkluderes? ─────────────────────────── */
// værdien uden spredning ved de forhold, der burde være holdt konstante
function sand(id, x, vaerdi){
  const ex = FORSOEG[id];
  const f = Object.fromEntries(Object.entries(ex.faktorer).map(([k, d]) => [k, d.fast]));
  f[x] = vaerdi;
  if (ex.maaling === 'stivhed') return stivhed(f);
  const t = farveskift(f);
  return t === null ? 0 : 1 / t;
}

const MARGEN = 1.25;       // mindre forskel end det regnes for spredning
const hoejere = (a, b) => a > b * MARGEN && a - b > 1e-4;

function doemTrend(v, y, vis, stiger){
  // stiger: hypotesen siger, at hastigheden vokser med værdien
  const par = y.slice(1).map((n, i) => ({ a: i, b: i + 1, op: hoejere(n, y[i]), ned: hoejere(y[i], n) }));
  const imod = par.find(p => stiger ? p.ned : p.op);
  if (imod) return ['nej', `Ved ${vis(v[imod.b])} gik det ${stiger ? 'langsommere' : 'hurtigere'} end ved ${vis(v[imod.a])}.`];
  if (par.every(p => stiger ? p.op : p.ned))
    return ['ja', `Det holder fra ${vis(v[0])} til ${vis(v[v.length - 1])}. Uden for det interval ved du ikke noget.`];
  return ['uafgjort', 'Forskellene mellem dine værdier er for små til at vise en sammenhæng. Vælg værdier, der ligger længere fra hinanden.'];
}

function doemIngen(y){
  const stor = Math.max(...y), lille = Math.min(...y);
  if (hoejere(stor, lille)) return ['nej', 'Der er tydelig forskel mellem dine værdier.'];
  return ['uafgjort', 'Du fandt ingen forskel mellem netop de værdier, du valgte. Det viser ikke, at der aldrig er nogen. Vælg værdier, der ligger længere fra hinanden.'];
}

const DOEM = {
  'temp.varmere': (v, y, vis) => doemTrend(v, y, vis, true),
  'temp.optimum': (v, y, vis) => {
    const top = y.indexOf(Math.max(...y));
    const under = y.slice(0, top).some(n => hoejere(y[top], n));
    const over = y.slice(top + 1).some(n => hoejere(y[top], n));
    if (under && over) return ['ja', `Det gik hurtigst ved ${vis(v[top])} og langsommere både koldere og varmere. Det præcise optimum kræver flere værdier tæt på.`];
    return ['uafgjort', `Et optimum kan kun ses, hvis du har værdier på begge sider af det. Du mangler en ${over ? 'koldere' : under ? 'varmere' : 'koldere og en varmere'} værdi.`];
  },
  'temp.ingen': (v, y) => doemIngen(y),
  'ph.syre': (v, y, vis) => {
    const i = v.indexOf(7), s = v.findIndex(p => p < 7);
    if (i < 0 || s < 0) return ['uafgjort', 'For at sammenligne med surt miljø skal du have både pH 7 og en pH under 7.'];
    return ['ja', `Det gik hurtigere ved pH 7 end ved ${vis(v[s])}.`];
  },
  'ph.optimum7': v => {
    if (v.includes(7) && v.some(p => p < 7) && v.some(p => p > 7))
      return ['ja', 'pH 7 var hurtigere end både en surere og en mere basisk værdi. Hvor optimum præcist ligger, kræver flere værdier tæt på.'];
    return ['uafgjort', 'Et optimum ved pH 7 kan kun ses, hvis du har pH 7, en surere og en mere basisk værdi.'];
  },
  'ph.surt': (v, y, vis) => doemTrend(v, y, vis, false),
  'spyt.dobbelt': () => ['ja', 'Hastigheden steg næsten i takt med mængden af spyt, fordi der er rigeligt med stivelse til hvert enzym.'],
  'spyt.lidt': () => ['nej', 'Hastigheden steg næsten lige så meget som mængden af spyt.'],
  'spyt.ingen': () => ['nej', 'Mere spyt gav hurtigere farveskift: flere enzymer arbejder på samme tid, selv om ingen af dem bliver brugt op.'],
  'varme.oedelaegger': (v, y) => {
    if (v.some(t => t <= 40) && v.some(t => t >= 80))
      return ['ja', 'Saft, der ikke var varmet kraftigt, holdt gelatinen flydende. Efter kraftig opvarmning stivnede den.'];
    return ['uafgjort', 'Du skal sammenligne saft, der ikke er varmet kraftigt (40 °C eller derunder), med saft, der har været mindst 80 °C.'];
  },
  'varme.staerkere': (v, y, vis) => {
    for (let i = 1; i < y.length; i++)
      if (y[i] < y[i - 1]) return ['nej', `Efter ${vis(v[i])} nedbrød saften mindre end ved ${vis(v[i - 1])}.`];
    return ['uafgjort', 'Dine værdier viser ingen forskel. Tag meget varmere saft med.'];
  },
  'varme.ingen': (v, y) => doemIngen(y),
  'syre.nedsaetter': v => v.includes(0) && v.length > 1
    ? ['ja', 'Med syre i saften blev gelatinen mere stiv end uden: bromelinet nedbrød mindre.']
    : ['uafgjort', 'Du skal sammenligne med saft uden syre.'],
  'syre.mere': (v, y, vis) => {
    for (let i = 1; i < y.length; i++)
      if (y[i] < y[i - 1]) return ['nej', `Med ${vis(v[i])} nedbrød saften mindre end med ${vis(v[i - 1])}.`];
    return ['uafgjort', 'Dine værdier viser ingen forskel.'];
  },
  'syre.ingen': (v, y) => doemIngen(y)
};

/* Det rigtige svar og begrundelsen. resultat er det, koer() gav. */
export function vurder(id, design, hypotese, resultat){
  const ex = FORSOEG[id];
  const x = design.x, d = ex.faktorer[x];
  const v = [...design.vaerdier].sort((a, b) => a - b);
  const y = v.map(w => sand(id, x, w));
  const fejl = [];

  if (resultat.loest.length){
    const navne = resultat.loest.map(f => ex.faktorer[f].kort);
    const liste = navne.length > 1 ? navne.slice(0, -1).join(', ') + ' og ' + navne.at(-1) : navne[0];
    const f = resultat.loest[0], g = ex.faktorer[f];
    const eks = resultat.grupper.filter(r => !r.kontrol).slice(0, 2)
      .map(r => `${d.vis(r.vaerdi)} + ${g.vis(r.forhold[f])}`).join(' mod ');
    fejl.push(`Du holdt ikke ${liste} konstant, så mere end én ting ændrede sig på én gang (fx ${eks}). Du kan ikke vide, hvad en forskel skyldes.`);
  }
  if (design.kontrol === 'ingen')
    fejl.push(ex.maaling === 'tid'
      ? 'Der er ingen kontrol, så du ved ikke, om den blå farve også var forsvundet uden aktivt enzym.'
      : 'Der er ingen kontrol, så du ved ikke, om gelatinen overhovedet kunne stivne i dine glas uden saft.');
  if (v.length < 2) fejl.push('Du har kun testet én værdi, så der er intet at sammenligne med.');
  if (fejl.length) return { svar: 'uafgjort', fejl, tekst: '' };

  if (ex.maaling === 'tid' && y.every(n => n === 0))
    return { svar: 'uafgjort', fejl, tekst: 'Ingen af glassene skiftede farve, så der er ingen hastigheder at sammenligne. Tag en værdi med, hvor enzymet virker.' };

  let [svar, tekst] = DOEM[`${x}.${hypotese}`](v, y, d.vis);
  let svag = '';
  if (design.antal < 2){
    const forskel = Math.max(...y) > 2 * Math.min(...y) + 1e-4;
    if (svar !== 'uafgjort' && !forskel){
      svar = 'uafgjort';
      tekst = 'Forskellen er så lille, at den kan være tilfældig.';
    }
    svag = 'Med ét glas pr. værdi kan du ikke se, hvor meget målingerne spreder sig. Gentag, før du stoler på konklusionen.';
  }
  const kontrol = design.kontrol === 'kogt'
    ? 'Kontrollen med kogt spyt blev ved med at være blå: det kræver et protein i spyttet, der har sin form.'
    : ex.maaling === 'tid'
      ? 'Kontrollen blev ved med at være blå, så det er spyttet, der fjerner farven.'
      : 'Kontrollen stivnede, så det er saften, der kan holde gelatinen flydende.';
  return { svar, fejl, tekst, svag, kontrol };
}
