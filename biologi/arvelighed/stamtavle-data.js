// De seks opfundne familier i fanen «Stamtavler». Egenskaberne er virkelige
// (nogle former af ekstra og korte fingre, albinisme, cystisk fibrose,
// rødgrøn farveblindhed og hæmofili A), men personerne findes ikke.
//
// En person er { id, k, syg, x }: id står som generation og nummer fra venstre
// (II-3), k er 'm' eller 'k', syg er sand, hvis personen har egenskaben, og x er
// pladsen i vandret retning (1 = afstanden mellem to søskende). par samler
// forældre og børn. Børnene står under midten af forældrene.
//
// arv er den eneste af de tre arvegange, stamtavlen kan følge; det kontrolleres af
// værktøj/stamtavler-test.mjs. spoerg er de personer, eleven skal sætte genotype
// på, med forklaringen på det rigtige svar. De har alle kun én mulig genotype.
// ja og forkert har den tekst, eleven får, og de personer, teksten peger på.
const m = (id, x, syg = false) => ({ id, k: 'm', syg, x });
const k = (id, x, syg = false) => ({ id, k: 'k', syg, x });
const XA = 'X<sup>A</sup>', Xa = 'X<sup>a</sup>';

export const TAVLER = [
  {
    id: 'albinisme', knap: 'Albinisme', navn: 'Albinisme', arv: 'recessiv',
    personer: [
      m('I-1', 0.5), k('I-2', 1.5),
      k('II-1', 0, true), m('II-2', 1), k('II-3', 2)
    ],
    par: [{ far: 'I-1', mor: 'I-2', boern: ['II-1', 'II-2', 'II-3'] }],
    ja: {
      vis: ['I-1', 'I-2', 'II-1'],
      tekst: 'Recessiv. II-1 har albinisme, men det har hverken hendes far I-1 eller hendes mor I-2. De har begge allelen a uden at vise det: de er bærere. II-1 har fået a fra hver af dem, også fra sin far.'
    },
    forkert: {
      dominant: {
        vis: ['I-1', 'I-2', 'II-1'],
        tekst: 'Dominant passer ikke. II-1 har albinisme, men det har hverken I-1 eller I-2. Ved dominant arv har et barn med egenskaben altid en forælder med den: uden A er forældrene aa og kan kun give a.'
      },
      xrec: {
        vis: ['I-1', 'II-1'],
        tekst: 'X-bunden recessiv passer ikke. II-1 er en pige og skal have a på begge X. Hendes ene X kommer fra faren I-1, og han har ikke albinisme, så hans X har A. Så kunne hun ikke have egenskaben.'
      }
    },
    spoerg: {
      'I-1': 'I-1 har ikke albinisme, så han har mindst ét A. Men datteren II-1 er aa og har fået et a fra ham. Altså Aa.',
      'I-2': 'I-2 har ikke albinisme, så hun har mindst ét A. Men datteren II-1 er aa og har fået et a fra hende. Altså Aa.',
      'II-1': 'II-1 har albinisme, og den er recessiv. Så hun har slet ikke noget A: aa.'
    }
  },
  {
    id: 'fingre', knap: 'Ekstra fingre', navn: 'Ekstra fingre', arv: 'dominant',
    personer: [
      m('I-1', 0.5, true), k('I-2', 1.5),
      m('II-1', 0), m('II-2', 1, true), k('II-3', 2, true), m('II-4', 3, true),
      k('III-1', 1.5), m('III-2', 2.5, true), k('III-3', 3.5, true)
    ],
    par: [
      { far: 'I-1', mor: 'I-2', boern: ['II-1', 'II-2', 'II-3'] },
      { far: 'II-4', mor: 'II-3', boern: ['III-1', 'III-2', 'III-3'] }
    ],
    ja: {
      vis: ['II-3', 'II-4', 'III-1'],
      tekst: 'Dominant. Egenskaben findes i alle tre generationer, og alle, der har den, har en forælder med den. II-3 og II-4 har begge ekstra fingre og får alligevel en datter uden (III-1): de er begge Aa, og så er hvert barn aa i 25 % af tilfældene.'
    },
    forkert: {
      recessiv: {
        vis: ['II-3', 'II-4', 'III-1'],
        tekst: 'Recessiv passer ikke. II-3 og II-4 har begge ekstra fingre, men deres datter III-1 har ikke. Ved recessiv arv er to forældre med egenskaben begge aa og kan kun få børn med den.'
      },
      xrec: {
        vis: ['II-3', 'II-4', 'III-1'],
        tekst: `X-bunden recessiv passer ikke. II-3 er en kvinde med egenskaben og har ${Xa} på begge X. II-4 er en mand med den og har ${Xa}Y. Deres datter III-1 ville få ${Xa} fra begge og have egenskaben. Det har hun ikke.`
      }
    },
    spoerg: {
      'I-1': 'I-1 har ekstra fingre, så han har mindst ét A. Hans søn II-1 har ikke og er aa, så I-1 gav ham et a. Altså Aa.',
      'I-2': 'I-2 har ikke ekstra fingre. Ved dominant arv ville ét A give dem, så hun har ikke noget A: aa.',
      'II-3': 'II-3 har ekstra fingre, så hun har mindst ét A. Hendes mor I-2 er aa og kunne kun give a. Altså Aa.',
      'III-1': 'III-1 har ikke ekstra fingre og er derfor aa. Hun fik a fra begge forældre.'
    }
  },
  {
    id: 'farveblind', knap: 'Farveblindhed', navn: 'Rødgrøn farveblindhed', arv: 'xrec',
    personer: [
      m('I-1', 0, true), k('I-2', 1),
      m('II-1', 0), k('II-2', 1), m('II-3', 2),
      m('III-1', 0.5, true), k('III-2', 1.5), m('III-3', 2.5)
    ],
    par: [
      { far: 'I-1', mor: 'I-2', boern: ['II-1', 'II-2'] },
      { far: 'II-3', mor: 'II-2', boern: ['III-1', 'III-2', 'III-3'] }
    ],
    ja: {
      vis: ['I-1', 'II-2', 'III-1'],
      tekst: `X-bunden recessiv. I-1 er farveblind og giver sit X med a til datteren II-2. Hun ser normalt, for hendes andet X har A: hun er bærer. Hendes søn III-1 fik ${Xa} fra hende og er farveblind. Faren II-3 giver sine sønner et Y.`
    },
    forkert: {
      dominant: {
        vis: ['II-2', 'II-3', 'III-1'],
        tekst: 'Dominant passer ikke. III-1 er farveblind, men det er hverken hans mor II-2 eller hans far II-3. Ved dominant arv har et barn med egenskaben altid en forælder med den.'
      },
      recessiv: {
        vis: ['II-3', 'III-1'],
        tekst: 'Recessiv passer ikke. Så skulle begge forældre til III-1 have a. II-3 er kommet ind udefra og regnes ikke for bærer, og han er heller ikke selv farveblind. Hvad ændrer sig, hvis genet sidder på X?'
      }
    },
    spoerg: {
      'I-1': `I-1 er en farveblind mand. Han har kun ét X, og det har a: ${Xa}Y.`,
      'II-2': `II-2 ser normalt, så mindst ét af hendes X har A. Hendes far I-1 er ${Xa}Y og gav hende ${Xa}. Altså ${XA}${Xa}: en bærer.`,
      'III-1': `III-1 er en farveblind dreng. Hans eneste X har a: ${Xa}Y.`
    }
  },
  {
    id: 'cf', knap: 'Cystisk fibrose', navn: 'Cystisk fibrose', arv: 'recessiv',
    personer: [
      m('I-1', 0.5), k('I-2', 1.5),
      m('II-1', 0), m('II-2', 1, true), k('II-3', 2, true), m('II-4', 3),
      m('III-1', 2), k('III-2', 3)
    ],
    par: [
      { far: 'I-1', mor: 'I-2', boern: ['II-1', 'II-2', 'II-3'] },
      { far: 'II-4', mor: 'II-3', boern: ['III-1', 'III-2'] }
    ],
    ja: {
      vis: ['I-1', 'I-2', 'II-2', 'II-3'],
      tekst: 'Recessiv. II-2 og II-3 har cystisk fibrose, men det har hverken I-1 eller I-2: de er begge bærere. Både en dreng (II-2) og en pige (II-3) har fået a fra hver forælder. II-3 giver a til sine børn, men de er raske, fordi II-4 giver A.'
    },
    forkert: {
      dominant: {
        vis: ['I-1', 'I-2', 'II-2', 'II-3'],
        tekst: 'Dominant passer ikke. II-2 og II-3 har cystisk fibrose, men det har hverken I-1 eller I-2. Forældre uden egenskaben er aa ved dominant arv og kan ikke få børn med den.'
      },
      xrec: {
        vis: ['I-1', 'II-3', 'III-1'],
        tekst: 'X-bunden recessiv passer ikke. II-3 er en kvinde med egenskaben, så begge hendes X har a. En søn får sit X fra sin mor, så hendes søn III-1 skulle have egenskaben. Det har han ikke.'
      }
    },
    spoerg: {
      'I-1': 'I-1 har ikke cystisk fibrose, så han har mindst ét A. Men hans børn II-2 og II-3 er aa og har fået et a fra ham. Altså Aa.',
      'II-3': 'II-3 har cystisk fibrose, og den er recessiv. Så hun har slet ikke noget A: aa.',
      'III-1': 'III-1 er rask, så han har mindst ét A. Hans mor II-3 er aa og gav ham a. Altså Aa: en bærer.',
      'III-2': 'III-2 er rask, så hun har mindst ét A. Hendes mor II-3 er aa og gav hende a. Altså Aa: en bærer.'
    }
  },
  {
    id: 'haemofili', knap: 'Hæmofili', navn: 'Hæmofili A', arv: 'xrec',
    personer: [
      m('I-1', 1), k('I-2', 2),
      m('II-1', 0), k('II-2', 1), m('II-3', 2, true), k('II-4', 3),
      m('III-1', 0, true), k('III-2', 1), k('III-3', 2), m('III-4', 3)
    ],
    par: [
      { far: 'I-1', mor: 'I-2', boern: ['II-2', 'II-3'] },
      { far: 'II-1', mor: 'II-2', boern: ['III-1', 'III-2'] },
      { far: 'II-3', mor: 'II-4', boern: ['III-3', 'III-4'] }
    ],
    ja: {
      vis: ['I-2', 'II-2', 'II-3', 'III-1'],
      tekst: `X-bunden recessiv. Kun drenge er syge (II-3 og III-1), og begge fik ${Xa} fra en rask mor, der er bærer (I-2 og II-2). II-3 giver Y til sin søn III-4, så han er rask, men ${Xa} til sin datter III-3, som bliver bærer.`
    },
    forkert: {
      dominant: {
        vis: ['I-1', 'I-2', 'II-3'],
        tekst: 'Dominant passer ikke. II-3 har hæmofili, men det har hverken I-1 eller I-2. Forældre uden egenskaben er aa ved dominant arv og kan ikke få børn med den.'
      },
      recessiv: {
        vis: ['II-1', 'III-1'],
        tekst: 'Recessiv passer ikke. Så skulle begge forældre til III-1 have a. II-1 er kommet ind udefra og regnes ikke for bærer, og han har ikke selv hæmofili. Hvad ændrer sig, hvis genet sidder på X?'
      }
    },
    spoerg: {
      'I-2': `I-2 er rask, så hendes ene X har A. Men sønnen II-3 er syg og fik sit X fra hende. Altså har hun også ${Xa}: ${XA}${Xa}, en bærer.`,
      'II-2': `II-2 er rask, men hendes søn III-1 er syg og fik sit X fra hende. Hun har altså ${Xa} ud over ${XA}: en bærer.`,
      'II-3': `II-3 er en syg mand. Han har kun ét X, og det har a: ${Xa}Y.`,
      'III-3': `III-3 er rask. Hendes far II-3 er ${Xa}Y og gav hende ${Xa}. Hendes andet X har A, så hun er bærer.`
    }
  },
  {
    id: 'korte-fingre', knap: 'Korte fingre', navn: 'Korte fingre', arv: 'dominant',
    personer: [
      m('I-1', 0.5), k('I-2', 1.5, true),
      m('II-1', 0, true), m('II-2', 1), k('II-3', 2, true), m('II-4', 3),
      m('III-1', 1.5, true), k('III-2', 2.5), k('III-3', 3.5, true)
    ],
    par: [
      { far: 'I-1', mor: 'I-2', boern: ['II-1', 'II-2', 'II-3'] },
      { far: 'II-4', mor: 'II-3', boern: ['III-1', 'III-2', 'III-3'] }
    ],
    ja: {
      vis: ['I-2', 'II-2', 'III-1'],
      tekst: 'Dominant. Alle med korte fingre har en forælder med dem, og egenskaben findes i alle tre generationer. Sønnen II-2 mangler den, selvom hans mor I-2 har den: hun er Aa og gav ham a.'
    },
    forkert: {
      recessiv: {
        vis: ['II-3', 'II-4', 'III-1'],
        tekst: 'Recessiv passer ikke. Så skulle begge forældre til III-1 have a. II-4 er kommet ind udefra og regnes ikke for bærer, og han har ikke selv korte fingre.'
      },
      xrec: {
        vis: ['I-2', 'II-2'],
        tekst: `X-bunden recessiv passer ikke. I-2 er en kvinde med egenskaben, så begge hendes X har ${Xa}. Alle hendes sønner får ${Xa} og skulle have egenskaben. Sønnen II-2 har den ikke.`
      }
    },
    spoerg: {
      'I-2': 'I-2 har korte fingre, så hun har mindst ét A. Hendes søn II-2 har ikke og er aa, så hun gav ham et a. Altså Aa.',
      'II-3': 'II-3 har korte fingre, så hun har mindst ét A. Hendes far I-1 er aa og gav hende a. Altså Aa.',
      'III-1': 'III-1 har korte fingre. Hans far II-4 er aa og gav ham a, så A kom fra moren. Altså Aa.',
      'III-2': 'III-2 har ikke korte fingre og er derfor aa: ét A ville give egenskaben.'
    }
  }
];
