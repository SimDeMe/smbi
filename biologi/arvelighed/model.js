// Ét gen med to alleler: A (dominant) og a (recessiv). En genotype skrives som
// to tegn, 'AA', 'Aa' eller 'aa'. Ligger genet på X-kromosomet, er manden 'AY'
// eller 'aY', hvor Y ikke har genet.
//
// Forenklinger: kun ét gen ad gangen, de to kønsceller fra hver forælder er lige
// hyppige, og alle kombinationer ved befrugtningen er lige sandsynlige.

const ORDEN = { A: 0, a: 1, Y: 2 };

/* de to alleler i fast rækkefølge: dominant først, Y sidst */
export const samlet = (x, y) => ORDEN[x] <= ORDEN[y] ? x + y : y + x;

/* en forælder med genotypen g danner to slags kønsceller, halvt af hver */
export const koensceller = g => [g[0], g[1]];

/* krydsningsskemaet: rækker er mors kønsceller, kolonner fars */
export const kryds = (mor, far) =>
  koensceller(mor).flatMap(aeg =>
    koensceller(far).map(saed => ({ aeg, saed, barn: samlet(aeg, saed) })));

export const EGENSKABER = {
  blomst: {
    navn: 'Blomsterfarve', x: false,
    mor: ['AA', 'Aa', 'aa'], far: ['AA', 'Aa', 'aa'], start: ['Aa', 'Aa'],
    morNavn: 'Mor-planten', farNavn: 'Far-planten',
    aeg: 'ægceller', saed: 'pollen', afkom: 'Frøet', ny: 'Nyt frø ›', antal: ['frø', 'frø'],
    faenotyper: { dom: 'lilla blomster', rec: 'hvide blomster' },
    om: 'Haveært, som Mendel brugte. <i class="al">A</i> giver et protein, der tænder for det lilla farvestof. Proteinet fra <i class="al">a</i> virker ikke.'
  },
  albinisme: {
    navn: 'Albinisme', x: false,
    mor: ['AA', 'Aa', 'aa'], far: ['AA', 'Aa', 'aa'], start: ['Aa', 'Aa'],
    morNavn: 'Mor', farNavn: 'Far',
    aeg: 'ægceller', saed: 'sædceller', afkom: 'Barnet', ny: 'Nyt barn ›', antal: ['barn', 'børn'],
    faenotyper: { dom: 'danner pigment', rec: 'albinisme' },
    om: '<i class="al">A</i> giver <a href="enzymer.html#niveau=c">enzymet</a> tyrosinase, der skal til for at danne melanin. Én virksom allel er nok. Der findes også andre former for albinisme.'
  },
  farvesyn: {
    navn: 'Farvesyn', x: true,
    mor: ['AA', 'Aa', 'aa'], far: ['AY', 'aY'], start: ['Aa', 'AY'],
    morNavn: 'Mor', farNavn: 'Far',
    aeg: 'ægceller', saed: 'sædceller', afkom: 'Barnet', ny: 'Nyt barn ›', antal: ['barn', 'børn'],
    faenotyper: {
      'pige-dom': 'pige, normalt farvesyn', 'dreng-dom': 'dreng, normalt farvesyn',
      'pige-rec': 'pige, rødgrøn farveblind', 'dreng-rec': 'dreng, rødgrøn farveblind'
    },
    om: '<strong>X-bunden</strong> arv: genet sidder på X, og en mand har kun ét. Cirkel er pige, firkant dreng, fyldt er farveblind, prik er bærer.'
  }
};

export function faenotype(egenskab, g){
  const e = EGENSKABER[egenskab];
  const rec = !g.includes('A');
  const koen = e.x ? (g.includes('Y') ? 'dreng' : 'pige') : null;
  const id = (koen ? koen + '-' : '') + (rec ? 'rec' : 'dom');
  return { id, navn: e.faenotyper[id], rec, koen, baerer: g.includes('A') && g.includes('a') };
}

/* forventet andel af hver fænotype, 0-1 */
export function forventet(egenskab, mor, far){
  const andel = Object.fromEntries(Object.keys(EGENSKABER[egenskab].faenotyper).map(id => [id, 0]));
  const felter = kryds(mor, far);
  felter.forEach(f => andel[faenotype(egenskab, f.barn).id] += 1 / felter.length);
  return andel;
}

/* genotypen som html; alleler står i kursiv (class al), og på X står allelen hævet */
export const genoHTML = (g, x) => !x ? `<i class="al">${g}</i>`
  : [...g].map(a => a === 'Y' ? 'Y' : `X<sup><i class="al">${a}</i></sup>`).join('');
