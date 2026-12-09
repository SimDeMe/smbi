// Tegninger: kromosomer, fænotypens symbol og den store figur med de fire trin.
// Tiden t løber fra 0 til 3: forældre, kønsceller, befrugtning og afkom. Den
// store figur og de fire små tegnes af samme funktion.
import { EGENSKABER, faenotype, samlet } from './model.js';

const NS = 'http://www.w3.org/2000/svg';
const BLAEK = '#17211F';
const OPHAV = { mor: '#F7A8BF', far: '#8FD0F2' };
const STREG = { stroke: BLAEK, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };

export function ny(foraelder, tag, attr = {}, tekst){
  const n = document.createElementNS(NS, tag);
  for (const k in attr) n.setAttribute(k, attr[k]);
  if (tekst !== undefined) n.textContent = tekst;
  foraelder.appendChild(n);
  return n;
}

const klem = x => Math.max(0, Math.min(1, x));
const blidt = x => { const k = klem(x); return k * k * (3 - 2 * k); };
const mellem = (a, b, k) => a + (b - a) * k;

/* genotypen i en svg-tekst; på X skrives allelen hævet */
export function genoSVG(tekst, g, x, fs){
  let tilbage = 0;
  for (const a of g){
    const paaX = x && a !== 'Y';
    ny(tekst, 'tspan', tilbage ? { dy: tilbage } : {}, paaX ? 'X' : a);
    tilbage = 0;
    if (paaX){
      ny(tekst, 'tspan', { dy: -0.4 * fs, 'font-size': 0.68 * fs }, a);
      tilbage = 0.4 * fs;
    }
  }
}

/* et kromosom med centrum i (0,0); farven viser, hvem det kommer fra */
function kromosom(g, ophav, allel, x){
  const h = allel === 'Y' ? 48 : 82, w = 11, t = h / 2 - w;
  ny(g, 'path', {
    d: `M${-w},${-t} A${w},${w} 0 0 1 ${w},${-t} L${w},-5 L6,0 L${w},5 L${w},${t} ` +
       `A${w},${w} 0 0 1 ${-w},${t} L${-w},5 L-6,0 L${-w},-5 Z`,
    fill: OPHAV[ophav], ...STREG
  });
  if (allel === 'Y'){
    ny(g, 'text', { y: 18, class: 'allel', 'text-anchor': 'middle' }, 'Y');
    return;
  }
  // allelens plads på kromosomet (locus)
  ny(g, 'rect', { x: -16, y: -31, width: 32, height: 23, rx: 6, fill: allel === 'A' ? '#FFB300' : '#FFFFFF', ...STREG });
  ny(g, 'text', { y: -13, class: 'allel', 'text-anchor': 'middle' }, allel);
  if (x) ny(g, 'text', { y: 30, class: 'allel lille', 'text-anchor': 'middle' }, 'X');
}

/* stamtavlens tegn: cirkel = kvinde, firkant = mand, fyldt = har egenskaben,
   prik = bærer. Ca. 44 × 44 med centrum i (0,0). */
export function stamtegn(g, mand, fyldt, baerer){
  const fyld = fyldt ? BLAEK : '#FFFFFF';
  if (mand) ny(g, 'rect', { x: -18, y: -18, width: 36, height: 36, fill: fyld, ...STREG });
  else ny(g, 'circle', { r: 20, fill: fyld, ...STREG });
  if (baerer) ny(g, 'circle', { r: 6, fill: BLAEK });
}

/* symbolet for en fænotype, ca. 44 × 44 med centrum i (0,0) */
export function ikon(g, egenskab, geno){
  const f = faenotype(egenskab, geno);
  if (egenskab === 'blomst'){
    for (let i = 0; i < 5; i++){
      const v = -Math.PI / 2 + i * 2 * Math.PI / 5;
      ny(g, 'circle', { cx: Math.cos(v) * 12, cy: Math.sin(v) * 12, r: 10.5, fill: f.rec ? '#FFFFFF' : '#9B4FC9', ...STREG });
    }
    ny(g, 'circle', { r: 6.5, fill: '#FFD54F', ...STREG });
  } else if (egenskab === 'albinisme'){
    ny(g, 'path', { d: 'M-20,22 C-20,8 -11,6 0,6 C11,6 20,8 20,22 Z', fill: '#7FC46B', ...STREG });
    ny(g, 'circle', { cy: -6, r: 14, fill: f.rec ? '#FDEDE8' : '#C98F62', ...STREG });
    ny(g, 'path', { d: 'M-15,-3 C-19,-27 19,-27 15,-3 C11,-12 4,-10 -2,-15 C-5,-9 -10,-9 -15,-3 Z', fill: f.rec ? '#FFFFFF' : '#4A2E1C', ...STREG });
  } else {
    stamtegn(g, f.koen === 'dreng', f.rec, f.baerer);
  }
}

/* ── Den store figur ─────────────────────────────────── */
const FORAELDER = { mor: 198, far: 438 }, CY = 158;
// ude i siderne, fri af forældrenes navne og fænotype
const GAMET = { mor: [[60, 90], [60, 222]], far: [[544, 90], [544, 222]] };
const MOEDE = { mor: [282, 152], far: [356, 152] };
const ZYGOTE = { x: 297, y: 150, mor: [270, 150], far: [324, 150] };
const SVAR = 502;                               // afkommets plads til højre

function byg(svg, medNavne, s){
  svg.textContent = '';
  const e = EGENSKABER[s.egenskab];
  const kendt = s.valg !== null;
  const valg = s.valg || { mor: 0, far: 0 };

  const navne = ny(svg, 'g'), celler = ny(svg, 'g'), kaldenavne = ny(svg, 'g');
  const zygote = ny(svg, 'circle', { cx: ZYGOTE.x, cy: ZYGOTE.y, r: 84, fill: '#FFF3DC', ...STREG });

  for (const p of ['mor', 'far']){
    const x = FORAELDER[p];
    ny(celler, 'circle', { cx: x, cy: CY, r: 86, fill: '#FFF3DC', ...STREG });
    if (!medNavne) continue;
    const navn = ny(navne, 'text', { x, y: 50, class: 'navn', 'text-anchor': 'middle' }, `${p === 'mor' ? e.morNavn : e.farNavn}: `);
    genoSVG(navn, s[p], e.x, 19);
    const i = ny(navne, 'g', { transform: `translate(${x - 70} 274) scale(.85)` });
    ikon(i, s.egenskab, s[p]);
    ny(navne, 'text', { x: x - 44, y: 280, class: 'under' },
      faenotype(s.egenskab, s[p]).navn.replace(/^(pige|dreng), /, ''));
    ny(kaldenavne, 'text', { x: GAMET[p][0][0], y: 161, class: 'under', 'text-anchor': 'middle' },
      p === 'mor' ? e.aeg : e.saed);
  }

  // hver forælders to kromosomer ender i hver sin kønscelle
  const gameter = [];
  for (const p of ['mor', 'far']){
    for (let i = 0; i < 2; i++){
      const g = ny(svg, 'g'), skal = ny(g, 'g');
      if (p === 'mor'){
        ny(skal, 'circle', { r: 49, fill: '#FFFFFF', ...STREG });
      } else if (s.egenskab === 'blomst'){
        ny(skal, 'circle', { r: 46, fill: '#FFF3B0', ...STREG, 'stroke-width': 5, 'stroke-dasharray': '2 8' });
        ny(skal, 'circle', { r: 43, fill: '#FFF3B0', ...STREG });
      } else {
        ny(skal, 'path', { d: 'M38,0 C50,-15 57,13 70,0 C78,-8 85,3 94,0', fill: 'none', ...STREG, 'stroke-width': 3.5 });
        ny(skal, 'ellipse', { rx: 39, ry: 47, fill: '#FFFFFF', ...STREG });
      }
      const k = ny(g, 'g');
      kromosom(k, p, s[p][i], e.x);

      const start = [FORAELDER[p] + (i ? 30 : -30), CY];
      const valgt = valg[p] === i;
      const trin = [
        { at: start, sk: 1, skal: 0, op: 1 },
        { at: GAMET[p][i], sk: 0.85, skal: 1, op: 1 }
      ];
      if (!kendt){
        trin.push(trin[1], { at: GAMET[p][i], sk: 0.85, skal: 1, op: 0 });
      } else {
        trin.push(
          { at: valgt ? MOEDE[p] : GAMET[p][i], sk: 0.85, skal: 1, op: valgt ? 1 : 0.18 },
          { at: valgt ? ZYGOTE[p] : GAMET[p][i], sk: valgt ? 1 : 0.85, skal: 0, op: valgt ? 1 : 0 });
      }
      gameter.push({ g, skal, k, trin });
    }
  }

  let spg = null, resultat = null;
  if (!kendt){
    spg = ny(svg, 'text', { x: ZYGOTE.x, y: 178, class: 'spg', 'text-anchor': 'middle' }, '?');
  } else if (medNavne){
    const barn = samlet(s.mor[valg.mor], s.far[valg.far]);
    resultat = ny(svg, 'g');
    const i = ny(resultat, 'g', { transform: `translate(${SVAR} 108) scale(1.9)` });
    ikon(i, s.egenskab, barn);
    const t = ny(resultat, 'text', { x: SVAR, y: 200, class: 'geno', 'text-anchor': 'middle' });
    genoSVG(t, barn, e.x, 34);
    ny(resultat, 'text', { x: SVAR, y: 232, class: 'under', 'text-anchor': 'middle' }, faenotype(s.egenskab, barn).navn);
  }

  return t => {
    const a = Math.min(2, Math.floor(t)), k = blidt(t - a);
    for (const d of gameter){
      const fra = d.trin[a], til = d.trin[a + 1];
      const x = mellem(fra.at[0], til.at[0], k), y = mellem(fra.at[1], til.at[1], k);
      d.g.setAttribute('transform', `translate(${x} ${y})`);
      d.g.setAttribute('opacity', mellem(fra.op, til.op, k));
      d.skal.setAttribute('opacity', mellem(fra.skal, til.skal, k));
      d.k.setAttribute('transform', `scale(${mellem(fra.sk, til.sk, k)})`);
    }
    celler.setAttribute('opacity', klem(1 - t * 1.4));
    navne.setAttribute('opacity', klem((2 - t) * 1.5));
    kaldenavne.setAttribute('opacity', klem(t * 2 - 1) * klem((2.4 - t) * 2.5));
    zygote.setAttribute('opacity', klem((t - 2.35) / 0.5));
    if (spg) spg.setAttribute('opacity', klem((t - (medNavne ? 1.5 : 1.9)) * 4));
    if (resultat) resultat.setAttribute('opacity', klem((t - 2.55) / 0.45));
  };
}

/* Giver en funktion, der tegner tidspunktet t. s er {egenskab, mor, far, valg},
   hvor valg er den kønscelle fra hver, der mødes, eller null før lodtrækningen. */
export function figur(svg, medNavne){
  let noegle = '', tegn = null;
  return (t, s) => {
    const n = [s.egenskab, s.mor, s.far, s.valg ? `${s.valg.mor}${s.valg.far}` : '-'].join();
    if (n !== noegle){ noegle = n; tegn = byg(svg, medNavne, s); }
    tegn(t);
  };
}

/* fænotypens symbol som et lille svg-element, fx i en række af afkom */
export function ikonSVG(egenskab, geno, klasse){
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-25 -25 50 50');
  svg.setAttribute('class', klasse);
  svg.setAttribute('aria-hidden', 'true');
  ikon(svg, egenskab, geno);
  return svg;
}
