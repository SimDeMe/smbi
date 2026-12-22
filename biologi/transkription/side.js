(function () {
"use strict";

/* ==========================================================================
   1. DATA — genet, den genetiske kode og alle tekster
   ========================================================================== */

/* Genet: 8 kodoner. Kort nok til at hele kæden kan stå på skærmen på én gang,
   og valgt så alle tre slags punktmutationer kan findes af eleverne:
     ATG TTC GGA AAG TCA CAT GTG TGA
     Met Phe Gly Lys Ser His Val STOP                                        */
const GEN_START = "ATGTTCGGAAAGTCACATGTGTGA";
const ANTAL_KODONER = GEN_START.length / 3;

const KOMPL_DNA = { A:"T", T:"A", G:"C", C:"G" };
const KOMPL_RNA = { A:"U", U:"A", G:"C", C:"G" };
const BASEFARVE = { A:"#C7E6F6", T:"#FFD9C9", U:"#FBD3E1", G:"#D6EFC4", C:"#E2D6F8" };

/* Den genetiske kode. Rækkefølgen er den faste U-C-A-G på alle tre pladser,
   så et kodon slås op med indeks 16·b1 + 4·b2 + b3. */
const BASE_ORDEN = "UCAG";
const KODE_ENBOGSTAV =
  "FFLLSSSSYY**CC*W" +
  "LLLLPPPPHHQQRRRR" +
  "IIIMTTTTNNKKSSRR" +
  "VVVVAAAADDEEGGGG";
const AMINOSYRER = {
  F:["Phe","Phenylalanin"], L:["Leu","Leucin"],   S:["Ser","Serin"],
  Y:["Tyr","Tyrosin"],      C:["Cys","Cystein"],  W:["Trp","Tryptofan"],
  P:["Pro","Prolin"],       H:["His","Histidin"], Q:["Gln","Glutamin"],
  R:["Arg","Arginin"],      I:["Ile","Isoleucin"],M:["Met","Methionin"],
  T:["Thr","Threonin"],     N:["Asn","Asparagin"],K:["Lys","Lysin"],
  V:["Val","Valin"],        A:["Ala","Alanin"],   D:["Asp","Asparaginsyre"],
  E:["Glu","Glutaminsyre"], G:["Gly","Glycin"],   "*":["Stop","Stopkodon"]
};

function kodonTilBogstav(kodon) {
  const i = BASE_ORDEN.indexOf(kodon[0]) * 16 +
            BASE_ORDEN.indexOf(kodon[1]) * 4 +
            BASE_ORDEN.indexOf(kodon[2]);
  return i < 0 ? "*" : KODE_ENBOGSTAV[i];
}
function kodonTilKort(kodon) { return AMINOSYRER[kodonTilBogstav(kodon)][0]; }
function kodonTilNavn(kodon) { return AMINOSYRER[kodonTilBogstav(kodon)][1]; }

const TRIN = [
  {
    overskrift: "Genet ligger i DNA'et",
    kort: "Et gen er det stykke DNA, der beskriver ét protein.",
    tekst: "DNA'ets to strenge passer sammen to og to: A over for T, G over for C. Foran genet sidder en " +
           "<b>promotor</b> — startsignalet, der viser hvor aflæsningen begynder, og at det er den nederste " +
           "streng, <b>skabelonstrengen</b>, der skal aflæses. Genet her er kun 24 baser langt; et rigtigt " +
           "gen fylder mange tusinde.",
    pasPaa: "Et gen er ikke et helt kromosom. Det er <b>ét afsnit</b> af DNA'et — strengen fortsætter både " +
            "til højre og til venstre for figuren.",
    stopOp: "Rækkefølgen på den ene streng bestemmer rækkefølgen på den anden. Hvorfor er det nok at aflæse den ene?"
  },
  {
    overskrift: "Transkription: DNA skrives om til mRNA",
    kort: "RNA-polymerase løber langs skabelonstrengen og bygger mRNA base for base.",
    tekst: "Enzymet <b>RNA-polymerase</b> binder til promotoren, skiller strengene og lægger RNA-baser på efter " +
           "samme parringsregel som i DNA'et — med én forskel: RNA bruger <b>U (uracil)</b>, hvor DNA bruger T. " +
           "En A i skabelonen giver altså U, T giver A, G giver C og C giver G.",
    pasPaa: "Det er <b>skabelonstrengen</b>, der aflæses — men mRNA'et kommer til at ligne den <b>kodende</b> " +
            "streng, bare med U i stedet for T.",
    stopOp: "Skabelonstrengen begynder med T-A-C. Hvad kommer der til at stå i mRNA'ets første tre baser — og hvad betyder det?"
  },
  {
    overskrift: "mRNA'et forlader kernen",
    kort: "Arbejdskopien sendes ud gennem kernemembranen til cytoplasmaet.",
    tekst: "DNA'et forlader aldrig kernen — det er cellens original. mRNA'et er en <b>arbejdskopi</b>, der " +
           "sendes ud gennem kerneporerne i kernemembranen til <b>cytoplasmaet</b>. Det er her, ribosomerne ligger, " +
           "og her beskeden skal læses. Cellen kan sende mange kopier ud på én gang, hvis der er brug for meget " +
           "af proteinet.",
    stopOp: "Bakterier har ingen cellekerne. Hvad betyder det for rækkefølgen af transkription og translation hos dem?"
  },
  {
    overskrift: "Translation: mRNA oversættes til aminosyrer",
    kort: "Ribosomet læser tre baser ad gangen — et kodon — og får leveret én aminosyre pr. kodon.",
    tekst: "Ribosomet sætter sig ved startkodonet <b>AUG</b> og rykker tre baser frem ad gangen. For hvert kodon " +
           "kommer et <b>tRNA</b> med et <b>anticodon</b>, der passer — og netop den aminosyre, kodonet står for. " +
           "Hvad hvert kodon betyder, står i <b>kodontabellen</b>; slå den op med knappen foroven.",
    pasPaa: "Aminosyren sidder på <b>tRNA'et</b> — ikke på mRNA'et. mRNA'et er kun opskriften.",
    stopOp: "Der er fire baser og tre pladser i et kodon. Hvor mange forskellige kodoner giver det — og hvorfor er det mere end nok til 20 aminosyrer?"
  },
  {
    overskrift: "Proteinet er færdigt — prøv nu en mutation",
    kort: "Ved stopkodonet slipper ribosomet kæden. Klik på en base i DNA'et, og se hvad der sker.",
    tekst: "Det sidste kodon, <b>UGA</b>, er et stopkodon. Intet tRNA passer til det, så ribosomet slipper kæden. " +
           "Rækkefølgen af aminosyrer er altså bestemt af baserne i DNA'et.",
    stopOp: "Hvorfor er en mutation i den <b>første</b> base af et kodon typisk værre end en mutation i den tredje?"
  },
  {
    overskrift: "Din tur: byg mRNA'et selv",
    kort: "Læs skabelonstrengen, og sæt selv den rigtige base på mRNA'et — én plads ad gangen.",
    tekst: "Nu er det dig, der er RNA-polymerase. Denne gang bruges et <b>nyt gen</b>, du ikke har set før. Klik på " +
           "den markerede plads i mRNA'et, se hvilken base der står lige over den på <b>skabelonstrengen</b>, og " +
           "vælg den base i mRNA'et, der parrer med den. Husk: RNA bruger <b>U</b> i stedet for T.",
    pasPaa: "Det er <b>skabelonstrengen</b> (den nederste streng), der bestemmer mRNA'ets base — ikke den kodende streng.",
    stopOp: "På papiret er det en genvej at kopiere den kodende streng og bytte T til U — men det er ikke sådan, RNA-polymerase gør det. Hvorfor mon enzymet aflæser skabelonstrengen i stedet for bare at læse den kodende streng?"
  },
  {
    overskrift: "Din tur: byg proteinet selv",
    kort: "Aflæs kodon for kodon, og vælg det tRNA — eller den aminosyre — der passer.",
    tekst: "mRNA'et fra sidste trin er nu færdigt. Klik på det markerede kodon, brug <b>kodontabellen</b> hvis du er " +
           "i tvivl, og vælg enten det <b>tRNA</b>, hvis anticodon passer til kodonet, eller aminosyren direkte — " +
           "knappen under figuren skifter mellem de to. Ved stopkodonet er der intet tRNA, der passer, så slipper kæden.",
    pasPaa: "Kodonet læses på <b>mRNA'et</b>. Anticodonet på tRNA'et er komplementært til kodonet — ikke identisk med det.",
    stopOp: "To forskellige kodoner kan sagtens kode for samme aminosyre. Hvad betyder det for, hvor alvorlig en punktmutation typisk er?"
  }
];

const OM_TEKST =
  "<h2>Om figuren</h2>" +
  "<p>Figuren følger <b>det centrale dogme</b>: DNA → mRNA → protein, i en eukaryot celle. " +
  "Genet er opdigtet og kun 24 baser langt, så alle otte kodoner kan stå på skærmen samtidig. " +
  "Kodontabellen og parringsreglerne er derimod de rigtige.</p>" +
  "<p>Sådan er der forenklet, for at figuren kan bruges på C-niveau:</p>" +
  "<ul>" +
  "<li>Der er ingen <b>splejsning</b>: genet har hverken introner eller exoner, og mRNA'et får hverken hætte eller poly-A-hale.</li>" +
  "<li>Kun ét ribosom arbejder ad gangen, og tRNA'erne kommer ét ad gangen. I virkeligheden sidder mange ribosomer på det samme mRNA.</li>" +
  "<li>Proteinet vises som en lige kæde af aminosyrer. Det folder sig bagefter sammen til sin egen form — og det er formen, der bestemmer, hvad proteinet kan.</li>" +
  "<li>mRNA'et begynder her lige ved startkodonet AUG. Rigtigt mRNA har også et stykke før AUG og et stykke efter stopkodonet, som ikke oversættes.</li>" +
  "<li>Anticodonet er skrevet, så hver base står lige over for sin modpart i kodonet, altså 3' → 5'. I lærebøger skrives det ofte modsat, 5' → 3'.</li>" +
  "<li>Aflæsningsretningen (5' → 3') er skrevet på, men strengene er tegnet lige over hinanden, så baseparrene er nemme at aflæse.</li>" +
  "</ul>" +
  "<p>Mutationen er en <b>punktmutation</b>: én base byttes ud. Indsættelse og tab af baser (forskydningsmutationer) " +
  "er ikke med — de ville flytte hele læserammen.</p>" +
  "<p>Trin 6 og 7 er øvelser, hvor du selv sætter mRNA'ets baser og vælger tRNA eller aminosyre. De bruger et " +
  "andet, opdigtet gen end trin 1-5, så du ikke bare kan huske svarene udenad.</p>" +
  "<p>Bogstavet viser, hvilken base det er. Farven er kun en hjælp, og den er den samme som i DNA-byggeren.</p>";

/* ==========================================================================
   2. Modellen — fra DNA-streng til færdigt protein
   ========================================================================== */

const state = {
  trin: 1,
  kodende: GEN_START.split(""),   // den kodende streng, som eleven kan ændre
  muteret: -1,                    // indeks på den ændrede base, -1 = uændret
  tProg: 0,                       // mRNA-baser bygget (0–24); brøkdele midt i en bevægelse
  pProg: 0,                       // kodoner læst (0–8); brøkdele midt i en bevægelse
  polyInd: 1,                     // polymerasen toner frem på promotoren (0–1)
  udProg: 1,                      // mRNA'ets vej ud af kernen (0–1)
  tempo: 1
};

/* Regner hele vejen fra den kodende streng til den færdige aminosyrekæde. */
function afled(kodende) {
  const skabelon = kodende.map(function (b) { return KOMPL_DNA[b]; });
  const mrna = kodende.map(function (b) { return b === "T" ? "U" : b; });

  const kodoner = [];
  for (let i = 0; i < mrna.length; i += 3) kodoner.push(mrna.slice(i, i + 3).join(""));

  const res = {
    kodende: kodende, skabelon: skabelon, mrna: mrna, kodoner: kodoner,
    start: kodoner[0] === "AUG",
    as: [],          // aminosyrernes tre-bogstavskoder, kodon for kodon
    stopIdx: -1      // indeks på det kodon, hvor kæden slippes
  };
  if (!res.start) return res;
  for (let i = 0; i < kodoner.length; i++) {
    if (kodonTilBogstav(kodoner[i]) === "*") { res.stopIdx = i; break; }
    res.as.push(kodonTilKort(kodoner[i]));
  }
  return res;
}

const ORIGINAL = afled(GEN_START.split(""));
let nu = afled(state.kodende);      // den aktuelle udregning

/* Hvor mange kodoner ribosomet når at behandle, inkl. stopkodonet */
function kodonTrin(m) {
  if (!m.start) return 0;
  return m.stopIdx >= 0 ? m.stopIdx + 1 : m.kodoner.length;
}
/* Hvor mange kodoner ribosomet står på under translationen. Uden startkodon
   sætter det sig forgæves på det første og kommer ikke videre. */
function riboTrin(m) { return m.start ? kodonTrin(m) : 1; }

/* ==========================================================================
   3. Scenen — geometrien
   ========================================================================== */

const SVGNS = "http://www.w3.org/2000/svg";
const $ = function (id) { return document.getElementById(id); };
const sceneWrap = document.querySelector(".cd-scene-wrap"), svgEl = $("cdSvg");

function lav(tag, attr, forael) {
  const el = document.createElementNS(SVGNS, tag);
  for (const k in attr) el.setAttribute(k, attr[k]);
  if (forael) forael.appendChild(el);
  return el;
}
function tekst(forael, x, y, txt, klasse, anker) {
  const t = lav("text", { x: x, y: y, class: klasse || "cd-lbl" }, forael);
  if (anker) t.setAttribute("text-anchor", anker);
  t.textContent = txt;
  return t;
}

const X0 = 26, PITCH = 26, BREDDE = 23;   // cellernes gitter
const PROM_CELLER = 3;                    // promotoren fylder tre celler
/* Lav og bred: figuren skal kunne ses helt på en laptop. Fra øverst: kernens
   to DNA-strenge, mRNA'et, og under kernemembranen mRNA, tRNA og kæde. */
const Y_KODENDE = 24, Y_SKABELON = 66, Y_MRNA = 116, Y_MRNA_UD = 178;
const Y_ANTI = 218, Y_BEAD = 306;
const H_CELLE = 28, INK = "#17211F";

function celleX(i) { return X0 + PITCH * (PROM_CELLER + i); }       // base nr. i i genet
function baseMidt(i) { return celleX(i) + BREDDE / 2; }
function kodonMidt(k) { return baseMidt(3 * k + 1); }

/* En base tegnet som firkant med bogstav. Ringen bruges til at markere
   den base, eleven har ændret. */
function bygCelle(lag, x, y, h, klikbar) {
  const g = lav("g", { class: "cd-celle" + (klikbar ? " cd-klik" : "") }, lag);
  const r = lav("rect", {
    x: x, y: y, width: BREDDE, height: h, rx: 6,
    fill: "#fff", stroke: INK, "stroke-width": 2, class: "cd-flade"
  }, g);
  const t = lav("text", {
    x: x + BREDDE / 2, y: y + h / 2 + 5, "text-anchor": "middle", class: "cd-b"
  }, g);
  const ring = lav("rect", {
    x: x - 4, y: y - 4, width: BREDDE + 8, height: h + 8, rx: 9,
    fill: "none", stroke: "#7A4FD6", "stroke-width": 3, "stroke-dasharray": "6 4",
    visibility: "hidden"
  }, g);
  return { g: g, rect: r, txt: t, ring: ring };
}

const lagKerne = $("cdLagKerne"), lagRibosom = $("cdLagRibosom"),
      lagPromotor = $("cdLagPromotor"), lagStiger = $("cdLagStiger"),
      lagKodende = $("cdLagKodende"), lagSkabelon = $("cdLagSkabelon"),
      lagPolymerase = $("cdLagPolymerase"), lagMrna = $("cdLagMrna"),
      lagTrna = $("cdLagTrna"), lagProtein = $("cdLagProtein"), lagTekst = $("cdLagTekst");

/* ── Kernen og cytoplasmaet ── */
lav("rect", { x: 8, y: 3, width: 744, height: 150, rx: 18,
              fill: "#FDF3F7", stroke: INK, "stroke-width": 2.5 }, lagKerne);
lav("rect", { x: 13, y: 8, width: 734, height: 140, rx: 14,
              fill: "none", stroke: INK, "stroke-width": 1.2, opacity: ".45" }, lagKerne);
tekst(lagKerne, 728, 19, "Cellekerne", "cd-lbl", "end");
tekst(lagKerne, 14, 170, "Cytoplasma");

/* ── Sporene: hvor resten af vejen kommer til at foregå. De viser i trin 1-3,
      hvad de tomme felter skal bruges til, og forsvinder, når delen er der ── */
const lagSpor = $("cdLagSpor");
const sporX = celleX(0), sporB = celleX(GEN_START.length - 1) + BREDDE - celleX(0);
const sporKerne = lav("g", { class: "cd-spor" }, lagSpor);
lav("rect", { x: sporX, y: Y_MRNA, width: sporB, height: H_CELLE, rx: 7 }, sporKerne);
tekst(sporKerne, sporX + sporB / 2, Y_MRNA + 19, "Trin 2: her bygges mRNA'et", "", "middle");
const sporUd = lav("g", { class: "cd-spor" }, lagSpor);
lav("rect", { x: sporX, y: Y_MRNA_UD, width: sporB, height: H_CELLE, rx: 7 }, sporUd);
tekst(sporUd, sporX + sporB / 2, Y_MRNA_UD + 19, "Trin 3: hertil sendes mRNA'et", "", "middle");
const sporProtein = lav("g", { class: "cd-spor" }, lagSpor);
for (let k = 0; k < ANTAL_KODONER; k++) lav("circle", { cx: kodonMidt(k), cy: Y_BEAD, r: 19 }, sporProtein);
tekst(sporProtein, sporX + sporB / 2, 256, "Trin 4: her oversættes mRNA'et til aminosyrer", "", "middle");

/* ── Promotoren ── */
const promTekst = lav("g", {}, lagPromotor);
const promBredde = PITCH * PROM_CELLER - (PITCH - BREDDE);
lav("rect", { x: X0, y: Y_KODENDE, width: promBredde, height: (Y_SKABELON + H_CELLE) - Y_KODENDE,
              rx: 8, fill: "#FFE9DC", stroke: INK, "stroke-width": 2 }, lagPromotor);
lagPromotor.appendChild(promTekst);
tekst(promTekst, X0 + promBredde / 2, Y_KODENDE + 33, "Promotor", "cd-tag", "middle");
tekst(promTekst, X0 + promBredde / 2, Y_KODENDE + 47, "start her", "cd-tag", "middle");

/* ── De to DNA-strenge og stigetrinnene mellem dem ── */
const cKodende = [], cSkabelon = [], cStiger = [];
for (let i = 0; i < GEN_START.length; i++) {
  const x = celleX(i);
  cStiger.push(lav("line", {
    x1: x + BREDDE / 2, y1: Y_KODENDE + H_CELLE, x2: x + BREDDE / 2, y2: Y_SKABELON,
    stroke: INK, "stroke-width": 2, "stroke-dasharray": "3 3"
  }, lagStiger));
  cKodende.push(bygCelle(lagKodende, x, Y_KODENDE, H_CELLE, true));
  cSkabelon.push(bygCelle(lagSkabelon, x, Y_SKABELON, H_CELLE, true));
}

/* ── mRNA'et: ét lag, der glider ned gennem kernemembranen ── */
const cMrna = [];
for (let i = 0; i < GEN_START.length; i++) {
  cMrna.push(bygCelle(lagMrna, celleX(i), Y_MRNA, H_CELLE, false));
}
/* Kodonklammer under mRNA'et, så de tre baser ses som én enhed */
const klammer = [];
for (let k = 0; k < ANTAL_KODONER; k++) {
  const x1 = celleX(3 * k), x2 = celleX(3 * k + 2) + BREDDE;
  klammer.push(lav("path", {
    d: "M" + x1 + "," + (Y_MRNA + H_CELLE + 3) + " v5 H" + x2 + " v-5",
    fill: "none", stroke: INK, "stroke-width": 1.6, opacity: ".55"
  }, lagMrna));
}

/* ── RNA-polymerasen ── */
const polyBredde = 106;
const polyG = lav("g", {}, lagPolymerase);
lav("rect", { x: -polyBredde / 2, y: 18, width: polyBredde, height: 82, rx: 18,
              fill: "#0FA593", "fill-opacity": ".22", stroke: INK, "stroke-width": 2.5 }, polyG);
tekst(polyG, 0, 63, "RNA-polymerase", "cd-tag", "middle");
polyG.setAttribute("role", "img");
lav("title", {}, polyG).textContent = "RNA-polymerase";

/* ── Ribosomet: en klamme om det kodon, der læses ── */
const riboBredde = 116;
const riboG = lav("g", {}, lagRibosom);
lav("rect", { x: -riboBredde / 2, y: 172, width: riboBredde, height: 108, rx: 24,
              fill: "#C7E6F6", "fill-opacity": ".7", stroke: INK, "stroke-width": 2.5 }, riboG);
/* mærkatet står over ribosomet — nede i bunden ville tRNA'ets stilk krydse det */
tekst(riboG, 0, 167, "Ribosom", "cd-tag", "middle");
riboG.setAttribute("role", "img");
lav("title", {}, riboG).textContent = "Ribosom";

/* ── tRNA'et med sit anticodon ── */
const trnaG = lav("g", {}, lagTrna);
const cAnti = [];
for (let i = 0; i < 3; i++) {
  cAnti.push(bygCelle(trnaG, -BREDDE / 2 - PITCH + PITCH * i, Y_ANTI, 24, false));
}
lav("path", {
  d: "M-30,242 h60 a8,8 0 0 1 8,8 v10 a8,8 0 0 1 -8,8 h-24 v8 h-12 v-8 h-24 a8,8 0 0 1 -8,-8 v-10 a8,8 0 0 1 8,-8 z",
  fill: "#E2D6F8", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round"
}, trnaG);
tekst(trnaG, 0, 259, "tRNA", "cd-tag", "middle");
lav("line", { x1: 0, y1: 276, x2: 0, y2: 287, stroke: INK, "stroke-width": 2 }, trnaG);
trnaG.setAttribute("role", "img");
lav("title", {}, trnaG).textContent = "tRNA med anticodon og aminosyre";

/* ── Proteinkæden: én perle under hvert kodon ── */
const kaedeLinjer = [], perler = [];
for (let k = 0; k < ANTAL_KODONER; k++) {
  if (k > 0) {
    kaedeLinjer.push(lav("line", {
      x1: kodonMidt(k - 1) + 19, y1: Y_BEAD, x2: kodonMidt(k) - 19, y2: Y_BEAD,
      stroke: INK, "stroke-width": 4, visibility: "hidden"
    }, lagProtein));
  }
  const g = lav("g", { visibility: "hidden" }, lagProtein);
  const perle = lav("circle", { cx: kodonMidt(k), cy: Y_BEAD, r: 19,
                                fill: "#FFF3DC", stroke: INK, "stroke-width": 2.5 }, g);
  const stop = lav("rect", { x: kodonMidt(k) - 27, y: Y_BEAD - 15, width: 54, height: 30, rx: 8,
                             fill: "#FFD9C9", stroke: INK, "stroke-width": 2.5, visibility: "hidden" }, g);
  const t = tekst(g, kodonMidt(k), Y_BEAD + 4.5, "", "cd-aa", "middle");
  const ring = lav("circle", { cx: kodonMidt(k), cy: Y_BEAD, r: 25, fill: "none",
                               stroke: "#7A4FD6", "stroke-width": 3, "stroke-dasharray": "6 4",
                               visibility: "hidden" }, g);
  perler.push({ g: g, perle: perle, stop: stop, txt: t, ring: ring });
}

/* ── Faste mærkater ── */
tekst(lagTekst, X0, 19, "DNA · kodende streng 5'→3'");
tekst(lagTekst, X0, Y_SKABELON + H_CELLE + 14, "DNA · skabelonstreng 3'→5'");
const lblMrna = tekst(lagTekst, X0 - 6, Y_MRNA + 19, "mRNA 5'→3'");
const lblProtein = lav("g", {}, lagTekst);
tekst(lblProtein, X0, Y_BEAD - 2, "Protein");
tekst(lblProtein, X0, Y_BEAD + 12, "(aminosyrer)");

/* ==========================================================================
   4. Optegning ud fra state
   ========================================================================== */

const klem = function (x) { return Math.min(1, Math.max(0, x)); };
const glat = function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
const ud   = function (p) { return 1 - Math.pow(1 - p, 3); };

/* Et lag er skjult (og kan ikke klikkes), når det er helt tonet ud */
function saetLag(lag, grad) {
  lag.style.opacity = grad >= 1 ? "" : String(grad);
  lag.setAttribute("visibility", grad > 0 ? "visible" : "hidden");
}
/* Forskyder en del fra dens færdige plads; (0, 0, 1) er færdigt billede */
function saetFlyt(g, dx, dy, grad) {
  if (dx || dy) g.setAttribute("transform", "translate(" + dx + "," + dy + ")");
  else g.removeAttribute("transform");
  g.style.opacity = grad >= 1 ? "" : String(grad);
}

/* Translationens cyklus pr. kodon, i brøkdele af cyklussen */
const FASE = { slip: 0.25, ribo: 0.3, ind: 0.65, bind: 0.85 };

/* q er antal kodoner læst, med brøkdel: kodon k er i gang, f inde i sin
   cyklus. Et kodon regnes for læst, når ribosomet står på det. */
function kodonCyklus(q, maks) {
  if (maks <= 0) return { k: -1, f: 1, laest: 0 };
  if (q >= maks) return { k: maks - 1, f: 1, laest: maks };
  const k = Math.floor(q), f = q - k;
  return { k: k, f: f, laest: k + (f >= FASE.ribo ? 1 : 0) };
}

function tegn() {
  const t = state.trin;
  const m = nu;

  /* — DNA'et: bogstaver, farver og markering af den muterede base — */
  for (let i = 0; i < m.kodende.length; i++) {
    const b = m.kodende[i], s = m.skabelon[i];
    cKodende[i].txt.textContent = b;
    cKodende[i].rect.setAttribute("fill", BASEFARVE[b]);
    cSkabelon[i].txt.textContent = s;
    cSkabelon[i].rect.setAttribute("fill", BASEFARVE[s]);
    const mark = (state.muteret === i) ? "visible" : "hidden";
    cKodende[i].ring.setAttribute("visibility", mark);
    cSkabelon[i].ring.setAttribute("visibility", mark);

    const ariaK = "Kodende streng, base " + (i + 1) + " af 24: " + b + ". Klik for at bytte basen ud.";
    cKodende[i].g.setAttribute("aria-label", ariaK);
    cSkabelon[i].g.setAttribute("aria-label",
      "Skabelonstreng, base " + (i + 1) + " af 24: " + s + ". Klik for at bytte basen ud.");
  }

  /* — mRNA'et: kun de baser, der er nået at blive bygget. Midt i
     transkriptionen er byg en brøk: basen, polymerasen står over, er ved at
     blive sat på og falder ned på plads under skabelonstrengen. — */
  const byg = (t === 1) ? 0 : (t === 2 ? state.tProg : m.mrna.length);
  const vist = Math.floor(byg);                 // færdige baser, til instrumentet
  for (let i = 0; i < m.mrna.length; i++) {
    const b = m.mrna[i];
    const p = klem(byg - i);
    cMrna[i].txt.textContent = b;
    cMrna[i].rect.setAttribute("fill", BASEFARVE[b]);
    cMrna[i].g.setAttribute("visibility", p > 0 ? "visible" : "hidden");
    saetFlyt(cMrna[i].g, 0, -40 * (1 - ud(p)), klem(p / 0.4));
    cMrna[i].ring.setAttribute("visibility", (state.muteret === i && p >= 1) ? "visible" : "hidden");
  }
  klammer.forEach(function (kl, k) {
    /* klammerne hører til translationen — de dukker først op i cytoplasmaet */
    kl.setAttribute("visibility", (t >= 4 && 3 * k + 2 < vist) ? "visible" : "hidden");
  });
  const udY = (t >= 3 ? glat(state.udProg) : 0) * (Y_MRNA_UD - Y_MRNA);
  lagMrna.setAttribute("transform", "translate(0," + udY + ")");
  lagMrna.setAttribute("opacity", byg > 0 ? "1" : "0");
  lblMrna.setAttribute("y", Y_MRNA + 19 + udY);
  lblMrna.setAttribute("visibility",      /* skjult på vej gennem kernemembranen */
    byg > 0 && !(t === 3 && state.udProg > 0 && state.udProg < 1) ? "visible" : "hidden");
  sporKerne.setAttribute("visibility", t === 1 ? "visible" : "hidden");
  sporUd.setAttribute("visibility", t <= 2 ? "visible" : "hidden");
  sporProtein.setAttribute("visibility", t <= 3 ? "visible" : "hidden");

  /* — RNA-polymerasen: toner frem på promotoren og glider hen over genet — */
  const polySynlig = (t === 2);
  saetLag(lagPolymerase, polySynlig ? state.polyInd : 0);
  const polyX = byg < 1
    ? X0 + promBredde / 2 + (baseMidt(0) + 8 - X0 - promBredde / 2) * byg
    : baseMidt(Math.min(byg, m.mrna.length) - 1) + 8;
  if (polySynlig) polyG.setAttribute("transform", "translate(" + polyX + ",0)");
  /* Promotorens navn viger, mens polymerasens eget navn står oven i det */
  promTekst.setAttribute("visibility", polySynlig && polyX < 135 ? "hidden" : "visible");
  /* Inde i polymerasen er strengene skilt ad — så der er ingen stigetrin */
  cStiger.forEach(function (l, i) {
    const inde = polySynlig && Math.abs(baseMidt(i) - polyX) < polyBredde / 2 - 6;
    l.setAttribute("visibility", inde ? "hidden" : "visible");
  });

  /* — Ribosomet, tRNA'et og kæden. Hvert kodon er én cyklus (kodonCyklus):
     ribosomet rykker frem, det gamle tRNA slipper, et nyt kommer ind med sin
     aminosyre, og peptidbindingen knytter den til kæden. — */
  const maks = (t === 4) ? riboTrin(m) : kodonTrin(m);
  const q = (t === 4) ? state.pProg : (t === 5 ? maks : 0);
  const cyk = kodonCyklus(q, maks);
  const laest = cyk.laest;
  const aktivt = laest - 1;                     // det kodon, ribosomet læser

  /* På det sidste trin bliver ribosomet stående på stopkodonet — der er ingen
     tRNA, der passer, og det er netop derfor kæden slippes. */
  if (q <= 0) {
    /* uden startkodon står ribosomet forgæves ved genets begyndelse */
    saetLag(lagRibosom, t === 5 ? 1 : 0);
    riboG.setAttribute("transform", "translate(" + kodonMidt(0) + ",0)");
  } else if (cyk.k === 0) {
    const p = klem(cyk.f / FASE.ribo);
    saetLag(lagRibosom, p);
    riboG.setAttribute("transform", "translate(" + kodonMidt(0) + "," + (-18 * (1 - ud(p))) + ")");
  } else {
    const p = glat(klem(cyk.f / FASE.ribo));
    saetLag(lagRibosom, 1);
    riboG.setAttribute("transform",
      "translate(" + (kodonMidt(cyk.k - 1) + (kodonMidt(cyk.k) - kodonMidt(cyk.k - 1)) * p) + ",0)");
  }

  /* Højst ét tRNA ad gangen: det gamle er ude, før det nye kommer ind. */
  let trnaK = -1, dx = 0, dy = 0, trnaInd = 0;
  if (t === 4 && m.start && q > 0) {
    if (cyk.f < FASE.ribo) {
      const forrige = cyk.k - 1;
      if (forrige >= 0 && forrige !== m.stopIdx) {
        const p = klem(cyk.f / FASE.slip);
        trnaK = forrige; dx = -40 * ud(p); trnaInd = 1 - p;
      }
    } else if (cyk.k !== m.stopIdx) {
      const p = ud(klem((cyk.f - FASE.ribo) / (FASE.ind - FASE.ribo)));
      trnaK = cyk.k; dx = 55 * (1 - p); dy = 30 * (1 - p); trnaInd = klem(p / 0.5);
    }
  }
  saetLag(lagTrna, trnaInd);
  if (trnaK >= 0) {
    trnaG.setAttribute("transform", "translate(" + (kodonMidt(trnaK) + dx) + "," + dy + ")");
    const kodon = m.kodoner[trnaK];
    for (let i = 0; i < 3; i++) {
      const a = KOMPL_RNA[kodon[i]];
      cAnti[i].txt.textContent = a;
      cAnti[i].rect.setAttribute("fill", BASEFARVE[a]);
    }
    trnaG.querySelector("title").textContent =
      "tRNA med anticodon " + kodon.split("").map(function (b) { return KOMPL_RNA[b]; }).join("") +
      " og aminosyren " + kodonTilNavn(kodon);
  }

  /* — Proteinkæden — */
  for (let k = 0; k < ANTAL_KODONER; k++) {
    const p = perler[k];
    let vis = false, erStop = false, txt = "";
    let fx = 0, fy = 0, ind = 1, binding = 1;
    if (!m.start && k === 0 && t >= 4) {
      vis = true; erStop = true; txt = "INGEN START";
    } else if (m.start && k < laest) {
      vis = true;
      if (k === m.stopIdx) { erStop = true; txt = "STOP"; }
      else { txt = m.as[k]; }
      if (t === 4 && k === cyk.k && cyk.f < 1) {
        const f = cyk.f;
        if (erStop) {
          ind = klem((f - FASE.ribo) / (FASE.ind - FASE.ribo));
        } else {
          /* aminosyren sidder på tRNA'et og kommer ind sammen med det */
          fx = dx; fy = dy; ind = trnaInd;
        }
        binding = klem((f - FASE.ind) / (FASE.bind - FASE.ind));
      }
    }
    p.g.setAttribute("visibility", vis ? "visible" : "hidden");
    saetFlyt(p.g, fx, fy, ind);
    p.perle.setAttribute("visibility", vis && !erStop ? "visible" : "hidden");
    p.stop.setAttribute("visibility", erStop ? "visible" : "hidden");
    p.stop.setAttribute("width", txt === "INGEN START" ? 104 : 54);
    p.stop.setAttribute("x", kodonMidt(k) - (txt === "INGEN START" ? 19 : 27));
    p.txt.setAttribute("x", kodonMidt(k) + (txt === "INGEN START" ? 33 : 0));
    p.txt.textContent = txt;
    const aendret = vis && !erStop && ORIGINAL.as[k] !== txt;
    p.ring.setAttribute("visibility", aendret ? "visible" : "hidden");
    p.g.setAttribute("aria-label", vis ? (erStop ? txt : "Aminosyre " + kodonTilNavn(m.kodoner[k])) : "");
    if (k > 0) {
      const forbundet = m.start && k < laest && k <= (m.stopIdx < 0 ? 99 : m.stopIdx) && binding > 0;
      const linje = kaedeLinjer[k - 1];
      linje.setAttribute("visibility", forbundet ? "visible" : "hidden");
      /* peptidbindingen trækkes fra kæden hen til den nye aminosyre */
      const x1 = kodonMidt(k - 1) + 19;
      linje.setAttribute("x2", x1 + (kodonMidt(k) - 19 - x1) * glat(binding));
    }
  }

  /* På en telefon er figuren bredere end skærmen: følg det, der sker. */
  if (raf && sceneWrap.scrollWidth > sceneWrap.clientWidth + 1 && (t === 2 || t === 4)) {
    const x = (t === 2 ? polyX : kodonMidt(Math.max(0, cyk.k))) * svgEl.clientWidth / 760;
    sceneWrap.scrollLeft = x - sceneWrap.clientWidth * 0.55;
  }

  opdaterInstrumenter(vist, laest, m);
  opdaterTabelMarkering(t === 4 && aktivt >= 0 ? m.kodoner[aktivt] : null);
}

/* Trin 1-5 tegnes af tegn() ud fra SVG'en; trin 6-7 er øvelserne, som har
   deres eget DOM-baserede scene (se sektion 10). */
function tegnDispatch() {
  if (state.trin <= 5) tegn(); else tegnOev();
}

function opdaterInstrumenter(vist, laest, m) {
  $("cdGbaser").innerHTML = vist + " <small>/ 24</small>";
  $("cdGkodon").innerHTML = Math.max(0, laest) + " <small>/ 8</small>";
  const antalAs = m.start ? Math.min(m.as.length, Math.max(0, laest)) : 0;
  $("cdGas").textContent = String(antalAs);
  $("cdGgen").textContent = state.muteret < 0 ? "Uændret" : "Muteret";
}

/* ==========================================================================
   5. Trinnene
   ========================================================================== */

/* --------------------------------------------------------------------------
   Koreografi — det nye i et trin tegnes i den rækkefølge, det sker.
   saetTid(n, t) viser trin n, t sekunder inde i trinnet. Den er en ren
   funktion af (n, t) og genet: samme tal giver altid samme billede.
   t = Infinity er trinnets færdige billede. Tempo-skyderen bestemmer, hvor
   hurtigt t løber.
   -------------------------------------------------------------------------- */

const KOREO = {
  2: { start: 0.45, enhed: 0.21 },   // polymerasen toner frem, så én base ad gangen
  3: { start: 0,    enhed: 1.1 },    // mRNA'et glider ud af kernen
  4: { start: 0.5,  enhed: 0.95 }    // én cyklus pr. kodon
};

function antalEnheder(n) {
  if (n === 2) return nu.mrna.length;
  if (n === 4) return riboTrin(nu);
  return 1;
}
function koreoSlut(n) {
  const k = KOREO[n];
  return k ? k.start + antalEnheder(n) * k.enhed : 0;
}

function saetTid(n, t) {
  const k = KOREO[n];
  const x = k ? Math.min(antalEnheder(n), Math.max(0, (t - k.start) / k.enhed)) : 0;
  if (n === 2) {
    state.polyInd = klem(t / 0.35);
    state.tProg = x;
  } else if (n === 3) {
    state.udProg = x;
  } else if (n === 4) {
    state.pProg = x;
  }
  tegnDispatch();
}

/* Med reduceret bevægelse springer billedet fra hvilestilling til
   hvilestilling — én base eller ét kodon ad gangen — uden at glide. */
function hak(n, t) {
  const k = KOREO[n];
  if (t < k.start) return k.start;
  return k.start + Math.floor((t - k.start) / k.enhed) * k.enhed;
}

const REDUCER = window.matchMedia("(prefers-reduced-motion: reduce)");
let raf = 0;
function stopAfspil() { cancelAnimationFrame(raf); raf = 0; }

function afspil() {
  stopAfspil();
  const n = state.trin;
  const slut = koreoSlut(n);
  if (!slut) { saetTid(n, Infinity); return; }
  let t = 0, sidst = null;
  saetTid(n, 0);
  raf = requestAnimationFrame(function ramme(tid) {
    if (sidst !== null) t += (tid - sidst) / 1000 * state.tempo;
    sidst = tid;
    if (t >= slut) {
      raf = 0;
      saetTid(n, Infinity);
      if (n === 2) sig("Transkriptionen er færdig. mRNA'et er 24 baser langt.");
      if (n === 4) sig("Translationen er færdig. Proteinet er " + nu.as.length + " aminosyrer langt.");
      return;
    }
    saetTid(n, REDUCER.matches ? hak(n, t) : t);
    raf = requestAnimationFrame(ramme);
  });
}

function sig(txt) { $("cdStatus").textContent = txt; }

function visTrin(n) {
  const fra = state.trin;
  state.trin = Math.min(Math.max(n, 1), TRIN.length);
  const t = TRIN[state.trin - 1];

  stopAfspil();
  /* Alt før det aktuelle trin står færdigt */
  state.tProg = state.trin === 1 ? 0 : nu.mrna.length;
  state.pProg = state.trin >= 4 ? riboTrin(nu) : 0;
  state.polyInd = 1;
  state.udProg = 1;

  const tael = "Trin " + state.trin + " af " + TRIN.length;
  $("cdTitel").textContent = state.trin + ". " + t.overskrift;
  $("cdKort").textContent = t.kort;
  $("cdTekst").innerHTML = t.tekst;

  const pas = $("cdPasPaa");
  pas.hidden = !t.pasPaa;
  $("cdPasPaaTekst").innerHTML = t.pasPaa || "";

  $("cdStopOpTekst").innerHTML = t.stopOp;
  $("cdStopOp").open = false;

  $("cdMut").hidden = state.trin !== 5;
  if (state.trin === 5) tegnMutation();

  /* Trin 6-7 er øvelser med deres eget scene: DOM-bygget, ikke SVG'en ovenfor. */
  const erOev = state.trin >= 6;
  sceneWrap.hidden = erOev;
  $("cdOevWrap").hidden = !erOev;
  $("cdKnobs").hidden = !KOREO[state.trin];
  $("cdNulstilGen").hidden = erOev || state.muteret < 0;
  if (erOev) {
    $("ovMrnaPanel").hidden = state.trin !== 6;
    $("ovProteinPanel").hidden = state.trin !== 7;
  }
  $("cdBund").hidden = erOev;      /* øvelserne har deres egen statuslinje */

  $("cdAfspil").disabled = !KOREO[state.trin];

  $("cdForrige").disabled = state.trin === 1;
  const naeste = $("cdNaeste");
  naeste.disabled = state.trin === TRIN.length;
  naeste.textContent = state.trin === 4 ? "Proteinet ▶" : (state.trin === 6 ? "Byg protein ▶" : "Næste ▶");

  Array.prototype.forEach.call($("cdPrikker").children, function (b, i) {
    b.setAttribute("aria-current", i + 1 === state.trin ? "true" : "false");
  });

  lukBasemenu();
  $("cdSideRul").scrollTop = 0;
  tilpasForklaring();

  /* Ét trin frem tegnes i årsagsrækkefølge; alle andre spring — og
     reduceret bevægelse — viser trinnet færdigt med det samme. */
  if (state.trin === fra + 1 && !REDUCER.matches) afspil(); else tegnDispatch();

  sig(tael + ": " + t.overskrift + ". " + t.kort);
  if (location.hash !== "#trin=" + state.trin) {
    history.replaceState(null, "", "#trin=" + state.trin);
  }
}

/* «Pas på» står åben, når der er plads til den; ellers er den foldet sammen,
   så trinnets tekst kan læses uden at rulle. */
function tilpasForklaring() {
  const pas = $("cdPasPaa"), rul = $("cdSideRul");
  if (pas.hidden) return;
  pas.open = true;
  if (rul.scrollHeight > rul.clientHeight + 1) pas.open = false;
}

/* ==========================================================================
   6. Mutationen
   ========================================================================== */

function chip(txt, klasse) {
  const s = document.createElement("span");
  s.className = "chip" + (klasse ? " " + klasse : "");
  s.textContent = txt;
  return s;
}

function fyldRaekke(el, navn, m, sammenlign) {
  el.innerHTML = "";
  const n = document.createElement("span");
  n.className = "mut-navn";
  n.textContent = navn;
  el.appendChild(n);

  if (!m.start) {
    el.appendChild(chip("Intet protein", "er-stop"));
    return;
  }
  for (let i = 0; i < m.as.length; i++) {
    const anderledes = sammenlign && sammenlign.as[i] !== m.as[i];
    el.appendChild(chip(m.as[i], anderledes ? "er-aendret" : ""));
  }
  if (m.stopIdx >= 0) el.appendChild(chip("STOP", "er-stop"));
  else el.appendChild(chip("…", "er-vaek"));
}

function tegnMutation() {
  const m = nu;
  fyldRaekke($("cdFoer"), "Før", ORIGINAL, null);

  const efter = $("cdEfter");
  const dom = $("cdDom");

  if (state.muteret < 0) {
    efter.classList.add("er-tom");
    efter.innerHTML = "<span class='mut-navn'>Efter</span>";
    $("cdHvor").textContent = "";
    dom.innerHTML = "<b>Klik på en base i DNA'et</b> og byt den ud. Hele kæden regnes igennem igen, " +
                    "og her kan du sammenligne.";
    return;
  }
  efter.classList.remove("er-tom");
  fyldRaekke(efter, "Efter", m, ORIGINAL);

  const pos = state.muteret;
  const hvor = "Base " + (pos + 1) + " · kodon " + (Math.floor(pos / 3) + 1) + " · " +
               ORIGINAL.kodende[pos] + " → " + m.kodende[pos];
  $("cdHvor").textContent = hvor;

  let stempel, farve, forklaring;
  if (!m.start) {
    stempel = "Intet protein"; farve = "#FFD9C9";
    forklaring = "Startkodonet er ødelagt. Ribosomet kan ikke sætte sig.";
  } else if (m.stopIdx < 0) {
    stempel = "Stop væk"; farve = "#FFD9C9";
    forklaring = "Ribosomet kører videre ud over genet og laver et for langt protein.";
  } else if (m.as.length < ORIGINAL.as.length) {
    stempel = "Nonsens"; farve = "#FFD9C9";
    forklaring = "Nyt stopkodon midt i genet: kæden slutter efter " + m.as.length +
                 " i stedet for " + ORIGINAL.as.length + " aminosyrer.";
  } else if (m.as.join("-") === ORIGINAL.as.join("-")) {
    stempel = "Stille"; farve = "#D6EFC4";
    forklaring = "Proteinet er det samme — flere kodoner betyder den samme aminosyre.";
  } else {
    let i = 0; while (ORIGINAL.as[i] === m.as[i]) i++;
    stempel = "Ændret aminosyre"; farve = "#FFB300";
    forklaring = "Nr. " + (i + 1) + " er nu " + kodonTilNavn(m.kodoner[i]) + " i stedet for " +
                 kodonTilNavn(ORIGINAL.kodoner[i]) + ".";
  }
  dom.innerHTML = "<span class='stempel' style='--dom:" + farve + "'>" + stempel + "</span>" + forklaring;
  sig(hvor + ". " + stempel + ". " + forklaring);
}

function saetBase(i, ny) {
  state.kodende[i] = ny;
  state.muteret = (state.kodende.join("") === GEN_START) ? -1 : i;
  nu = afled(state.kodende);
  $("cdNulstilGen").hidden = state.muteret < 0;

  /* Kæden regnes forfra med det nye gen, og resultatet vises med det samme —
     også hvis trinnet var ved at blive tegnet. */
  stopAfspil();
  state.polyInd = 1; state.udProg = 1;
  state.tProg = state.trin === 1 ? 0 : nu.mrna.length;
  state.pProg = state.trin >= 4 ? riboTrin(nu) : 0;
  if (state.trin === 5) tegnMutation();
  tegn();
}

function nulstilGen() {
  state.kodende = GEN_START.split("");
  state.muteret = -1;
  nu = afled(state.kodende);
  $("cdNulstilGen").hidden = true;
  stopAfspil();
  state.polyInd = 1; state.udProg = 1;
  state.tProg = state.trin === 1 ? 0 : nu.mrna.length;
  state.pProg = state.trin >= 4 ? riboTrin(nu) : 0;
  if (state.trin === 5) tegnMutation();
  tegn();
  sig("Genet er sat tilbage til udgangspunktet.");
}

/* ── Basemenuen: de tre andre baser ── */
const stage = document.querySelector(".stage");
let basemenu = null;

function lukBasemenu() {
  if (basemenu) { basemenu.remove(); basemenu = null; }
}

function aabnBasemenu(i, kilde, erSkabelon) {
  lukBasemenu();
  const nuvaerende = erSkabelon ? nu.skabelon[i] : nu.kodende[i];

  const boks = document.createElement("div");
  boks.className = "basemenu";
  boks.setAttribute("role", "group");
  boks.setAttribute("aria-label", "Byt base " + (i + 1) + " ud");
  const p = document.createElement("p");
  p.textContent = "Base " + (i + 1) + ": " + nuvaerende + " →";
  boks.appendChild(p);
  const raekke = document.createElement("div");
  raekke.className = "basemenu-knapper";
  boks.appendChild(raekke);

  ["A", "T", "G", "C"].forEach(function (b) {
    if (b === nuvaerende) return;
    const k = document.createElement("button");
    k.type = "button";
    k.textContent = b;
    k.style.setProperty("--bf", BASEFARVE[b]);
    k.setAttribute("aria-label", "Byt til " + b);
    k.addEventListener("click", function () {
      /* Klikker man på skabelonstrengen, er det den base, der sættes —
         den kodende bliver så dens modpart. Basepar ændres altid parvis. */
      saetBase(i, erSkabelon ? KOMPL_DNA[b] : b);
      lukBasemenu();
      kilde.focus();
    });
    raekke.appendChild(k);
  });

  stage.appendChild(boks);
  positionerBasemenu(boks, kilde);
  basemenu = boks;
  raekke.firstChild.focus();
}

/* Genbruges af øvelsestrinnenes egne popup-menuer (trin 6-7). Boksen er
   allerede sat ind i DOM'en (men usynligt placeret), så offsetWidth kan
   måles — nødvendigt fordi trin 6-7's bokse med tre bogstaver eller hele
   aminosyrenavne er bredere end den oprindelige ét-bogstavs basemenu, og
   .rig klipper alt, der stikker uden for panelet. */
function positionerBasemenu(boks, kilde) {
  const r = kilde.getBoundingClientRect(), s = stage.getBoundingClientRect();
  const halvBredde = boks.offsetWidth / 2 + 4;
  let venstre = r.left - s.left + r.width / 2;
  venstre = Math.max(halvBredde, Math.min(s.width - halvBredde, venstre));
  boks.style.left = venstre + "px";
  /* Under kilden, men over den, hvis den ellers ville blive klippet */
  const under = r.bottom - s.top + 8;
  boks.style.top = (under + boks.offsetHeight + 6 > s.height
    ? r.top - s.top - boks.offsetHeight - 8 : under) + "px";
}

function gorKlikbar(celler, erSkabelon) {
  celler.forEach(function (c, i) {
    c.g.setAttribute("tabindex", "0");
    c.g.setAttribute("role", "button");
    c.g.addEventListener("click", function () { aabnBasemenu(i, c.g, erSkabelon); });
    c.g.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); aabnBasemenu(i, c.g, erSkabelon); }
    });
  });
}
gorKlikbar(cKodende, false);
gorKlikbar(cSkabelon, true);

document.addEventListener("click", function (e) {
  if (basemenu && !basemenu.contains(e.target) &&
      !(e.target.closest && e.target.closest(".cd-klik, .ov-slot, .ov-kodon-grp"))) lukBasemenu();
});

/* ==========================================================================
   7. Kodontabellen
   ========================================================================== */

(function bygKodontabel() {
  const tabel = document.createElement("table");
  const thead = document.createElement("thead");
  const hr = document.createElement("tr");
  hr.innerHTML = "<th>1.</th>" + BASE_ORDEN.split("").map(function (b) {
    return "<th>" + b + "</th>";
  }).join("") + "<th>3.</th>";
  thead.appendChild(hr);
  tabel.appendChild(thead);

  const tbody = document.createElement("tbody");
  BASE_ORDEN.split("").forEach(function (b1) {
    BASE_ORDEN.split("").forEach(function (b3, j) {
      const tr = document.createElement("tr");
      if (j === 0) {
        const td = document.createElement("td");
        td.className = "kt-b1"; td.rowSpan = 4; td.textContent = b1;
        tr.appendChild(td);
      }
      BASE_ORDEN.split("").forEach(function (b2) {
        const kodon = b1 + b2 + b3;
        const bogstav = kodonTilBogstav(kodon);
        const td = document.createElement("td");
        const s = document.createElement("span");
        s.className = "kt-c" + (kodon === "AUG" ? " er-start" : (bogstav === "*" ? " er-stop" : ""));
        s.id = "kt-" + kodon;
        s.innerHTML = "<b>" + kodon + "</b> <i>" + AMINOSYRER[bogstav][0] + "</i>";
        td.appendChild(s);
        tr.appendChild(td);
      });
      const td3 = document.createElement("td");
      td3.className = "kt-b3"; td3.textContent = b3;
      tr.appendChild(td3);
      tbody.appendChild(tr);
    });
  });
  tabel.appendChild(tbody);
  $("cdTabelKrop").appendChild(tabel);
})();

let markeret = null;
function opdaterTabelMarkering(kodon) {
  if (markeret) { markeret.classList.remove("er-nu"); markeret = null; }
  if (!kodon) return;
  const el = $("kt-" + kodon);
  if (el) { el.classList.add("er-nu"); markeret = el; }
}

function saetTabel(aaben) {
  $("cdTabel").hidden = !aaben;
  $("cdTabelKnap").setAttribute("aria-expanded", aaben ? "true" : "false");
  $("cdTabelKnap").setAttribute("aria-pressed", aaben ? "true" : "false");
}
$("cdTabelKnap").addEventListener("click", function () { saetTabel($("cdTabel").hidden); });
$("cdTabelLuk").addEventListener("click", function () { saetTabel(false); $("cdTabelKnap").focus(); });

/* ==========================================================================
   10. Øvelsestrin (6-7): eleven bygger selv mRNA og protein
   Bruger et andet, opdigtet gen end trin 1-5, så øvelsen ikke kan løses ved
   at huske svarene fra de forrige trin. Samme længde (24 baser/8 kodoner),
   så resten af sidens instrumenter og målingslogik kan genbruges.
   ========================================================================== */

const OEV_GEN = "ATGCCATTCAGTGGAAACTGTTAA";
const oevSkabelon = OEV_GEN.split("").map(function (b) { return KOMPL_DNA[b]; });
const oevMrnaFacit = OEV_GEN.split("").map(function (b) { return b === "T" ? "U" : b; });
const oevKodonerFacit = [];
for (let i = 0; i < oevMrnaFacit.length; i += 3) oevKodonerFacit.push(oevMrnaFacit.slice(i, i + 3).join(""));
const oevAsFacit = oevKodonerFacit.map(function (k) { return kodonTilBogstav(k) === "*" ? null : kodonTilKort(k); });
const oevStopIdx = oevKodonerFacit.findIndex(function (k) { return kodonTilBogstav(k) === "*"; });

/* En skabelonbase parrer med sin RNA-modpart efter samme regel som DNA — men
   T-parringen giver U i RNA. */
function skabelonTilMrnaBase(b) { const k = KOMPL_DNA[b]; return k === "T" ? "U" : k; }

const ovState = {
  mrna: new Array(OEV_GEN.length).fill(null),  // eleven udfylder denne, plads for plads
  cursor: 0,                                    // næste tomme mRNA-plads
  fejlMrna: 0,
  kodonCursor: 0,                               // næste kodon der skal oversættes
  proteinKaede: [],                             // eleven valgte aminosyrer, kort kode
  fejlProtein: 0,
  tilstand: "trna"                              // "trna" eller "aminosyre" — hvad svarknapperne viser
};

function bland(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
/* Fire svarmuligheder: den rigtige plus tre tilfældige fra puljen, blandet. */
function fireValgmuligheder(korrekt, pulje) {
  const distraktorer = bland(pulje.filter(function (x) { return x !== korrekt; })).slice(0, 3);
  return bland([korrekt].concat(distraktorer));
}

/* ── DOM-scenen: to statiske DNA-rækker, mRNA-pladser man selv udfylder,
   en kodon-grupperet mRNA-visning til protein-øvelsen, og selve kæden ── */
function lavOvCelle(forael) {
  const c = document.createElement("div");
  c.className = "ov-cell";
  forael.appendChild(c);
  return c;
}

const ovKodendeCeller = OEV_GEN.split("").map(function () { return lavOvCelle($("ovKodende")); });
const ovSkabelonCeller = OEV_GEN.split("").map(function () { return lavOvCelle($("ovSkabelon")); });

const ovMrnaCeller = OEV_GEN.split("").map(function () {
  const c = lavOvCelle($("ovMrna"));
  c.classList.add("ov-slot");
  c.setAttribute("role", "button");
  return c;
});
ovMrnaCeller.forEach(function (c, i) {
  c.addEventListener("click", function () { if (i === ovState.cursor) aabnOevBaseMenu(i, c); });
  c.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && i === ovState.cursor) { e.preventDefault(); aabnOevBaseMenu(i, c); }
  });
});

const ovMrnaVisGrupper = [];
for (let k = 0; k < oevKodonerFacit.length; k++) {
  const g = document.createElement("div");
  g.className = "ov-kodon-grp";
  g.setAttribute("role", "button");
  g.setAttribute("aria-label", "Kodon " + (k + 1) + " af " + oevKodonerFacit.length + ": " + oevKodonerFacit[k]);
  for (let j = 0; j < 3; j++) {
    const b = oevMrnaFacit[3 * k + j];
    const c = lavOvCelle(g);
    c.textContent = b;
    c.style.background = BASEFARVE[b];
  }
  $("ovMrnaVis").appendChild(g);
  ovMrnaVisGrupper.push(g);
}
ovMrnaVisGrupper.forEach(function (g, k) {
  g.addEventListener("click", function () { if (k === ovState.kodonCursor) aabnOevKodonMenu(k, g); });
  g.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && k === ovState.kodonCursor) { e.preventDefault(); aabnOevKodonMenu(k, g); }
  });
});

function tegnOev() {
  if (state.trin === 6) tegnOevMrna();
  else if (state.trin === 7) tegnOevProtein();
}

function tegnOevMrna() {
  ovKodendeCeller.forEach(function (c, i) {
    c.textContent = OEV_GEN[i];
    c.style.background = BASEFARVE[OEV_GEN[i]];
    c.setAttribute("aria-label", "Kodende streng, base " + (i + 1) + " af " + OEV_GEN.length + ": " + OEV_GEN[i]);
  });
  ovSkabelonCeller.forEach(function (c, i) {
    c.textContent = oevSkabelon[i];
    c.style.background = BASEFARVE[oevSkabelon[i]];
    c.setAttribute("aria-label", "Skabelonstreng, base " + (i + 1) + " af " + OEV_GEN.length + ": " + oevSkabelon[i]);
  });
  ovMrnaCeller.forEach(function (c, i) {
    const udfyldt = ovState.mrna[i] !== null;
    c.classList.toggle("er-tom", !udfyldt);
    c.classList.toggle("er-aktiv", i === ovState.cursor);
    c.tabIndex = i === ovState.cursor ? 0 : -1;
    c.setAttribute("aria-disabled", i === ovState.cursor ? "false" : "true");
    c.textContent = udfyldt ? ovState.mrna[i] : "";
    c.style.background = udfyldt ? BASEFARVE[ovState.mrna[i]] : "#fff";
    c.setAttribute("aria-label", "mRNA plads " + (i + 1) + " af " + OEV_GEN.length + ": " +
      (udfyldt ? ovState.mrna[i] : (i === ovState.cursor ? "tom, klik for at vælge base" : "tom")));
  });
  const faerdig = ovState.cursor >= OEV_GEN.length;
  $("ovMrnaStatus").textContent = faerdig
    ? "mRNA'et er færdigt: alle " + OEV_GEN.length + " baser er sat rigtigt. Du kan nu gå videre."
    : "Plads " + (ovState.cursor + 1) + " af " + OEV_GEN.length + " · " + ovState.fejlMrna + " forkerte forsøg";
  $("cdNaeste").disabled = !faerdig;
}

/* En aminosyre lige under sit eget kodon */
function lavPerle(forael, txt, erStop) {
  const kol = document.createElement("div");
  kol.className = "ov-kol";
  const b = document.createElement("span");
  b.className = "ov-perle" + (erStop ? " er-stop" : "");
  b.textContent = txt;
  kol.appendChild(b);
  forael.appendChild(kol);
}

function tegnOevProtein() {
  ovMrnaVisGrupper.forEach(function (g, k) {
    g.classList.toggle("er-aktiv-kodon", k === ovState.kodonCursor);
    g.tabIndex = k === ovState.kodonCursor ? 0 : -1;
    g.setAttribute("aria-disabled", k === ovState.kodonCursor ? "false" : "true");
    g.setAttribute("aria-label", "Kodon " + (k + 1) + " af " + oevKodonerFacit.length + ": " + oevKodonerFacit[k] +
      (k === ovState.kodonCursor ? ", klik for at vælge svar" : (k < ovState.kodonCursor ? ", allerede oversat" : "")));
  });

  const proteinEl = $("ovProtein");
  proteinEl.innerHTML = "";
  for (let k = 0; k < ovState.proteinKaede.length; k++) {
    lavPerle(proteinEl, ovState.proteinKaede[k]);
  }
  const faerdig = ovState.kodonCursor > oevStopIdx;
  if (faerdig) {
    lavPerle(proteinEl, "STOP", true);
  }
  $("ovProteinStatus").textContent = faerdig
    ? "Proteinet er færdigt: " + ovState.proteinKaede.length + " aminosyrer, afsluttet med stopkodon."
    : "Kodon " + (ovState.kodonCursor + 1) + " af " + oevKodonerFacit.length + " · " + ovState.fejlProtein + " forkerte forsøg";
  opdaterTabelMarkering(!faerdig ? oevKodonerFacit[ovState.kodonCursor] : null);
}

/* ── mRNA-øvelsens svarmenu: alle fire baser, ingen distraktorpulje ── */
function aabnOevBaseMenu(i, kilde) {
  lukBasemenu();
  const boks = document.createElement("div");
  boks.className = "basemenu";
  boks.setAttribute("role", "group");
  boks.setAttribute("aria-label", "Vælg base til mRNA-plads " + (i + 1));
  const p = document.createElement("p");
  p.textContent = "Plads " + (i + 1) + " · vælg base";
  boks.appendChild(p);
  const raekke = document.createElement("div");
  raekke.className = "basemenu-knapper";
  boks.appendChild(raekke);

  ["A", "U", "G", "C"].forEach(function (b) {
    const knap = document.createElement("button");
    knap.type = "button";
    knap.textContent = b;
    knap.style.setProperty("--bf", BASEFARVE[b]);
    knap.setAttribute("aria-label", "Vælg " + b);
    knap.addEventListener("click", function () { ovVaelgBase(i, b, knap); });
    raekke.appendChild(knap);
  });

  stage.appendChild(boks);
  positionerBasemenu(boks, kilde);
  basemenu = boks;
  raekke.firstChild.focus();
}

function ovVaelgBase(i, valgt, knap) {
  const korrekt = skabelonTilMrnaBase(oevSkabelon[i]);
  if (valgt === korrekt) {
    ovState.mrna[i] = valgt;
    ovState.cursor++;
    lukBasemenu();
    tegnOevMrna();
    (ovMrnaCeller[ovState.cursor] || $("cdNaeste")).focus();
    sig("Rigtigt. Plads " + (i + 1) + " er " + valgt + ".");
  } else {
    ovState.fejlMrna++;
    knap.classList.add("er-forkert");
    setTimeout(function () { knap.classList.remove("er-forkert"); }, 500);
    sig("Forkert. Prøv igen.");
    tegnOevMrna();
  }
}

/* Tastaturgenvej til mRNA-øvelsen: A/U/G/C vælger direkte for den aktive
   plads, uden at man først skal klikke pladsen åben med musen. Åbner
   menuen, hvis den ikke allerede er det, og genbruger så den rigtige knap —
   det giver samme visuelle feedback (rystet knap ved forkert svar) som et museklik. */
function ovVaelgBaseTastatur(bogstav) {
  if (ovState.cursor >= OEV_GEN.length) return;
  const i = ovState.cursor;
  if (!basemenu) aabnOevBaseMenu(i, ovMrnaCeller[i]);
  const knap = Array.prototype.filter.call(
    document.querySelectorAll(".basemenu-knapper button"),
    function (k) { return k.textContent.trim() === bogstav; }
  )[0];
  if (knap) knap.click();
}

/* ── Protein-øvelsens svarmenu: tRNA-anticodon eller aminosyre, alt efter tilstand ── */
function aabnOevKodonMenu(k, kilde) {
  lukBasemenu();
  if (k === oevStopIdx) { aabnOevStopMenu(kilde); return; }

  const kodon = oevKodonerFacit[k];
  const boks = document.createElement("div");
  boks.className = "basemenu";
  boks.setAttribute("role", "group");
  boks.setAttribute("aria-label", "Vælg svar til kodon " + (k + 1));
  const p = document.createElement("p");
  p.textContent = "Kodon " + (k + 1) + " · vælg " + (ovState.tilstand === "trna" ? "tRNA" : "aminosyre");
  boks.appendChild(p);
  const raekke = document.createElement("div");
  raekke.className = "basemenu-knapper";
  boks.appendChild(raekke);

  let valgmuligheder;
  if (ovState.tilstand === "trna") {
    const korrekt = kodon.split("").map(function (b) { return KOMPL_RNA[b]; }).join("");
    const pulje = oevKodonerFacit
      .map(function (kk, i) {
        return (i === k || i === oevStopIdx) ? null : kk.split("").map(function (b) { return KOMPL_RNA[b]; }).join("");
      })
      .filter(function (x) { return x !== null; });
    valgmuligheder = fireValgmuligheder(korrekt, pulje);
  } else {
    const korrekt = kodonTilKort(kodon);
    const pulje = oevAsFacit.filter(function (a, i) { return a !== null && i !== k; });
    valgmuligheder = fireValgmuligheder(korrekt, pulje);
  }
  valgmuligheder.forEach(function (v) {
    const knap = document.createElement("button");
    knap.type = "button";
    knap.className = "bred";
    knap.textContent = v;
    knap.addEventListener("click", function () { ovSvarProtein(k, v, knap); });
    raekke.appendChild(knap);
  });

  stage.appendChild(boks);
  positionerBasemenu(boks, kilde);
  basemenu = boks;
  raekke.firstChild.focus();
}

function aabnOevStopMenu(kilde) {
  const boks = document.createElement("div");
  boks.className = "basemenu";
  boks.setAttribute("role", "group");
  boks.setAttribute("aria-label", "Stopkodon");
  const p = document.createElement("p");
  p.textContent = "Intet tRNA passer til " + oevKodonerFacit[oevStopIdx];
  boks.appendChild(p);
  const raekke = document.createElement("div");
  raekke.className = "basemenu-knapper";
  const knap = document.createElement("button");
  knap.type = "button";
  knap.className = "bred";
  knap.textContent = "Afslut proteinet";
  knap.addEventListener("click", function () {
    ovState.kodonCursor = oevStopIdx + 1;
    lukBasemenu();
    tegnOevProtein();
    $("ovProteinNulstil").focus();
    sig("Proteinet er færdigt: " + ovState.proteinKaede.length + " aminosyrer.");
  });
  raekke.appendChild(knap);
  boks.appendChild(raekke);
  stage.appendChild(boks);
  positionerBasemenu(boks, kilde);
  basemenu = boks;
  knap.focus();
}

function ovSvarProtein(k, valgt, knap) {
  const kodon = oevKodonerFacit[k];
  const korrekt = ovState.tilstand === "trna"
    ? kodon.split("").map(function (b) { return KOMPL_RNA[b]; }).join("")
    : kodonTilKort(kodon);
  if (valgt === korrekt) {
    ovState.proteinKaede.push(oevAsFacit[k]);
    ovState.kodonCursor = k + 1;
    lukBasemenu();
    tegnOevProtein();
    ovMrnaVisGrupper[ovState.kodonCursor].focus();
    sig("Rigtigt. " + kodonTilNavn(kodon) + " er sat på kæden.");
  } else {
    ovState.fejlProtein++;
    knap.classList.add("er-forkert");
    setTimeout(function () { knap.classList.remove("er-forkert"); }, 500);
    sig("Forkert. Prøv igen.");
    tegnOevProtein();
  }
}

function ovNulstilMrna() {
  ovState.mrna = new Array(OEV_GEN.length).fill(null);
  ovState.cursor = 0;
  ovState.fejlMrna = 0;
  lukBasemenu();
  tegnOevMrna();
  sig("mRNA-øvelsen er startet forfra.");
}
function ovNulstilProtein() {
  ovState.kodonCursor = 0;
  ovState.proteinKaede = [];
  ovState.fejlProtein = 0;
  lukBasemenu();
  tegnOevProtein();
  sig("Protein-øvelsen er startet forfra.");
}
$("ovMrnaNulstil").addEventListener("click", ovNulstilMrna);
$("ovProteinNulstil").addEventListener("click", ovNulstilProtein);
$("ovSkiftTilstand").addEventListener("click", function () {
  ovState.tilstand = ovState.tilstand === "trna" ? "aminosyre" : "trna";
  $("ovSkiftTilstand").textContent = ovState.tilstand === "trna"
    ? "Svar med aminosyre i stedet" : "Svar med tRNA i stedet";
  lukBasemenu();
});

/* ==========================================================================
   8. Betjening
   ========================================================================== */

const prikker = $("cdPrikker");
TRIN.forEach(function (t, i) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = String(i + 1);
  b.setAttribute("aria-label", "Trin " + (i + 1) + ": " + t.overskrift);
  b.addEventListener("click", function () { visTrin(i + 1); });
  prikker.appendChild(b);
});

/* På en telefon ligger knapperne under figuren: hent figuren frem igen */
function bladr(n) {
  visTrin(n);
  if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView();
}
$("cdForrige").addEventListener("click", function () { bladr(state.trin - 1); });
$("cdNaeste").addEventListener("click", function () { bladr(state.trin + 1); });
$("cdAfspil").addEventListener("click", function () { afspil(); });
$("cdNulstilGen").addEventListener("click", nulstilGen);

const tempo = $("cdTempo");
tempo.addEventListener("input", function () {
  state.tempo = parseFloat(tempo.value);
  $("cdTempoUd").textContent = state.tempo.toFixed(1).replace(".", ",") + "×";
});

/* Tastatur: piletaster, mellemrum, Home/End. Springes over, når fokus står i
   en knap eller et felt, der selv bruger tasten. */
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") { lukBasemenu(); saetTabel(false); return; }

  /* Trin 6: A/U/G/C vælger direkte den aktive mRNA-plads, ud over museklik. */
  if (state.trin === 6 && !e.ctrlKey && !e.metaKey && !e.altKey &&
      !(e.target.closest && e.target.closest("dialog, summary, input, textarea, select")) &&
      /^[augcAUGC]$/.test(e.key)) {
    e.preventDefault();
    ovVaelgBaseTastatur(e.key.toUpperCase());
    return;
  }

  if (e.target.closest &&
      e.target.closest("dialog, summary, input, textarea, select, .basemenu, .cd-klik, .ov-slot, .ov-kodon-grp")) return;
  if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
    if (e.target.tagName === "BUTTON" && e.key === " ") return;
    e.preventDefault(); visTrin(state.trin + 1);
  } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
    e.preventDefault(); visTrin(state.trin - 1);
  } else if (e.key === "Home") {
    e.preventDefault(); visTrin(1);
  } else if (e.key === "End") {
    e.preventDefault(); visTrin(TRIN.length);
  }
});

const projektor = $("cdProjektor");
projektor.addEventListener("click", function () {
  const til = document.body.getAttribute("data-projektor") !== "1";
  document.body.setAttribute("data-projektor", til ? "1" : "0");
  projektor.setAttribute("aria-pressed", til ? "true" : "false");
  tilpasForklaring();
});

const dialog = $("cdDialog");
$("cdOm").addEventListener("click", function () {
  $("cdDialogKrop").innerHTML = OM_TEKST;
  if (typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", "");
  dialog.scrollTop = 0;             /* fokus på Luk ruller ellers teksten væk */
});
$("cdDialogLuk").addEventListener("click", function () {
  if (typeof dialog.close === "function") dialog.close(); else dialog.removeAttribute("open");
});

/* ==========================================================================
   9. Start — ?trin=4 eller #trin=4 kan deles direkte
   ========================================================================== */

function startTrin() {
  const m = /trin=(\d+)/.exec(location.hash) || /trin=(\d+)/.exec(location.search);
  return m ? parseInt(m[1], 10) : 1;
}
if (/mode=teach|projektor=1/.test(location.search)) {
  document.body.setAttribute("data-projektor", "1");
  projektor.setAttribute("aria-pressed", "true");
}

visTrin(startTrin());

/* Skrifterne hentes udefra: er de ikke nået frem ved første optegning, er
   linjerne brudt anderledes, end de bliver bagefter — så se efter en gang til. */
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(tilpasForklaring);
}

let maaleTid;
window.addEventListener("resize", function () {
  clearTimeout(maaleTid);
  maaleTid = setTimeout(tilpasForklaring, 160);
  lukBasemenu();
});

window.addEventListener("hashchange", function () {
  const n = startTrin();
  if (n !== state.trin) visTrin(n);
});

})();
