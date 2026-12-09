// Hvordan temperatur og pH påvirker reaktionshastigheden på C-niveau.
// Idealiseret model med rigeligt substrat. Temperaturdelen har de samme
// konstanter som enzymkinetik.html, så de to sider giver det samme optimum.
//
// For hver kurve gælder:
//   hastighed = grund(x) · intakt andel
// hvor den intakte andel enten er det, der er foldet lige nu (1 − nu), eller
// det, der er tilbage efter det hårdeste, enzymet har været udsat for
// (1 − varig). Derfor får et kogt enzym ikke formen tilbage ved afkøling.
// Modellen ser bort fra tiden: i virkeligheden tager denaturering lidt tid.

const klem = x => Math.max(0, Math.min(1, x));

const Q10   = 2;          // hastigheden fordobles pr. 10 °C
const TM_K  = 316.5;      // K, halvdelen er foldet ud (43,4 °C)
const DH    = 300;        // kJ/mol, udfoldningens entalpi
const R_GAS = 8.314e-3;   // kJ/(mol·K)

function udfoldet(temp){
  const K = Math.exp(-(DH / R_GAS) * (1 / (temp + 273.15) - 1 / TM_K));
  return K / (1 + K);
}

const temperatur = {
  id: 'temp', navn: 'Temperatur', akse: 'Temperatur (°C)',
  min: 0, max: 80, trin: 1, tik: 10, start: 20,
  grund: t => Math.pow(Q10, (t - 37) / 10),
  nu: udfoldet,
  delform: () => 0,
  // lidt over 40 °C begynder skaden at blive varig
  varig: (lav, hoej) => udfoldet(hoej) * klem((hoej - 40) / 5)
};

// pH-optimum og de grænser, hvor enzymet går varigt i stykker
function phKurve(id, navn, sted, substrat, opt, surGraense, basiskGraense){
  const SIGMA = 1.3;
  const stykker = ph => Math.max(
    surGraense === null ? 0 : klem(surGraense + 0.5 - ph),
    basiskGraense === null ? 0 : klem(ph - basiskGraense + 0.5));
  return {
    id, navn, sted, substrat, akse: 'pH',
    min: 0, max: 13, trin: 0.1, tik: 1, start: 5,
    grund: ph => Math.exp(-((ph - opt) ** 2) / (2 * SIGMA * SIGMA)),
    nu: stykker,
    varig: (lav, hoej) => Math.max(stykker(lav), stykker(hoej)),
    // væk fra optimum ændres det aktive sted lidt, uden varig skade
    delform: ph => 0.45 * klem((Math.abs(ph - opt) - 1) / 3)
  };
}

export const KURVER = {
  temp:    temperatur,
  pepsin:  phKurve('pepsin',  'Pepsin',  'mavesækken', 'protein',  2, null, 7),
  amylase: phKurve('amylase', 'Amylase', 'spyttet',    'stivelse', 7, 4, 11),
  trypsin: phKurve('trypsin', 'Trypsin', 'tyndtarmen', 'protein',  8, null, 11.5)
};

// den højeste hastighed og hvor den ligger (optimum)
for (const k of Object.values(KURVER)){
  k.top = 0;
  for (let i = 0; i <= Math.round((k.max - k.min) / k.trin); i++){
    const x = k.min + i * k.trin;
    const v = k.grund(x) * (1 - k.nu(x));
    if (v > k.top){ k.top = v; k.optimum = Math.round(x * 10) / 10; }
  }
}

/* Hastigheden i procent af den højeste. lav og hoej er de yderste værdier,
   netop dette enzym har været udsat for. Uden dem: et friskt enzym. */
export function hastighed(k, x, lav = x, hoej = x){
  const intakt = Math.min(1 - k.nu(x), 1 - k.varig(lav, hoej));
  return 100 * k.grund(x) * intakt / k.top;
}

/* Andelen af enzymmolekylerne, der har mistet formen (0-1) */
export function denatureret(k, x, lav, hoej){
  return Math.max(k.nu(x), k.varig(lav, hoej));
}

/* Hvor skævt det store molekyle tegnes. Hvert molekyle er enten helt eller
   foldet ud, så det store skifter, når omkring halvdelen er denatureret. */
export function skaevhed(k, x, lav, hoej){
  return Math.max(k.delform(x), klem((denatureret(k, x, lav, hoej) - 0.4) / 0.4));
}
