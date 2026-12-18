/* ═══════════════════════════════════════════════════════════════
   Opgaver til basisversionen af mitosen. Rettes her — motoren ligger i
   faelles/celledeling-opgaver.js.

   type 'klik': eleven klikker på en struktur i figuren. «rigtige» er de
                strukturer, der tæller: kromosom, centromer, centrosom,
                spindel eller kerne.
   type 'valg': eleven vælger et svar. «rigtigt» er svarets nummer (fra 0).
   Så længe en fases opgaver ikke er løst, er tællingen skjult.
   ═══════════════════════════════════════════════════════════════ */

/* Undervejs: nøglen er fasens id. */
export const UNDERVEJS = {
  profase: [
    {type: 'klik', spm: 'Klik på et kromosom i figuren.', rigtige: ['kromosom', 'centromer'],
     forklaring: 'Det er et kromosom. Lige nu består det af to søsterkromatider, der hænger sammen.'},
    {type: 'valg', spm: 'Hvor mange kromatider er der i alt i cellen?', svar: ['4', '8', '16'], rigtigt: 1,
     hint: 'Tæl kromosomerne, og se, hvor mange kromatider hvert af dem har.',
     forklaring: '4 kromosomer med 2 kromatider hver giver 8 kromatider.'}
  ],
  metafase: [
    {type: 'klik', spm: 'Klik på en centromer.', rigtige: ['centromer'],
     forklaring: 'Centromeren holder de to søsterkromatider sammen, og her hæfter spindeltrådene.'},
    {type: 'valg', spm: 'Hvor mange kromosomer er der i cellen i metafasen?', svar: ['2', '4', '8'], rigtigt: 1,
     hint: 'Man tæller kromosomer ved centromererne.',
     forklaring: '4 kromosomer. To søsterkromatider med fælles centromer tæller som ét kromosom.'}
  ],
  anafase: [
    {type: 'klik', spm: 'Klik på en spindeltråd.', rigtige: ['spindel'],
     forklaring: 'Spindeltrådene forkortes og trækker kromosomerne ud mod polerne.'},
    {type: 'valg', spm: 'Hvor mange kromosomer er der i cellen nu?', svar: ['4', '8', '16'], rigtigt: 1,
     hint: 'Hver centromer tæller som ét kromosom. Hvor mange centromerer kan du se?',
     forklaring: '8 kromosomer. Når søsterkromatiderne skilles, er hvert af dem et selvstændigt kromosom.'},
    {type: 'valg', spm: 'Hvad er der sket med DNA-mængden i cellen siden metafasen?', svar: ['Den er fordoblet', 'Den er uændret', 'Den er halveret'], rigtigt: 1,
     hint: 'Er der kommet nyt DNA til, eller er det samme DNA blot flyttet?',
     forklaring: 'DNA-mængden er uændret. DNA\'et er kun fordelt anderledes — det blev kopieret før mitosen.'}
  ],
  telofase: [
    {type: 'klik', spm: 'Klik på en af de nye kernemembraner.', rigtige: ['kerne'],
     forklaring: 'Der dannes en ny kernemembran om hver gruppe kromosomer.'},
    {type: 'valg', spm: 'Hvor mange kromosomer er der i hver af de to nye kerner?', svar: ['2', '4', '8'], rigtigt: 1,
     hint: 'Se kun på den ene kerne.',
     forklaring: '4 kromosomer — det samme antal som i modercellen.'}
  ],
  cytokinese: [
    {type: 'valg', spm: 'Hvor meget DNA har hver dattercelle sammenlignet med cellen i telofasen?', svar: ['Dobbelt så meget', 'Lige så meget', 'Halvt så meget'], rigtigt: 2,
     hint: 'Cellens indhold er nu fordelt på to celler.',
     forklaring: 'Halvt så meget: hver dattercelle har 2c, hvor cellen før delingen havde 4c.'}
  ]
};

/* Efter simuleringen. type 'raekkefoelge': klik i rigtig rækkefølge.
   «billede» er id'et på den fase, der vises som tegning uden etiketter. */
export const SLUT = [
  {type: 'raekkefoelge', spm: 'Klik på mitosens faser i den rigtige rækkefølge.',
   rigtig: ['Profase', 'Metafase', 'Anafase', 'Telofase'], vist: ['Anafase', 'Profase', 'Telofase', 'Metafase'],
   forklaring: 'Profase, metafase, anafase, telofase — husk «PMAT».'},
  {type: 'valg', billede: 'anafase', alt: 'Celle, hvor to grupper af kromosomer bevæger sig mod hver sin pol.',
   spm: 'Hvilken fase viser tegningen?', svar: ['Profase', 'Metafase', 'Anafase', 'Telofase'], rigtigt: 2,
   hint: 'Læg mærke til, hvor kromosomerne er på vej hen.',
   forklaring: 'Anafase: søsterkromatiderne trækkes mod hver sin pol.'},
  {type: 'valg', billede: 'metafase', alt: 'Celle, hvor kromosomerne ligger på række midt mellem de to poler.',
   spm: 'Hvilken fase viser tegningen?', svar: ['Profase', 'Metafase', 'Anafase', 'Telofase'], rigtigt: 1,
   hint: 'Hvor i cellen ligger kromosomerne?',
   forklaring: 'Metafase: kromosomerne ligger på række i ækvatorialplanet.'},
  {type: 'valg', spm: 'En menneskecelle har 46 kromosomer. Hvor mange får hver dattercelle ved mitose?', svar: ['23', '46', '92'], rigtigt: 1,
   hint: 'Dattercellerne er genetisk magen til modercellen.',
   forklaring: '46. Mitosen bevarer kromosomtallet.'},
  {type: 'valg', spm: 'Hvor mange kromosomer er der i en menneskecelle i anafasen?', svar: ['23', '46', '92'], rigtigt: 2,
   hint: 'Hvad sker der med antallet, når søsterkromatiderne skilles?',
   forklaring: '92. De 46 kromosomers søsterkromatider er skilt og tæller nu hver for sig.'},
  {type: 'valg', spm: 'Hvorfor bliver de to datterceller genetisk ens?',
   svar: ['Hver celle får ét søsterkromatid fra hvert kromosom', 'Den ene celle får mors kromosomer og den anden fars', 'DNA\'et kopieres først, når cellen har delt sig'], rigtigt: 0,
   hint: 'Tænk på, hvad der skete i anafasen.',
   forklaring: 'Søsterkromatider er kopier af hinanden, og de fordeles til hver sin celle.'},
  {type: 'valg', spm: 'Hvad bruger din krop mitose til?',
   svar: ['At danne kønsceller', 'At frigive energi fra glukose', 'Vækst og reparation af væv'], rigtigt: 2,
   hint: 'Hvornår har kroppen brug for flere celler, der er magen til de gamle?',
   forklaring: 'Vækst og reparation. Kønsceller dannes ved meiose.'}
];
