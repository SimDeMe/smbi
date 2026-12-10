// Fanen «Begreberne»: ni korte trin fra cellen til dominant og recessiv, hvert
// med én figur og få sætninger. Figuren er én svg, hvor lagene glider og toner
// over i hinanden (CSS-overgange), så eleven kan se, hvor det næste kommer fra:
// kromosomerne ligger i kernen, generne sidder på kromosomerne, og allelerne er
// udgaver af ét gen.
//
// Eksemplet er albinisme: genet for enzymet tyrosinase (det ligger på kromosom
// 11). A giver et virksomt enzym, a et, der ikke virker. Der findes også andre
// former for albinisme; dem ser vi bort fra her, som i resten af simuleringen.
import { ny, ikon } from './figur.js';
import { samlet, faenotype } from './model.js';

const el = id => document.getElementById(id);
const BLAEK = '#17211F';
const OPHAV = { mor: '#F7A8BF', far: '#8FD0F2' };
const NEUTRAL = '#E4DCEE';                    // før parrene er fundet: ukendt ophav
const ALLEL = { A: '#FFB300', a: '#FFFFFF' };
const HUD = '#FDE6D8';
const STREG = { stroke: BLAEK, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
const TYND = { stroke: BLAEK, 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' };

const TRIN = [
  { kort: 'Cellen', titel: 'Cellen og DNA',
    tekst: () => 'Kroppen er bygget af celler. Næsten alle har en <strong>cellekerne</strong>, og i den ligger arvematerialet, <strong>DNA</strong>.' },
  { kort: 'Kromosomer', titel: 'Kromosomer',
    tekst: () => 'DNA’et er delt i lange stykker, der hedder <strong>kromosomer</strong>. Når cellen skal dele sig, pakkes de tæt sammen. Så kan man se dem i et mikroskop.' },
  { kort: 'Gener', titel: 'Gener',
    tekst: () => 'Langs hvert kromosom sidder mange <strong>gener</strong>. Et gen er et stykke DNA med opskriften på ét protein. Det gule gen er opskriften på tyrosinase: et enzym, der laver farvestoffet melanin i hud, hår og øjne.' },
  { kort: 'Par', titel: 'Kromosompar',
    tekst: () => 'Mennesker er <strong>diploide</strong>: kromosomerne findes i <strong>par</strong>, 23 par i alt. I hvert par kommer det ene kromosom fra mor og det andet fra far.' },
  { kort: 'Alleler', titel: 'Alleler',
    tekst: () => 'De to kromosomer i et par har de samme gener på de samme steder. Men et gen kan findes i flere udgaver, <strong>alleler</strong>. Allelen <i class="al">A</i> giver tyrosinase, der virker. Allelen <i class="al">a</i> giver tyrosinase, der ikke virker.' },
  { kort: 'Genotype', titel: 'Genotype',
    tekst: () => 'Du har altså to alleler af genet, én fra hver forælder. Tilsammen er de din <strong>genotype</strong>. To ens alleler kaldes <strong>homozygot</strong>, to forskellige <strong>heterozygot</strong>. Skift allelerne.' },
  { kort: 'Fænotype', titel: 'Fænotype',
    tekst: () => 'Generne er opskrifter på proteiner, og proteinerne former kroppen. Det, man kan se eller måle, er <strong>fænotypen</strong>: her, om kroppen kan danne farvestoffet melanin.' },
  { kort: 'Dominant', titel: 'Dominant og recessiv',
    tekst: s => s.alle
      ? '<i class="al">Aa</i> danner pigment ligesom <i class="al">AA</i>: ét <i class="al">A</i> er nok. <i class="al">A</i> er <strong>dominant</strong>. <i class="al">a</i> er <strong>recessiv</strong>: den viser sig kun, når der ikke er et <i class="al">A</i>. En person med <i class="al">Aa</i> er rask, men <strong>bærer</strong> af <i class="al">a</i>.'
      : 'Prøv alle tre genotyper med knapperne eller kortene. Hvilke giver albinisme, og hvilke gør ikke?' },
  { kort: 'Overblik', titel: 'Overblik',
    tekst: () => 'Sådan hænger begreberne sammen. Men hvilke alleler får et barn, når to forældre får børn? Det viser næste fane.' }
];
const SIDST = TRIN.length - 1;

/* ── Små tegninger ───────────────────────────────────── */

/* et kromosom med centrum i (0,0), lodret, bredde 2w og højde h; c er
   centromerens plads */
const kromSti = (w, h, c) => {
  const t = h / 2 - w, n = w * 0.45;
  return `M${-w},${-t} A${w},${w} 0 0 1 ${w},${-t} L${w},${c - 5} L${n},${c} L${w},${c + 5} L${w},${t} ` +
         `A${w},${w} 0 0 1 ${-w},${t} L${-w},${c + 5} L${-n},${c} L${-w},${c - 5} Z`;
};
let klipNr = 0;
/* kromosomet med mørke bånd; giver kroppen tilbage, så farven kan skiftes */
function kromosom(g, { w, h, c, baand, fyld, streg = 2.5 }){
  const d = kromSti(w, h, c), id = 'bg-klip-' + (++klipNr);
  ny(ny(g, 'clipPath', { id }), 'path', { d });
  const krop = ny(g, 'path', { d, class: 'krop', ...STREG, 'stroke-width': streg });
  krop.style.fill = fyld;
  const b = ny(g, 'g', { 'clip-path': `url(#${id})` });
  for (const [y, hh] of baand) ny(b, 'rect', { x: -w, y: y - hh / 2, width: 2 * w, height: hh, fill: 'rgba(23,33,31,.2)' });
  ny(g, 'path', { d, fill: 'none', ...STREG, 'stroke-width': streg });
  return krop;
}

/* et enzym med en lomme (virker) eller foldet forkert (virker ikke) */
const ENZYM = 'M-8,-24 L0,-9 L8,-24 C26,-22 32,-6 30,8 C28,24 14,30 0,30 C-14,30 -28,24 -30,8 C-32,-6 -26,-22 -8,-24 Z';
const FORKERT = 'M-26,-14 C-10,-30 12,-18 22,-24 C34,-10 24,4 32,16 C20,30 4,20 -8,30 C-26,26 -20,10 -32,2 C-34,-6 -30,-10 -26,-14 Z';

function tilfaeldig(froe){
  let s = froe;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}
/* DNA i en kerne, der ikke deler sig: lange tråde, man ikke kan skelne */
function kromatin(g, r){
  const t = tilfaeldig(11);
  const punkt = () => { const v = t() * 2 * Math.PI, a = Math.sqrt(t()) * r; return [Math.cos(v) * a, Math.sin(v) * a]; };
  for (let i = 0; i < 9; i++){
    let [x, y] = punkt();
    let d = `M${x.toFixed(1)},${y.toFixed(1)}`;
    for (let j = 0; j < 4; j++){
      const [x1, y1] = punkt(), [x2, y2] = punkt();
      d += ` Q${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
    }
    ny(g, 'path', { d, fill: 'none', stroke: '#9B7FC0', 'stroke-width': 3.2, 'stroke-linecap': 'round', opacity: .85 });
  }
}

/* et lille menneske, ca. 90 bredt og 230 højt med fødderne i y = 0 */
function menneske(g){
  ny(g, 'circle', { cx: 0, cy: -200, r: 25, fill: HUD, ...STREG });
  ny(g, 'path', { d: 'M-34,-165 C-14,-171 14,-171 34,-165 C44,-160 47,-150 47,-138 L47,-70 C47,-62 35,-62 35,-70 L35,-128 ' +
    'L31,-128 L31,-2 C31,6 7,6 7,-2 L7,-70 L-7,-70 L-7,-2 C-7,6 -31,6 -31,-2 L-31,-128 L-35,-128 L-35,-70 ' +
    'C-35,-62 -47,-62 -47,-70 L-47,-138 C-47,-150 -44,-160 -34,-165 Z', fill: HUD, ...STREG });
}

/* en etiket med en streg hen til det, den peger på */
function etiket(g, tekst, [x, y], [tx, ty], anker = 'start', klasse = 'navn'){
  ny(g, 'path', { d: `M${x},${y} L${tx},${ty}`, ...TYND });
  ny(g, 'circle', { cx: tx, cy: ty, r: 3, fill: BLAEK });
  const dx = anker === 'start' ? 5 : anker === 'end' ? -5 : 0;
  return ny(g, 'text', { x: x + dx, y: y + 5, class: klasse, 'text-anchor': anker }, tekst);
}

/* ── Kernen: fire af de 23 par ──────────────────────── */
// Par 1 (det andet) er det med genet for tyrosinase. Båndene sidder ens på
// de to kromosomer i et par, for de har de samme gener.
const PAR = [
  { h: 104, c: -14, baand: [[-34, 7], [4, 9], [30, 6]] },
  { h: 88, c: -22, baand: [[-4, 7], [16, 6], [30, 5]] },
  { h: 70, c: -12, baand: [[-24, 5], [8, 7], [22, 5]] },
  { h: 54, c: -14, baand: [[2, 6], [16, 5]] }
];
const KW = 10;
// spredt i kernen (x, y, drejning); par 1's kromosom fra mor ligger vandret, for
// det er dét, figuren zoomer ind på bagefter
const SPREDT = [
  [-62, -48, 35], [58, 50, -30], [30, -62, 90], [-48, 66, -70],
  [-98, 18, 8], [96, -12, -14], [8, 14, 120], [-6, -104, 95]
];
const PARRET = (j, side) => [-105 + 70 * j + (side ? 14 : -14), 0, 0];
const ZOOM = { x: 30, y: -62 };               // par 1's kromosom fra mor, spredt

/* CSS-transformer med samme opbygning, så de kan glide over i hinanden */
const T = (x, y, k = 1, ox = 0, oy = 0) =>
  `translate(${x}px,${y}px) scale(${k}) translate(${-ox}px,${-oy}px)`;
const KT = (x, y, r) => `translate(${x}px,${y}px) rotate(${r}deg)`;

export function startBegreber({ naarTrin, videre }){
  const svg = el('bg-scene');
  svg.classList.add('stille');
  const lag = (klasse = '') => ny(svg, 'g', { class: 'lag ' + klasse });
  const tilstand = { mor: 'A', far: 'a', proevet: new Set(), alle: false };
  let trin = 0, vist = -1;

  /* menneske og zoomkile */
  const krop = lag();
  menneske(ny(krop, 'g', { transform: 'translate(92 280)' }));
  ny(krop, 'circle', { cx: 120, cy: 150, r: 11, fill: 'none', ...STREG });
  ny(krop, 'path', { d: 'M120,139 L298,72 M120,161 L298,228', ...TYND, 'stroke-dasharray': '5 5', stroke: '#566B68' });

  /* cellen, kernen og kromosomerne */
  const kerne = lag();
  ny(kerne, 'ellipse', { rx: 250, ry: 195, fill: HUD, ...STREG, 'stroke-width': 4 });
  ny(kerne, 'circle', { r: 140, fill: '#FFF3DC', ...STREG, 'stroke-width': 4 });
  const traade = ny(kerne, 'g', { class: 'lag' });
  kromatin(traade, 112);
  const kromosomer = [];
  PAR.forEach((p, j) => ['mor', 'far'].forEach((ophav, side) => {
    const g = ny(kerne, 'g', { class: 'kr' });
    const krp = kromosom(g, { w: KW, h: p.h, c: p.c, baand: p.baand, fyld: NEUTRAL, streg: 2.2 });
    kromosomer.push({ g, krop: krp, ophav, spredt: SPREDT[j * 2 + side], parret: PARRET(j, side) });
  }));

  /* trin 3: genet på kromosomet og DNA'et i genet */
  const gen = lag();
  {
    const k = ny(gen, 'g', { transform: 'translate(320 115) rotate(90)' });
    // tegnet lodret og drejet som kromosomet i kernen: et bånd i y ender i x = -y
    const baand = [[-215, 14], [-180, 22], [-140, 10], [-95, 18], [-20, 12], [20, 24], [70, 10], [165, 12], [200, 20], [230, 10]]
      .map(([y, h]) => [-y, h]);
    kromosom(k, { w: 22, h: 500, c: 60, baand, fyld: NEUTRAL, streg: 3 });
    ny(k, 'rect', { x: -22, y: -133, width: 44, height: 26, fill: ALLEL.A, ...STREG });
    // fra genet ned til DNA'et
    ny(gen, 'path', { d: 'M427,137 L300,200 M453,137 L600,200', ...TYND, 'stroke-dasharray': '5 5', stroke: '#566B68' });
    const helix = ny(gen, 'g');
    const y0 = 232, A = 17, P = 62;
    for (let x = 304; x <= 596; x += 9){
      const f = Math.sin((x - 300) / P * 2 * Math.PI);
      ny(helix, 'line', { x1: x, y1: y0 - A * f, x2: x, y2: y0 + A * f, stroke: '#D39A00', 'stroke-width': 3 });
    }
    for (const fortegn of [1, -1]){
      let d = '';
      for (let x = 300; x <= 600; x += 3) d += (d ? ' L' : 'M') + x + ',' + (y0 - fortegn * A * Math.sin((x - 300) / P * 2 * Math.PI)).toFixed(1);
      ny(helix, 'path', { d, fill: 'none', stroke: BLAEK, 'stroke-width': 3.2, 'stroke-linecap': 'round' });
    }
    etiket(gen, 'kromosom', [96, 190], [116, 137]);
    etiket(gen, 'genet for tyrosinase', [424, 50], [440, 92], 'end');
    ny(gen, 'text', { x: 288, y: 238, class: 'navn', 'text-anchor': 'end' }, 'DNA');
  }

  /* trin 5-8: kromosomparret med genet for tyrosinase */
  const par = lag();
  const locus = {};
  {
    const baand = [[-100, 8], [-20, 10], [12, 14], [45, 8], [72, 12], [98, 8]];
    for (const [ophav, x] of [['mor', 286], ['far', 354]]){
      const g = ny(par, 'g', { transform: `translate(${x} 150)` });
      kromosom(g, { w: 20, h: 230, c: -40, baand, fyld: OPHAV[ophav], streg: 3 });
      const boks = ny(g, 'g', { class: 'locus', role: 'button', tabindex: -1 });
      const r = ny(boks, 'rect', { x: -27, y: -78, width: 54, height: 32, rx: 8, ...STREG, 'stroke-width': 3 });
      const t = ny(boks, 'text', { y: -54, class: 'bg-allel', 'text-anchor': 'middle' });
      ny(g, 'text', { y: -124, class: 'under', 'text-anchor': 'middle' }, 'fra ' + ophav);
      boks.addEventListener('click', () => skift(ophav));
      boks.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); skift(ophav); }
      });
      locus[ophav] = { boks, r, t };
    }
  }
  const parNote = ny(par, 'g', { class: 'lag' });
  ny(parNote, 'path', { d: 'M381,88 L420,88', ...TYND, 'stroke-dasharray': '4 4' });
  ny(parNote, 'path', { d: 'M259,88 L220,88', ...TYND, 'stroke-dasharray': '4 4' });
  ny(parNote, 'text', { x: 428, y: 84, class: 'navn' }, 'samme gen,');
  ny(parNote, 'text', { x: 428, y: 104, class: 'navn' }, 'samme sted');
  ny(parNote, 'text', { x: 212, y: 84, class: 'navn', 'text-anchor': 'end' }, 'to alleler:');
  ny(parNote, 'text', { x: 212, y: 104, class: 'navn', 'text-anchor': 'end' }, 'A og a');

  /* trin 6: genotypen */
  const geno = lag();
  ny(geno, 'text', { x: 262, y: 162, class: 'bg-pil', 'text-anchor': 'middle' }, '→');
  ny(geno, 'text', { x: 445, y: 72, class: 'under', 'text-anchor': 'middle' }, 'genotype');
  const genoTekst = ny(geno, 'text', { x: 445, y: 162, class: 'bg-geno', 'text-anchor': 'middle' });
  const genoType = ny(geno, 'text', { x: 445, y: 210, class: 'navn', 'text-anchor': 'middle' });
  const genoForkl = ny(geno, 'text', { x: 445, y: 234, class: 'under', 'text-anchor': 'middle' });

  /* trin 7: fra gen til fænotype */
  const kaede = lag();
  const enzymer = {};
  let melanin, prikker, melaninTekst, ansigt, ansigtTekst;
  {
    for (const [x, t] of [[236, '→'], [362, '→'], [482, '→']])
      ny(kaede, 'text', { x, y: 160, class: 'bg-pil', 'text-anchor': 'middle' }, t);
    for (const [x, t] of [[140, 'genotype'], [300, 'protein'], [420, 'farvestof'], [552, 'fænotype']])
      ny(kaede, 'text', { x, y: 290, class: 'under fed', 'text-anchor': 'middle' }, t);
    for (const [ophav, y] of [['mor', 92], ['far', 196]]){
      const g = ny(kaede, 'g', { transform: `translate(300 ${y})` });
      const virker = ny(g, 'path', { d: ENZYM, fill: '#FF6A3D', ...STREG });
      const ikke = ny(g, 'path', { d: FORKERT, fill: '#C2CBC6', ...STREG, 'stroke-dasharray': '6 4' });
      const t = ny(g, 'text', { y: 50, class: 'lille', 'text-anchor': 'middle' });
      enzymer[ophav] = { virker, ikke, t };
    }
    melanin = ny(kaede, 'g', { transform: 'translate(420 146)' });
    ny(melanin, 'circle', { r: 46, fill: '#FFF3DC', ...STREG });
    prikker = ny(melanin, 'g');
    const t = tilfaeldig(5);
    for (let i = 0; i < 16; i++){
      const v = t() * 2 * Math.PI, a = 8 + Math.sqrt(t()) * 28;
      ny(prikker, 'circle', { cx: Math.cos(v) * a, cy: Math.sin(v) * a, r: 4.6, fill: '#4A2E1C' });
    }
    melaninTekst = ny(kaede, 'text', { x: 420, y: 216, class: 'lille', 'text-anchor': 'middle' });
    ansigt = ny(kaede, 'g', { transform: 'translate(552 132) scale(2)' });
    ansigtTekst = ny(kaede, 'text', { x: 552, y: 216, class: 'lille', 'text-anchor': 'middle' });
  }

  /* trin 8: de tre genotyper som kort */
  const kort = lag();
  const KORT = { AA: ['A', 'A'], Aa: ['A', 'a'], aa: ['a', 'a'] };
  const kortene = Object.entries(KORT).map(([g, [m, f]], i) => {
    const x = 330 + i * 115;
    const k = ny(kort, 'g', { class: 'kort', role: 'button', tabindex: -1, transform: `translate(${x} 0)` });
    ny(k, 'rect', { x: -48, y: 46, width: 104, height: 206, rx: 14, class: 'skygge' });
    const ramme = ny(k, 'rect', { x: -52, y: 42, width: 104, height: 206, rx: 14, class: 'ramme' });
    ny(k, 'text', { y: 84, class: 'bg-geno lille-geno', 'text-anchor': 'middle' }, g);
    const ukendt = ny(k, 'text', { y: 168, class: 'bg-spg', 'text-anchor': 'middle' }, '?');
    const kendt = ny(k, 'g');
    ikon(ny(kendt, 'g', { transform: 'translate(0 142) scale(1.4)' }), 'albinisme', g);
    ny(kendt, 'text', { y: 206, class: 'under', 'text-anchor': 'middle' }, faenotype('albinisme', g).rec ? 'albinisme' : 'pigment');
    ny(kendt, 'text', { y: 230, class: 'lille', 'text-anchor': 'middle' }, g === 'Aa' ? 'heterozygot' : 'homozygot');
    const baerer = ny(k, 'text', { y: 274, class: 'navn', 'text-anchor': 'middle' }, 'bærer');
    k.addEventListener('click', () => saetGeno(m, f));
    k.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); saetGeno(m, f); }
    });
    return { g, k, ramme, ukendt, kendt, baerer };
  });
  const kortNote = ny(kort, 'text', { x: 445, y: 28, class: 'lille', 'text-anchor': 'middle' },
    'Dominant betyder ikke stærkest eller mest almindelig.');

  /* trin 9: overblik */
  const overblik = lag();
  const ov = {};
  {
    const X = [72, 196, 320, 444, 568];
    for (let i = 0; i < 4; i++) ny(overblik, 'text', { x: (X[i] + X[i + 1]) / 2, y: 136, class: 'bg-pil lille-pil', 'text-anchor': 'middle' }, '→');
    const c = ny(overblik, 'g', { transform: `translate(${X[0]} 128)` });
    ny(c, 'ellipse', { rx: 54, ry: 44, fill: HUD, ...STREG });
    ny(c, 'circle', { r: 26, fill: '#FFF3DC', ...STREG });
    kromatin(ny(c, 'g', { transform: 'scale(.2)' }), 105);
    for (const [ophav, dx] of [['mor', -13], ['far', 13]]){
      const g = ny(overblik, 'g', { transform: `translate(${X[1] + dx} 128)` });
      kromosom(g, { w: 9, h: 104, c: -18, baand: [[-8, 5], [14, 6], [32, 5]], fyld: OPHAV[ophav], streg: 2.2 });
      ov[ophav] = ny(g, 'rect', { x: -12, y: -36, width: 24, height: 13, rx: 4, ...STREG, 'stroke-width': 2 });
    }
    for (const [ophav, dx] of [['mor', -21], ['far', 21]]){
      const g = ny(overblik, 'g', { transform: `translate(${X[2] + dx} 128)` });
      ny(g, 'rect', { x: -11, y: -38, width: 22, height: 76, rx: 11, fill: OPHAV[ophav], ...STREG, 'stroke-width': 2 });
      const r = ny(g, 'rect', { x: -18, y: -15, width: 36, height: 30, rx: 7, ...STREG, 'stroke-width': 2.5 });
      const t = ny(g, 'text', { y: 8, class: 'bg-allel', 'text-anchor': 'middle' });
      ov['gen-' + ophav] = { r, t };
    }
    ov.geno = ny(overblik, 'text', { x: X[3], y: 142, class: 'bg-geno mellem-geno', 'text-anchor': 'middle' });
    ov.ansigt = ny(overblik, 'g', { transform: `translate(${X[4]} 122) scale(1.6)` });
    const navne = [['celle', 'kerne med DNA'], ['kromosompar', 'ét fra mor, ét fra far'], ['gen', 'to alleler'], ['genotype', ''], ['fænotype', '']];
    ov.under = navne.map(([a, b], i) => {
      ny(overblik, 'text', { x: X[i], y: 214, class: 'navn', 'text-anchor': 'middle' }, a);
      return ny(overblik, 'text', { x: X[i], y: 236, class: 'lille', 'text-anchor': 'middle' }, b);
    });
  }

  /* etiketterne til de første trin */
  const navne = [lag(), lag(), null, lag()];
  etiket(navne[0], 'celle', [556, 52], [498, 76]);
  etiket(navne[0], 'cellekerne', [548, 150], [478, 150]);
  etiket(navne[0], 'DNA', [556, 244], [432, 182]);
  etiket(navne[1], 'kromosom', [510, 48], [397, 128]);
  {
    const n = navne[3];
    ny(n, 'rect', { x: 18, y: 26, width: 14, height: 22, rx: 6, fill: OPHAV.mor, ...STREG });
    ny(n, 'text', { x: 40, y: 43, class: 'navn' }, 'fra mor');
    ny(n, 'rect', { x: 18, y: 58, width: 14, height: 22, rx: 6, fill: OPHAV.far, ...STREG });
    ny(n, 'text', { x: 40, y: 75, class: 'navn' }, 'fra far');
    etiket(n, 'et kromosompar', [150, 264], [210, 208], 'end');
    ny(n, 'text', { x: 632, y: 292, class: 'lille', 'text-anchor': 'end' }, 'Her ses 4 af de 23 par.');
  }

  /* trinknapperne */
  const knapper = TRIN.map((t, i) => {
    const li = el('bg-trin').appendChild(document.createElement('li'));
    const b = li.appendChild(document.createElement('button'));
    b.type = 'button';
    b.innerHTML = `<span class="nr">${i + 1}</span><span class="navn">${t.kort}</span>`;
    b.setAttribute('aria-label', `${i + 1}. ${t.titel}`);
    b.addEventListener('click', () => gaaTil(i));
    return b;
  });
  const set = new Set([0]);

  const geno_ = () => samlet(tilstand.mor, tilstand.far);

  function opdaterAlleler(){
    const g = geno_(), f = faenotype('albinisme', g);
    for (const ophav of ['mor', 'far']){
      const a = tilstand[ophav];
      locus[ophav].r.style.fill = ALLEL[a];
      locus[ophav].t.textContent = a;
      locus[ophav].boks.setAttribute('aria-label', `Allel fra ${ophav}: ${a}. Klik for at skifte.`);
      const e = enzymer[ophav];
      e.virker.style.opacity = a === 'A' ? 1 : 0;
      e.ikke.style.opacity = a === 'A' ? 0 : 1;
      e.t.textContent = a === 'A' ? 'A: virker' : 'a: virker ikke';
      ov[ophav].style.fill = ALLEL[a];
      ov['gen-' + ophav].r.style.fill = ALLEL[a];
      ov['gen-' + ophav].t.textContent = a;
    }
    genoTekst.textContent = g;
    const homo = g[0] === g[1];
    genoType.textContent = homo ? 'homozygot' : 'heterozygot';
    genoForkl.textContent = homo ? 'to ens alleler' : 'to forskellige alleler';
    prikker.style.opacity = f.rec ? 0 : 1;
    melaninTekst.textContent = f.rec ? 'intet melanin' : 'melanin';
    ansigt.textContent = '';
    ikon(ansigt, 'albinisme', g);
    ansigtTekst.textContent = f.navn;
    ov.geno.textContent = g;
    ov.ansigt.textContent = '';
    ikon(ov.ansigt, 'albinisme', g);
    ov.under[3].textContent = homo ? 'homozygot' : 'heterozygot';
    ov.under[4].textContent = f.navn;

    if (trin === 7) tilstand.proevet.add(g);
    const foer = tilstand.alle;
    tilstand.alle = tilstand.proevet.size === 3;
    kortene.forEach(k => {
      const proevet = tilstand.proevet.has(k.g);
      k.k.classList.toggle('valgt', k.g === g);
      k.ukendt.style.opacity = proevet ? 0 : 1;
      k.kendt.style.opacity = proevet ? 1 : 0;
      k.baerer.style.opacity = tilstand.alle && k.g === 'Aa' ? 1 : 0;
      k.k.setAttribute('aria-label', `Genotype ${k.g}` + (proevet ? `: ${faenotype('albinisme', k.g).navn}` : ''));
    });
    kortNote.style.opacity = tilstand.alle ? 1 : 0;
    document.querySelectorAll('[data-bg-allel]').forEach(b =>
      b.setAttribute('aria-pressed', tilstand[b.dataset.bgAllel] === b.dataset.a ? 'true' : 'false'));
    el('bg-status').textContent = trin >= 5 && trin <= 7
      ? `Genotype ${g}, ${homo ? 'homozygot' : 'heterozygot'}. Fænotype: ${f.navn}.` : '';
    if (trin === 7 && tilstand.alle !== foer) visTekst();
  }

  function skift(ophav){
    if (trin < 5 || trin > 7) return;
    tilstand[ophav] = tilstand[ophav] === 'A' ? 'a' : 'A';
    opdaterAlleler();
  }
  function saetGeno(m, f){
    tilstand.mor = m; tilstand.far = f;
    opdaterAlleler();
  }

  function visTekst(){
    el('bg-nr').textContent = `${trin + 1} af ${TRIN.length}`;
    el('bg-titel').textContent = TRIN[trin].titel;
    el('bg-tekst').innerHTML = TRIN[trin].tekst(tilstand);
  }

  const saet = (n, t, o) => { if (t) n.style.transform = t; if (o !== undefined) n.style.opacity = o; };

  function tegn(){
    const i = trin;
    // cellen og kernen: ud mod højre ved siden af mennesket, så midt i,
    // zoom ind på ét kromosom, tilbage, og zoom ind på parret med genet
    const K2 = 500 / PAR[1].h, K4 = 230 / PAR[1].h;
    const kerneT = [
      T(400, 150, 0.55), T(320, 150, 0.68),
      T(320 - K2 * ZOOM.x, 115 - K2 * ZOOM.y, K2), T(320, 150, 1)
    ][i] ?? T(320 + K4 * 35, 150, K4);
    saet(kerne, kerneT, i === 2 || i >= 4 ? 0 : 1);
    saet(krop, null, i === 0 ? 1 : 0);
    saet(traade, null, i === 0 ? 1 : 0);
    kromosomer.forEach(k => {
      const [x, y, r] = i >= 3 ? k.parret : k.spredt;
      k.g.style.transform = KT(x, y, r);
      k.g.style.opacity = i === 0 ? 0 : 1;
      k.krop.style.fill = i >= 3 ? OPHAV[k.ophav] : NEUTRAL;
    });
    const ind = { x: 320 + 0.68 * ZOOM.x, y: 150 + 0.68 * ZOOM.y, k: 0.68 * PAR[1].h / 500 };
    saet(gen, i === 2 ? T(320, 115, 1, 320, 115) : T(ind.x, ind.y, ind.k, 320, 115), i === 2 ? 1 : 0);
    saet(par, i < 4 ? T(285, 150, PAR[1].h / 230, 320, 150) : i === 4 ? T(320, 150, 1, 320, 150) : T(140, 150, 0.95, 320, 150),
      i >= 4 && i <= 7 ? 1 : 0);
    saet(parNote, null, i === 4 ? 1 : 0);
    saet(geno, null, i === 5 ? 1 : 0);
    saet(kaede, null, i === 6 ? 1 : 0);
    saet(kort, null, i === 7 ? 1 : 0);
    saet(overblik, null, i === 8 ? 1 : 0);
    navne.forEach((n, j) => n && saet(n, null, i === j ? 1 : 0));

    // kun det, der ses, kan klikkes og nås med tastaturet
    const aktiv = i >= 5 && i <= 7;
    for (const o of ['mor', 'far']){
      locus[o].boks.setAttribute('tabindex', aktiv ? 0 : -1);
      locus[o].boks.classList.toggle('klik', aktiv);
      if (aktiv) locus[o].boks.removeAttribute('aria-hidden'); else locus[o].boks.setAttribute('aria-hidden', 'true');
    }
    kortene.forEach(k => {
      k.k.setAttribute('tabindex', i === 7 ? 0 : -1);
      if (i === 7) k.k.removeAttribute('aria-hidden'); else k.k.setAttribute('aria-hidden', 'true');
    });
    svg.querySelectorAll('.lag').forEach(n => n.classList.toggle('af', n.style.opacity === '0'));
  }

  function vis(){
    if (trin === 7) tilstand.proevet.add(geno_());
    set.add(trin);
    tegn();
    opdaterAlleler();
    visTekst();
    el('bg-valg').classList.toggle('skjult', !(trin >= 5 && trin <= 7));
    el('bg-valg').toggleAttribute('inert', !(trin >= 5 && trin <= 7));
    knapper.forEach((b, j) => {
      if (j === trin) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('set', set.has(j));
    });
    el('bg-forrige').disabled = trin === 0;
    el('bg-naeste').textContent = trin === SIDST ? 'Nedarvningen ›' : 'Næste ›';
    if (svg.classList.contains('stille')) requestAnimationFrame(() => requestAnimationFrame(() => svg.classList.remove('stille')));
  }

  function gaaTil(i){
    const ny_ = Math.max(0, Math.min(SIDST, i));
    if (ny_ === trin && vist === trin) return;
    trin = vist = ny_;
    vis();
    naarTrin(trin);
  }

  el('bg-forrige').addEventListener('click', () => gaaTil(trin - 1));
  el('bg-naeste').addEventListener('click', () => trin === SIDST ? videre() : gaaTil(trin + 1));
  document.querySelectorAll('[data-bg-allel]').forEach(b => b.addEventListener('click', () => {
    tilstand[b.dataset.bgAllel] = b.dataset.a;
    opdaterAlleler();
  }));
  // piletasterne bladrer, når fokus er i fanen (men ikke i et tekstfelt)
  el('del-begreber').addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight' && trin < SIDST){ e.preventDefault(); gaaTil(trin + 1); }
    if (e.key === 'ArrowLeft' && trin > 0){ e.preventDefault(); gaaTil(trin - 1); }
  });

  return {
    vis(i){
      const n = Number.isInteger(i) ? Math.max(0, Math.min(SIDST, i)) : 0;
      if (n === vist) return;
      trin = vist = n;
      vis();
    }
  };
}
