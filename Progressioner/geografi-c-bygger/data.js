// Datagrundlag for Geografi C-byggeren (naturgeografi C, stx).
//
// Kilder:
//  - Læreplan: Naturgeografi C – stx, august 2024 (kernestoffet ordret, §2.2).
//  - Vejledning til naturgeografi B/C, stx, juni 2024 (75 timer, 3–5 temaer,
//    120–200 sider, kernestoffet er rammen om temaerne, s. 6 og 10–11).
//  - Progressioner/3_samlet-progression-just-in-time.md (rækkefølge, fysik).
//  - Naturgeografi C, Praxis (Nørrekjær, Vinther, Ladegaard-Pedersen), efter
//    læreplanen 2017. Sidetal fra indholdsfortegnelsen; et afsnit løber til
//    siden før det næste.
//  - Naturgeografi – vores verden, Geografforlaget 2011 (efter læreplanen
//    fra 2010). Sidetal fra indholdsfortegnelsen.
//
// Rækkefølgen af UNDEREMNER er den faglige progression: et underemne står
// efter dem, det bygger på. Byggeren sorterer altid inden for et tema efter
// denne rækkefølge.
//
// Felter på et underemne:
//   k       kernestof, underemnet kan bære alene (hovedfokus). Kernestofpunkterne
//           er sammensatte; et underemne, der kun rører en del af punktet, står i ks
//   ks      kernestof, underemnet berører (tæller ikke som dækning alene)
//   kraever underemner, der SKAL komme før (ellers mister forklaringen fodfæste)
//   godt    underemner, der gør det lettere, men ikke er nødvendige
//   fysik   fysikklodser, underemnet bruger; byggeren indfører en klods i det
//           første valgte underemne, der bruger den (just in time)
//   mod     skønnet antal moduler á 95 min, inkl. forsøg
//   ngc/vv  sideintervaller i de to bøger
//   empiri  [titel, type, adresse?]: type er lab, felt, data eller akt
//           (akt er en aktivitet, der ikke er empiri)
//   loesning  underemnet kan bære et løsningsorienteret forløb (lp. 3.2)

export const KERNESTOF = [
  { id: 'K1', omr: 'A', kort: 'Jordens udvikling og pladetektonik', tekst: 'Jordens udvikling, herunder den pladetektoniske model, jordskælv og vulkaner' },
  { id: 'K2', omr: 'A', kort: 'Geologiske kredsløb og ressourcer', tekst: 'Geologiske processer og kredsløb og menneskers anvendelse af ressourcer' },
  { id: 'K3', omr: 'A', kort: 'Kulstofkredsløbet', tekst: 'Det globale kulstofkredsløb i geofaglige sammenhænge' },
  { id: 'K4', omr: 'A', kort: 'Landskaber', tekst: 'Natur- og menneskeskabte landskabers dannelse, udvikling og betydning for produktion og samfund' },
  { id: 'K5', omr: 'B', kort: 'Vindsystem, klimazoner og plantebælter', tekst: 'Det globale vindsystem og klimasystemet herunder klimazoner og plantebælter' },
  { id: 'K6', omr: 'B', kort: 'Vandets kredsløb og grundvand', tekst: 'Vandets kredsløb, herunder grundvandsdannelse samt udnyttelse af vandressourcer' },
  { id: 'K7', omr: 'B', kort: 'Klima, produktion og livsvilkår', tekst: 'Klimaets betydning for produktion og menneskers grundlæggende livsvilkår' },
  { id: 'K8', omr: 'B', kort: 'Klimaændringer', tekst: 'Klimaændringer og samfundsudviklingens klimapåvirkning' },
  { id: 'K9', omr: 'C', kort: 'Bæredygtig udvikling', tekst: 'Bæredygtig udvikling under forskellige natur- og samfundsforhold, herunder forbrugs- og produktionsmønstre' },
  { id: 'K10', omr: 'C', kort: 'Teknologiudvikling', tekst: 'Teknologiudvikling under forskellige natur- og samfundsforhold' },
  { id: 'K11', omr: 'C', kort: 'Energiressourcer', tekst: 'Jordens energiressourcer herunder energistrømme, energiteknologier og energiforbrug' },
  { id: 'K12', omr: 'C', kort: 'FN’s verdensmål', tekst: 'FN’s Verdensmål for bæredygtig udvikling' },
];

export const OMRAADER = {
  '0': 'Fagets metoder',
  A: 'Jordens og landskabernes processer',
  B: 'Klima og vejrs betydning for menneskets livsvilkår',
  C: 'Innovation, bæredygtighed og ressourceforvaltning',
};

// Fysikklodser. Rækkefølgen følger, hvornår de bruges i den fulde progression.
export const FYSIK = [
  { id: 'faseskift', navn: 'Faseskift', forkl: 'Vand udvider sig, når det fryser; fordampning og kondensation.' },
  { id: 'erosion', navn: 'Erosion og aflejring', forkl: 'Tyngdekraft, strømmende vand og is eroderer, transporterer og sorterer materiale.' },
  { id: 'partikel', navn: 'Partikelmodel', forkl: 'Temperatur er partiklernes bevægelse.' },
  { id: 'udvidelse', navn: 'Udvidelse ved opvarmning', forkl: 'Varmt stof fylder mere og bliver mindre tæt.' },
  { id: 'densitet', navn: 'Densitet og opdrift', forkl: 'Det tætteste lægger sig nederst; det lette stiger.' },
  { id: 'konvektion', navn: 'Konvektion', forkl: 'Densitetsforskelle sætter en cirkulation i gang.' },
  { id: 'tryk', navn: 'Tryk', forkl: 'Luft og gas strømmer fra højt mod lavt tryk; trykfald frigiver gas.' },
  { id: 'straaling', navn: 'Stråling og albedo', forkl: 'Kortbølget ind, langbølget ud; lyse flader reflekterer.' },
  { id: 'coriolis', navn: 'Coriolis', forkl: 'Jordens rotation afbøjer vind og strømme.' },
  { id: 'adiabatisk', navn: 'Adiabatisk afkøling', forkl: 'Stigende luft udvider sig og bliver koldere.' },
  { id: 'latent', navn: 'Latent varme', forkl: 'Kondensation frigiver energi til luften.' },
  { id: 'feedback', navn: 'Tilbagekobling', forkl: 'Selvforstærkende og dæmpende processer; termisk udvidelse af havet.' },
  { id: 'energi', navn: 'Energi og effekt', forkl: 'Energi bevares; effekt er energi pr. tid (W og kWh); virkningsgrad.' },
];

export const EMNER = [
  { id: 'intro', omr: '0', titel: 'Fagets metoder' },
  { id: 'tid', omr: 'A', titel: 'Jorden i tid' },
  { id: 'sten', omr: 'A', titel: 'Sten og råstoffer' },
  { id: 'istid', omr: 'A', titel: 'Istid og det danske landskab' },
  { id: 'kyst', omr: 'A', titel: 'Kyster' },
  { id: 'fys', omr: 'A', titel: 'Fysikmodul' },
  { id: 'pl', omr: 'A', titel: 'Pladetektonik, vulkaner og jordskælv' },
  { id: 'kul', omr: 'A', titel: 'Kulstofkredsløbet' },
  { id: 'atm', omr: 'B', titel: 'Stråling og drivhuseffekt' },
  { id: 'vind', omr: 'B', titel: 'Tryk, vind og havstrømme' },
  { id: 'vejr', omr: 'B', titel: 'Nedbør og vejr' },
  { id: 'vand', omr: 'B', titel: 'Vand og grundvand' },
  { id: 'zone', omr: 'B', titel: 'Klimazoner og produktion' },
  { id: 'aendr', omr: 'B', titel: 'Klimaændringer' },
  { id: 'en', omr: 'C', titel: 'Energi' },
  { id: 'bae', omr: 'C', titel: 'Bæredygtighed, teknologi og verdensmål' },
];

const ø = (navn) => `/Øvelser/Geografi/${navn}/${navn}.html`;

export const UNDEREMNER = [
  // ── Fagets metoder ────────────────────────────────────────────
  { id: 'intro.metoder', emne: 'intro', titel: 'Fagets metoder, kort og GIS',
    kort: 'Hvad naturgeografi er, skala og rumlighed, digitale kort, fly- og satellitbilleder.',
    k: [], ks: [], kraever: [], godt: [], fysik: [], mod: 1.5,
    ngc: [[7, 20]], vv: [[8, 13]],
    smbi: [['Atlas', '/atlas/'], ['Kompas', '/geografi/kompas.html']],
    empiri: [['Arealer og tværprofiler i digitale kort', 'data']] },

  // ── Jorden i tid ──────────────────────────────────────────────
  { id: 'tid.geologisk', emne: 'tid', titel: 'Geologisk tid og Jordens udvikling',
    kort: 'Jordens dannelse, geologisk tid, lagfølge og fossiler. Menneskets tid som et øjeblik.',
    k: [], ks: ['K1'], kraever: [], godt: [], fysik: [], mod: 1,
    ngc: [[53, 56]], vv: [[188, 192]],
    smbi: [],
    empiri: [['Tidslinje-snor i skolegården', 'akt']] },

  // ── Sten og råstoffer ─────────────────────────────────────────
  { id: 'sten.bjergarter', emne: 'sten', titel: 'Bjergarter og bjergarternes kredsløb',
    kort: 'Magmatiske, sedimentære og metamorfe bjergarter og kredsløbet mellem dem.',
    k: ['K2'], ks: ['K1'], kraever: [], godt: ['tid.geologisk'], fysik: ['faseskift'], mod: 2,
    ngc: [[57, 61]], vv: [[193, 196]],
    smbi: [['Stensamlingen', '/geografi/stensamling.html'], ['Bjergarternes kredsløb', '/atlas/bjergarternes-kredsloeb/']],
    empiri: [['Bjergarternes kredsløb', 'lab', ø('bjergarternes-kredsloeb')], ['Bestem strandsten', 'lab', '/geografi/stensamling.html?noegle=1']] },
  { id: 'sten.forvitring', emne: 'sten', titel: 'Forvitring og frostsprængning',
    kort: 'Mekanisk og kemisk forvitring. Frost sprænger sten, fordi is fylder mere end vand.',
    k: [], ks: ['K2', 'K4'], kraever: [], godt: ['sten.bjergarter'], fysik: ['faseskift'], mod: 1,
    ngc: [[57, 61]], vv: [[193, 196]],
    smbi: [],
    empiri: [['Frostsprængning i fryseren', 'lab']] },
  { id: 'sten.raastoffer', emne: 'sten', titel: 'Råstoffer: reserve og ressource',
    kort: 'Råstoffers dannelse og udvinding. Hvorfor en reserve kan vokse, selv om vi bruger af den.',
    k: ['K2'], ks: ['K9', 'K11'], kraever: [], godt: ['sten.bjergarter'], fysik: [], mod: 2,
    ngc: [[182, 187]], vv: [[60, 79]],
    smbi: [['Reserve og ressource', '/geografi/raastoffer.html']],
    empiri: [['Reserve og ressource', 'data', ø('reserve-og-ressource')], ['Oliens migration', 'lab', ø('oliens-migration')]] },

  // ── Istid og det danske landskab ─────────────────────────────
  { id: 'istid.landskab', emne: 'istid', titel: 'Istiderne og det danske landskab',
    kort: 'Weichsel, hovedopholdslinjen, moræne, smeltevandsslette, tunneldal og ledeblokke.',
    k: ['K4'], ks: ['K8'], kraever: [], godt: ['sten.bjergarter'], fysik: ['erosion'], mod: 2,
    ngc: [[137, 153]], vv: [[212, 223]],
    smbi: [],
    empiri: [['Kortøvelse: istidslandskaber', 'data', ø('kortoevelse-istidslandskaber')], ['Ledeblokke', 'lab', ø('ledeblokke')], ['Sigteanalyse af moræne og smeltevandssand', 'lab']] },
  { id: 'istid.fluvial', emne: 'istid', titel: 'Vandløb og ådale',
    kort: 'Det fluviale landskab: erosion, transport og sortering i strømmende vand.',
    k: ['K4'], ks: [], kraever: [], godt: ['istid.landskab'], fysik: ['erosion'], mod: 1,
    ngc: [[154, 156]], vv: [[231, 233]],
    smbi: [],
    empiri: [['Strømrende med sand', 'lab']] },

  // ── Kyster ────────────────────────────────────────────────────
  { id: 'kyst.processer', emne: 'kyst', titel: 'Kystlandskabet og kystsikring',
    kort: 'Bølger, materialevandring, klinter og tanger. Høfder, sandfodring og arealbrug.',
    k: ['K4'], ks: ['K8', 'K10'], kraever: [], godt: ['istid.landskab'], fysik: ['erosion'], mod: 2,
    ngc: [[157, 168]], vv: [[224, 230]],
    smbi: [['Konstruktive og destruktive bølger', '/geografi/boelger.html'], ['Tidevand', '/geografi/Tidevand.html']],
    empiri: [['Digital kystopmåling ved Røjle', 'data', ø('digital-kystopmaaling-rojle')], ['Opmåling af terrænprofil', 'felt', ø('opmaaling-af-terraenprofil')]],
    loesning: true },

  // ── Fysikmodul ────────────────────────────────────────────────
  { id: 'fys.partikler', emne: 'fys', titel: 'Partikler, temperatur og densitet',
    kort: 'Et samlet fysikmodul. Uden det indføres klodserne der, hvor de først bruges.',
    k: [], ks: [], kraever: [], godt: [], fysik: ['partikel', 'udvidelse', 'densitet'], mod: 1,
    ngc: [], vv: [],
    smbi: [],
    empiri: [['Farvet vand: varmt og koldt i lag', 'lab'], ['Vands temperatur, salinitet og densitet', 'lab', ø('vands-temperatur-salinitet-og-densitet')]] },

  // ── Pladetektonik, vulkaner og jordskælv ─────────────────────
  { id: 'pl.opbygning', emne: 'pl', titel: 'Jordens opbygning',
    kort: 'Skorpe, kappe og kerne; litosfære og asthenosfære; densitet lag for lag.',
    k: [], ks: ['K1'], kraever: [], godt: [], fysik: ['densitet'], mod: 1,
    ngc: [[62, 62]], vv: [[197, 198]],
    smbi: [['Byg Jordens indre', '/geografi/byg-jordens-indre.html']],
    empiri: [['Bjergarters densitet', 'lab', ø('bjergarters-densitet')]] },
  { id: 'pl.model', emne: 'pl', titel: 'Den pladetektoniske model og pladegrænser',
    kort: 'Kontinentaldrift, havbundsspredning, kappekonvektion og pladegrænsernes typer.',
    k: ['K1'], ks: ['K2'], kraever: [], godt: ['pl.opbygning', 'tid.geologisk'], fysik: ['konvektion', 'densitet', 'udvidelse', 'partikel'], mod: 2,
    ngc: [[63, 68]], vv: [[197, 203]],
    smbi: [['Pladegrænser', '/geografi/pladegraenser.html'], ['Magnetisk nord', '/geografi/magnetiskNord.html']],
    empiri: [['Jordskælv og vulkaner tegner pladegrænserne (kort)', 'data', '/atlas/']] },
  { id: 'pl.hawaii', emne: 'pl', titel: 'Hotspots og pladernes hastighed',
    kort: 'Hawaii-kæden: øernes alder og afstand giver Stillehavspladens fart.',
    k: ['K1'], ks: [], kraever: ['pl.model'], godt: ['tid.geologisk'], fysik: [], mod: 1,
    ngc: [[70, 74]], vv: [],
    smbi: [],
    empiri: [['Hawaii og Stillehavspladens hastighed', 'data', ø('hawaii-og-stillehavspladens-hastighed')]] },
  { id: 'pl.isostasi', emne: 'pl', titel: 'Isostasi og landhævning',
    kort: 'Skorpen flyder på kappen. Når isen smelter, hæver landet sig.',
    k: [], ks: ['K1', 'K4'], kraever: ['pl.opbygning'], godt: ['istid.landskab'], fysik: ['densitet'], mod: 0.5,
    ngc: [], vv: [[218, 223]],
    smbi: [],
    empiri: [['Træklodser i vand med mønter som is', 'lab']] },
  { id: 'pl.vulkaner', emne: 'pl', titel: 'Vulkaner og vulkantyper',
    kort: 'Magmatyper, viskositet og gas. Skjold- og stratovulkaner, effusive og eksplosive udbrud.',
    k: ['K1'], ks: [], kraever: ['pl.model'], godt: [], fysik: ['tryk', 'partikel'], mod: 1.5,
    ngc: [[70, 74]], vv: [[204, 211], [130, 137]],
    smbi: [['Vulkanudbrud', '/geografi/vulkanudbrud.html'], ['Island', '/atlas/island/']],
    empiri: [['Lavas viskositet', 'lab', ø('lavas-viskositet')]] },
  { id: 'pl.jordskaelv', emne: 'pl', titel: 'Jordskælv og seismiske bølger',
    kort: 'Forkastninger, P- og S-bølger, magnitude og lokalisering ud fra tidsforskellen.',
    k: ['K1'], ks: [], kraever: ['pl.model'], godt: [], fysik: [], mod: 2,
    ngc: [[74, 79]], vv: [],
    smbi: [['Jordskælv', '/atlas/jordskaelvsboelger-b/']],
    empiri: [['P- og S-bølger i slinky', 'lab', ø('p-og-s-boelger-i-slinky')], ['Lokalisering af jordskælv', 'data', ø('lokalisering-af-jordskaelv')], ['Tsunamibølgers hastighed', 'lab', ø('tsunamiboelgers-hastighed')]] },
  { id: 'pl.risiko', emne: 'pl', titel: 'Naturkatastrofer, risiko og livsvilkår',
    kort: 'Hvorfor bor mennesker ved vulkaner og pladegrænser? Risiko, sårbarhed og sikring.',
    k: ['K1'], ks: ['K9', 'K10'], kraever: ['pl.model'], godt: ['pl.vulkaner', 'pl.jordskaelv'], fysik: [], mod: 1,
    ngc: [[69, 80]], vv: [[130, 137]],
    smbi: [],
    empiri: [['Find verdens farligste pladegrænse (data)', 'data']],
    loesning: true },

  // ── Kulstofkredsløbet ─────────────────────────────────────────
  { id: 'kul.kredsloeb', emne: 'kul', titel: 'Det globale kulstofkredsløb',
    kort: 'Puljer og strømme, det hurtige og det langsomme kredsløb, fossilt kulstof og Keeling-kurven.',
    k: ['K3'], ks: ['K8', 'K11'], kraever: [], godt: ['sten.bjergarter', 'sten.raastoffer'], fysik: [], mod: 1.5,
    ngc: [], vv: [[283, 283]],
    smbi: [['Byg kulstofkredsløbet', '/geografi/byg-kulstof.html']],
    empiri: [['Keeling-kurven: tendens og årstidssvingning', 'data'], ['Vandpest i BTB i lys og mørke', 'lab']] },

  // ── Stråling og drivhuseffekt ─────────────────────────────────
  { id: 'kl.straaling', emne: 'atm', titel: 'Solstråling, årstider og strålingsbalance',
    kort: 'Indstrålingsvinkel, årstider, albedo og overskud ved ækvator og underskud ved polerne.',
    k: [], ks: ['K5', 'K8'], kraever: [], godt: [], fysik: ['straaling', 'partikel'], mod: 2,
    ngc: [[84, 89]], vv: [[242, 245]],
    smbi: [['Årstider', '/geografi/Aarstider.html']],
    empiri: [['Albedo og overfladetemperatur', 'lab', ø('albedo-og-overfladetemperatur')], ['Den lokale strålingsbalance', 'felt']] },
  { id: 'kl.drivhus', emne: 'atm', titel: 'Atmosfæren og drivhuseffekten',
    kort: 'Atmosfærens opbygning, drivhusgasser og forskellen på naturlig og forstærket drivhuseffekt.',
    k: [], ks: ['K5', 'K8'], kraever: ['kl.straaling'], godt: [], fysik: ['straaling'], mod: 1,
    ngc: [[81, 83]], vv: [[240, 241]],
    smbi: [['Drivhuseffekten', '/geografi/drivhuseffekt/'], ['Drivhuseffekten, forenklet', '/geografi/drivhuseffektenSimpel.html']],
    empiri: [['Drivhuseffekt i miniature', 'lab', ø('drivhuseffekt-i-miniature')]] },

  // ── Tryk, vind og havstrømme ─────────────────────────────────
  { id: 'kl.tryk', emne: 'vind', titel: 'Termiske tryk og vind',
    kort: 'Opvarmet luft udvider sig og stiger; termisk lav- og højtryk; vinden går fra højt mod lavt tryk.',
    k: [], ks: ['K5'], kraever: [], godt: ['kl.straaling'], fysik: ['tryk', 'udvidelse', 'densitet', 'konvektion'], mod: 1.5,
    ngc: [[94, 95]], vv: [[246, 249]],
    smbi: [['Termiske tryk', '/geografi/termiske-tryk/'], ['Termiske tryksystemer', '/geografi/TermiskTryk3.html']],
    empiri: [['Konvektionskammer', 'lab', ø('konvektionskammer')]] },
  { id: 'kl.brise', emne: 'vind', titel: 'Sø- og landbrise og monsun',
    kort: 'Land og hav opvarmes forskelligt. Samme mekanisme i døgnets og årets skala.',
    k: [], ks: ['K5', 'K7'], kraever: ['kl.tryk'], godt: [], fysik: ['tryk', 'konvektion'], mod: 2,
    ngc: [[95, 96]], vv: [[259, 259]],
    smbi: [['Sø- og landbrise og monsun', '/geografi/brise-og-monsun/']],
    empiri: [['Sø- og landbrise', 'lab', ø('soe-og-landbrise')]] },
  { id: 'kl.cirkulation', emne: 'vind', titel: 'Coriolis og den globale cirkulation',
    kort: 'Hadley-, Ferrel- og polarcellen, ITK, passater og vestenvinde. ITK flytter sig med årstiden.',
    k: ['K5'], ks: [], kraever: ['kl.tryk'], godt: ['kl.straaling'], fysik: ['coriolis', 'konvektion'], mod: 1.5,
    ngc: [[96, 103]], vv: [[246, 249], [256, 259]],
    smbi: [['Global cirkulation', '/atlas/cirkulation/']],
    empiri: [['Coriolis på en roterende skive', 'lab'], ['Find passat og vestenvinde på et live vindkort', 'data']] },
  { id: 'kl.havstroemme', emne: 'vind', titel: 'Havstrømme og den termohaline cirkulation',
    kort: 'Vinddrevne overfladestrømme, dybvandsdannelse, AMOC og El Niño.',
    k: [], ks: ['K5', 'K8'], kraever: [], godt: ['kl.cirkulation', 'fys.partikler'], fysik: ['densitet', 'coriolis'], mod: 1.5,
    ngc: [[96, 97]], vv: [[250, 250]],
    smbi: [['Havstrømme', '/atlas/havstroemme/'], ['Grønlandspumpen', '/geografi/groenlandspumpen.html'], ['ENSO', '/geografi/enso.html']],
    empiri: [['Grønlandspumpen i en model', 'lab', ø('groenlandspumpen-model')], ['Vands temperatur, salinitet og densitet', 'lab', ø('vands-temperatur-salinitet-og-densitet')]] },

  // ── Nedbør og vejr ────────────────────────────────────────────
  { id: 'kl.nedboer', emne: 'vejr', titel: 'Luftfugtighed, skyer og nedbørstyper',
    kort: 'Dugpunkt, adiabatisk afkøling, kondensation og latent varme. Konvektions-, front- og stigningsregn.',
    k: ['K6'], ks: ['K5'], kraever: [], godt: ['kl.tryk'], fysik: ['faseskift', 'adiabatisk', 'latent', 'udvidelse'], mod: 2,
    ngc: [[90, 93]], vv: [[251, 253]],
    smbi: [['Dugpunkt', '/geografi/Dugpunkt.html'], ['Stigningsregn og føhn', '/geografi/Stigningsregn.html'], ['Luftmasser og stabilitet', '/geografi/luftmasser/']],
    empiri: [['Måling af luftfugtighed', 'felt', ø('maaling-af-luftfugtighed')], ['Sky i en flaske', 'lab']] },
  { id: 'kl.fronter', emne: 'vejr', titel: 'Fronter, lavtryk og Danmarks vejr',
    kort: 'Luftmasser, varm- og koldfront og en lavtrykspassage time for time.',
    k: [], ks: ['K5', 'K7'], kraever: ['kl.nedboer'], godt: ['kl.cirkulation'], fysik: ['tryk', 'densitet'], mod: 1.5,
    ngc: [], vv: [[254, 255]],
    smbi: [],
    empiri: [['Vejrlog over 1–2 uger eller DMI-data', 'data']] },

  // ── Vand og grundvand ─────────────────────────────────────────
  { id: 'va.kredsloeb', emne: 'vand', titel: 'Vandets kredsløb og vandbalancen',
    kort: 'Fordampning, nedbør, afstrømning og infiltration. Vandbalanceligningen for et opland.',
    k: ['K6'], ks: [], kraever: [], godt: ['kl.nedboer'], fysik: ['faseskift'], mod: 1.5,
    ngc: [[119, 125]], vv: [[266, 272]],
    smbi: [['Byg vandets kredsløb', '/geografi/byg-figuren.html']],
    empiri: [['Vandbalancen', 'data', ø('vandbalancen')]] },
  { id: 'va.grundvand', emne: 'vand', titel: 'Grundvand, porøsitet og permeabilitet',
    kort: 'Grundvandsmagasiner i sand og ler, grundvandsspejl og grundvandsdannelse.',
    k: ['K6'], ks: ['K4'], kraever: ['va.kredsloeb'], godt: ['istid.landskab'], fysik: [], mod: 2,
    ngc: [[126, 131]], vv: [[266, 272]],
    smbi: [['Porøsitet og permeabilitet', '/geografi/poroesitetPermeabilitet.html']],
    empiri: [['Porøsitet og permeabilitet', 'lab', ø('poroesitet-og-permeabilitet-med-opgaver')], ['Infiltration på græs, bed og bane', 'felt']] },
  { id: 'va.forvaltning', emne: 'vand', titel: 'Drikkevand, trusler og vandforvaltning',
    kort: 'Nitrat og pesticider, saltvandsindtrængning, vandstress og vandkonflikter.',
    k: ['K6'], ks: ['K9', 'K10'], kraever: ['va.grundvand'], godt: [], fysik: [], mod: 2,
    ngc: [[126, 136]], vv: [[273, 279], [138, 155]],
    smbi: [],
    empiri: [['Nitrat i grundvandet (data)', 'data']],
    loesning: true },

  // ── Klimazoner og produktion ─────────────────────────────────
  { id: 'kl.zoner', emne: 'zone', titel: 'Klimazoner, plantebælter og hydrotermfigurer',
    kort: 'Köppens hovedtyper, plantebælterne og hydrotermfiguren. Zonerne som følge af cirkulationen.',
    k: ['K5'], ks: ['K7'], kraever: ['kl.cirkulation'], godt: ['kl.straaling', 'kl.nedboer', 'kl.havstroemme'], fysik: [], mod: 2,
    ngc: [[104, 112]], vv: [[260, 261]],
    smbi: [['Klimazoner i atlasset', '/atlas/']],
    empiri: [['Hydrotermfigurer for ukendte byer', 'data'], ['Vegetationens årstider på satellitbilleder (NDVI)', 'data']] },
  { id: 'prod.landbrug', emne: 'zone', titel: 'Landbrug, naturgrundlag og fødevarer',
    kort: 'Vækstsæson, jordbund og vand. Landbrug i forskellige klimazoner og teknologiens rolle.',
    k: ['K7'], ks: ['K9', 'K10'], kraever: [], godt: ['kl.zoner', 'va.kredsloeb'], fysik: [], mod: 2,
    ngc: [[21, 27], [37, 40]], vv: [[170, 186]],
    smbi: [],
    empiri: [['Spiring ved forskellig temperatur og vandmængde', 'lab'], ['Landestatistik: produktion og forbrug', 'data']] },
  { id: 'prod.sult', emne: 'zone', titel: 'Sult, sårbarhed og livsvilkår',
    kort: 'Produktion, forbrug og fordeling af fødevarer. Tørke, konflikt og fattigdom.',
    k: ['K7'], ks: ['K9', 'K12'], kraever: [], godt: ['kl.zoner', 'prod.landbrug'], fysik: [], mod: 2,
    ngc: [[30, 42]], vv: [[118, 129]],
    smbi: [],
    empiri: [['Hungersnød i tal', 'data']],
    loesning: true },
  { id: 'prod.demografi', emne: 'zone', titel: 'Befolkning og demografisk transition',
    kort: 'Supplerende stof: befolkningsudvikling og den demografiske transitionsmodel.',
    k: [], ks: ['K9'], kraever: [], godt: [], fysik: [], mod: 1,
    ngc: [[43, 52]], vv: [[299, 307]],
    smbi: [['Demografi i atlasset', '/atlas/']],
    empiri: [['Befolkningspyramider for to lande', 'data']] },

  // ── Klimaændringer ────────────────────────────────────────────
  { id: 'kl.aendringer', emne: 'aendr', titel: 'Klimaændringer: målinger, årsager og scenarier',
    kort: 'Observeret opvarmning, menneskets bidrag, tilbagekoblinger, havniveau og IPCC’s scenarier.',
    k: ['K8'], ks: [], kraever: ['kl.drivhus'], godt: ['kul.kredsloeb', 'kl.havstroemme'], fysik: ['feedback', 'udvidelse'], mod: 2,
    ngc: [[113, 114]], vv: [[14, 25]],
    smbi: [['Drivhuseffekten, udvidet', '/geografi/drivhuseffekten.html']],
    empiri: [['Havniveau og isafsmeltning', 'lab', ø('havniveau-og-isafsmeltning')], ['Temperatur og CO₂ i iskerner', 'data']] },
  { id: 'kl.naturlige', emne: 'aendr', titel: 'Naturlige klimavariationer',
    kort: 'Milanković-cykler, solen og vulkaner. Hvorfor istiderne kom og gik.',
    k: [], ks: ['K8', 'K4'], kraever: [], godt: ['kl.straaling', 'istid.landskab'], fysik: ['straaling', 'feedback'], mod: 1,
    ngc: [[115, 118]], vv: [[26, 35]],
    smbi: [],
    empiri: [['Proxydata: iskerner og årringe', 'data']] },
  { id: 'kl.tilpasning', emne: 'aendr', titel: 'Klimatilpasning og klimapolitik',
    kort: 'Diger, LAR og varsling. Parisaftalen og samfundets udledninger.',
    k: ['K8'], ks: ['K10', 'K9'], kraever: ['kl.aendringer'], godt: ['va.grundvand'], fysik: [], mod: 1.5,
    ngc: [[188, 190]], vv: [[22, 25]],
    smbi: [],
    empiri: [['Byg og test en LAR-løsning', 'lab']],
    loesning: true },

  // ── Energi ────────────────────────────────────────────────────
  { id: 'en.begreber', emne: 'en', titel: 'Energi, effekt og energistrømme',
    kort: 'Energiformer, effekt og energi (W og kWh), virkningsgrad. Energistrømme og energilagre.',
    k: [], ks: ['K11'], kraever: [], godt: [], fysik: ['energi'], mod: 1,
    ngc: [[169, 171]], vv: [[280, 282]],
    smbi: [],
    empiri: [['Energi i hverdagen', 'data']] },
  { id: 'en.vedvarende', emne: 'en', titel: 'Sol, vind og vand som energikilder',
    kort: 'Vedvarende energi og dens geografi: hvor solen, vinden og vandet giver energi.',
    k: ['K11'], ks: ['K10'], kraever: [], godt: ['en.begreber', 'kl.straaling', 'kl.cirkulation'], fysik: ['energi', 'straaling'], mod: 2,
    ngc: [[172, 179]], vv: [[156, 169]],
    smbi: [],
    empiri: [['Solfangerforsøg', 'lab', ø('solfangerforsoeg')], ['Vindmøller og solceller', 'lab', ø('vindmoeller-og-solceller')]] },
  { id: 'en.fossil', emne: 'en', titel: 'Fossil energi og kernekraft',
    kort: 'Kul, olie og gas: dannelse, udvinding og udledning. Kernekraft.',
    k: ['K11'], ks: ['K2', 'K3'], kraever: [], godt: ['sten.raastoffer', 'kul.kredsloeb'], fysik: ['energi'], mod: 2,
    ngc: [[180, 187]], vv: [[60, 79]],
    smbi: [],
    empiri: [['Garzweiler-kulminen i Google Earth', 'data'], ['Oliens migration', 'lab', ø('oliens-migration')]] },
  { id: 'en.forbrug', emne: 'en', titel: 'Energiforbrug og omstilling',
    kort: 'Energiforbrug i forskellige lande, Danmarks elsystem og behovet for lagring og udveksling.',
    k: ['K11'], ks: ['K10', 'K12'], kraever: [], godt: ['en.begreber'], fysik: ['energi'], mod: 1.5,
    ngc: [[188, 190]], vv: [[291, 295]],
    smbi: [],
    empiri: [['Balancér elnettet med Energinets data', 'data']],
    loesning: true },

  // ── Bæredygtighed, teknologi og verdensmål ───────────────────
  { id: 'bae.begreber', emne: 'bae', titel: 'Bæredygtighed, forbrug og produktion',
    kort: 'Bæredygtighedsbegrebet, forbrugsmønstre, økologisk fodaftryk og bæreevne.',
    k: ['K9'], ks: [], kraever: [], godt: [], fysik: [], mod: 1.5,
    ngc: [[28, 31]], vv: [[296, 298]],
    smbi: [],
    empiri: [['Bæredygtighedsanalyse ud fra landestatistik', 'data'], ['Et produkts rejse på verdenskortet', 'data']] },
  { id: 'bae.teknologi', emne: 'bae', titel: 'Teknologi under forskellige forhold',
    kort: 'Den grønne revolution og andre teknologier: hvorfor samme løsning ikke passer alle steder.',
    k: ['K10'], ks: ['K9'], kraever: [], godt: ['prod.landbrug'], fysik: [], mod: 1.5,
    ngc: [[37, 41]], vv: [[41, 43]],
    smbi: [],
    empiri: [['Sammenlign en teknologi to steder', 'data']] },
  { id: 'bae.verdensmaal', emne: 'bae', titel: 'FN’s verdensmål og målkonflikter',
    kort: 'De 17 mål og deres delmål. Et tiltag kan gavne ét mål og skade et andet.',
    k: ['K12'], ks: ['K9'], kraever: [], godt: ['bae.begreber'], fysik: [], mod: 1,
    ngc: [], vv: [],
    smbi: [],
    empiri: [['Indikatorer for to lande', 'data']] },
  { id: 'bae.projekt', emne: 'bae', titel: 'Løsningsorienteret projekt',
    kort: 'Et lokalt problem analyseres med fagets begreber og data, og eleverne foreslår en løsning.',
    k: ['K12'], ks: ['K9', 'K10'], kraever: [], godt: ['bae.verdensmaal'], fysik: [], mod: 3,
    ngc: [], vv: [],
    smbi: [],
    empiri: [['Projekt med egne data', 'felt']],
    loesning: true },
];

// Faste valg. tema: { underemne-id: temanummer }.
export const SKABELONER = [
  {
    id: 'tom', navn: 'Tomt forløb', beskr: 'Ingen underemner valgt.',
    temaer: ['', '', '', '', ''], valg: {},
  },
  {
    id: 'just-in-time', navn: 'Hele just-in-time-progressionen',
    beskr: 'Alle underemner i progressionsdokumentets rækkefølge. Viser, hvor meget der er for meget til C.',
    temaer: ['Det synlige landskab', 'Jordens indre motor', 'Atmosfæren og klimamaskinen', 'Klimaet under forandring', 'Fremtidens ressourcer'],
    valg: null, // udfyldes nedenfor: alle underemner, temaet følger området
  },
  {
    id: '2b-2025', navn: '2b ng 2025/26 (genskabt)',
    beskr: 'Holdets fire forløb genskabt ud fra forløbsplanerne. Hvor klimaændringer lå, er gættet (eksamensspørgsmål 7).',
    temaer: ['Klima og fødevarer', 'Vand og jord', 'Pladetektonik og naturkatastrofer', 'Energi og teknologi', ''],
    valg: {
      'intro.metoder': 1, 'bae.begreber': 1, 'bae.verdensmaal': 1, 'kl.zoner': 1, 'kl.tryk': 1,
      'kl.cirkulation': 1, 'kl.brise': 1, 'kl.straaling': 1, 'kl.drivhus': 1, 'kl.aendringer': 1,
      'prod.landbrug': 1, 'prod.sult': 1,
      'kl.nedboer': 2, 'va.kredsloeb': 2, 'va.grundvand': 2, 'va.forvaltning': 2, 'istid.landskab': 2,
      'tid.geologisk': 3, 'pl.opbygning': 3, 'pl.model': 3, 'pl.vulkaner': 3, 'pl.hawaii': 3,
      'sten.bjergarter': 3, 'pl.jordskaelv': 3, 'pl.risiko': 3,
      'en.begreber': 4, 'en.vedvarende': 4, 'en.fossil': 4, 'kul.kredsloeb': 4,
    },
  },
];

// Den fulde progression: Fase 1 → tema 1, Fase 2 og Broen → tema 2,
// Fase 3 → tema 3, Fase 4 → tema 4, Fase 5 → tema 5.
const FASE = {
  intro: 1, tid: 1, sten: 1, istid: 1, kyst: 1,
  fys: 2, pl: 2, kul: 2,
  atm: 3, vind: 3, vejr: 3, vand: 3, zone: 3,
  aendr: 4,
  en: 5, bae: 5,
};
SKABELONER[1].valg = Object.fromEntries(
  UNDEREMNER.map((u) => [u.id, FASE[u.emne]]),
);

// Rammer fra læreplan og vejledning.
export const RAMMER = {
  timer: 75,
  modulMin: 95,
  // 75 timer á 60 min fordelt på moduler á 95 min
  moduler: Math.round((75 * 60) / 95),
  temaerMin: 3,
  temaerMax: 5,
  siderMin: 120,
  siderMax: 200,
};
