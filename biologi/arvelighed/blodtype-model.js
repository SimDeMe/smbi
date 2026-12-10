// Blodtyper: ABO er ét gen med tre alleler, Iᴬ, Iᴮ og i. En genotype skrives med
// to tegn, hvor 'A' er Iᴬ, 'B' er Iᴮ og 'i' er i: 'AA', 'Ai', 'AB', 'BB', 'Bi'
// og 'ii'. Iᴬ og Iᴮ er codominante, i er recessiv.
//
// Rhesus (RhD) er et andet gen på et andet kromosom: D (dominant) giver
// D-antigenet, d giver intet. Genotyperne skrives 'DD', 'Dd' og 'dd'.
//
// Forenklinger som i resten af simuleringen: ét gen ad gangen, de to kønsceller
// fra hver forælder er lige hyppige, og alle kombinationer er lige sandsynlige.
// Der findes undertyper af A (fx A1 og A2) og sjældne alleler; de er udeladt.

const ORDEN = { A: 0, B: 1, i: 2, D: 0, d: 1 };

/* de to alleler i fast rækkefølge: Iᴬ før Iᴮ før i, D før d */
export const samlet = (x, y) => ORDEN[x] <= ORDEN[y] ? x + y : y + x;

export const GENOTYPER = ['AA', 'Ai', 'AB', 'BB', 'Bi', 'ii'];
export const TYPER = ['A', 'B', 'AB', '0'];

/* hvilke antigener sidder der på de røde blodlegemer */
export const antigener = g => ({ A: g.includes('A'), B: g.includes('B'), D: g.includes('D') });

export function blodtype(g){
  const a = g.includes('A'), b = g.includes('B');
  return a && b ? 'AB' : a ? 'A' : b ? 'B' : '0';
}
export const rhesus = g => g.includes('D') ? '+' : '−';

/* krydsningsskemaet: rækker er mors kønsceller, kolonner fars */
export const kryds = (mor, far) =>
  [mor[0], mor[1]].flatMap(aeg => [far[0], far[1]].map(saed => ({ aeg, saed, barn: samlet(aeg, saed) })));

/* forventet andel af hver blodtype i procent */
export function fordeling(mor, far){
  const f = { A: 0, B: 0, AB: 0, 0: 0 };
  kryds(mor, far).forEach(k => f[blodtype(k.barn)] += 25);
  return f;
}

export const genotyperFor = type => GENOTYPER.filter(g => blodtype(g) === type);

/* som html og som ord til en skærmlæser; alleler står i kursiv (class al) */
export const allelHTML = a => a === 'A' || a === 'B' ? `I<sup>${a}</sup>` : a;
export const genoHTML = g => `<i class="al">${[...g].map(allelHTML).join('')}</i>`;
const ORD = { A: 'I A', B: 'I B', i: 'lille i', D: 'stort D', d: 'lille d' };
export const genoOrd = g => [...g].map(a => ORD[a]).join(', ');
