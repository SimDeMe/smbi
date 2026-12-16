// Stofkort: læreplanens kernestof og hvilke begreber, der hører til hvert punkt.
//
// Kilde: Naturgeografi C – stx, august 2024, §2.2 (kernestoffet ordret).
// Geografi C-byggeren henter kernestoffet herfra.
//
// Hvert delemne (klynge) får de kernestofpunkter, dets begreber hører under.
// Et begreb kan rettes enkeltvis i KERNE_BEGREB, som erstatter klyngens punkter.
// Et begreb uden punkter er ikke selv kernestof på C. Det er enten fysik, som
// kernestoffet bygger på, eller supplerende stof (befolkning, byer og
// udviklingsteori). Hvilke af dem et punkt har brug for, regnes ud i model.js.
//
// Kernestoffet er bredt formuleret, så de fleste begreber hører til et punkt.
// Forskellen på det, faget skal, og det, det kan, ligger mest i dybden: hvor
// mange af et punkts begreber og cases et forløb tager med.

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
  A: 'Jordens og landskabernes processer',
  B: 'Klima og vejrs betydning for menneskets livsvilkår',
  C: 'Innovation, bæredygtighed og ressourceforvaltning',
};

// Delemne → kernestofpunkter. Alle delemner står her, også dem uden punkter.
export const KERNE_KLYNGE = {
  // Klimatologi
  straaling: ['K5'], temp: ['K5'], tryk: ['K5'], fugt: ['K5'], global: ['K5'],
  vejr: ['K5'], zoner: ['K5'], aendr: ['K8'],
  // Hydrologi
  vkreds: ['K6'], vjord: ['K6'], vforur: ['K6'], vforvalt: ['K6'], vverden: ['K6'],
  // Geomorfologi
  gkreds: ['K2'], gproces: ['K2', 'K4'], glacial: ['K4'], postglac: ['K4'],
  fluvial: ['K4'], kyst: ['K4'], mland: ['K4'],
  // Pladetektonik
  jindre: ['K1'], pteori: ['K1'], pgraense: ['K1'], skaelv: ['K1'], vulkan: ['K1'],
  // Energi
  eforbrug: ['K11'], ekulstof: ['K3'], efossil: ['K11', 'K2'], eolie: ['K11'],
  evedvar: ['K11'], evarme: ['K11'], eomstil: ['K11'],
  // Produktion, befolkning og bæredygtighed
  pland: ['K7'], pmad: ['K7'], pskov: ['K9'], pbef: [], pby: [], pglob: ['K9'],
  pudv: [], pbaer: ['K9'],
};

// Enkelte begreber, der hører til andre punkter end deres delemne.
export const KERNE_BEGREB = {
  // Fysik, som geografien låner. Den er ikke selv kernestof, men forudsætning
  // for det; byggerens fysikklodser svarer til den.
  'f.temperatur': [], 'f.straaling': [], 'f.varmekap': [], 'f.tryk': [], 'f.gaslov': [],
  'f.densitet': [], 'f.faseskift': [], 'f.coriolis': [],
  // Klima og livsvilkår
  'fn.nedboerstyper': ['K5', 'K6'],
  'r.nedboerdk': ['K6'],
  'm.landbrug': ['K5', 'K7'],
  'm.jordudpining': ['K5', 'K7'],
  'c.sahel': ['K5', 'K7'],
  'fn.orkan': ['K5', 'K7'],
  'm.konsekvens': ['K8', 'K7'],
  'm.tilpasning': ['K8', 'K10'],
  'fn.istider': ['K8', 'K4'],
  'fn.havstigning': ['K8'],
  'm.kystklima': ['K4', 'K8'],
  // Vand
  'r.vandmangel': ['K6', 'K7'],
  'm.kunstvanding': ['K6', 'K7', 'K10'],
  'm.vandteknologi': ['K6', 'K10'],
  'm.lar': ['K6', 'K10'],
  'm.vandmiljoplaner': ['K6', 'K9'],
  'm.drikkevand': ['K6', 'K12'],
  'm.virtueltvand': ['K6', 'K9'],
  // Geologi og landskab
  'r.geotid': ['K1'],
  's.aktualisme': ['K1', 'K4'],
  'c.dinosaurer': ['K1'],
  'm.raastoffer': ['K2', 'K4'],
  'p.malm': ['K1', 'K2'],
  'm.jsrisiko': ['K1', 'K10'],
  'm.kystsikring': ['K4', 'K10'],
  'm.landvinding': ['K4', 'K9'],
  'fn.jordbund': ['K4', 'K7'],
  // Kulstof og energi
  'm.luftforurening': ['K11', 'K9'],
  's.reserver': ['K2', 'K11'],
  'rp.rpforhold': ['K2', 'K11'],
  'm.biomasse': ['K11', 'K3'],
  'm.lagring': ['K11', 'K10'],
  'm.groenomstilling': ['K11', 'K10', 'K8'],
  'm.eltransport': ['K11', 'K10'],
  // Produktion og bæredygtighed
  'm.landbrugsmiljoe': ['K7', 'K9'],
  'm.oekologi': ['K7', 'K9'],
  'fn.jordforringelse': ['K7', 'K9'],
  'm.koed': ['K7', 'K9'],
  'p.strukturudvikling': ['K7', 'K10'],
  'p.foraedling': ['K10', 'K7'],
  'm.groenrev': ['K10', 'K7'],
  'fn.regnskov': ['K5', 'K9'],
  'm.ressourceforbandelse': ['K2', 'K9'],
  'm.middelklasse': ['K9'],
  'm.innovation': ['K10'],
  's.cirkulaer': ['K9', 'K10'],
  'm.verdensmaal': ['K12'],
  'm.bistand': ['K12'],
  's.malthus': ['K9'],
  's.baereevne': ['K9'],
};
