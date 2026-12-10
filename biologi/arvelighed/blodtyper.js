// Fanen «Blodtyper» i trinform: antigenerne på de røde blodlegemer, de tre
// alleler, codominans og recessiv (eleven prøver selv), en opgave med alle seks
// genotyper, tre krydsninger som opgaver (Iᴬi × Iᴮi, A × A og AB × 0), rhesus
// som et ekstra gen, aflæsning af en blodtypeprøve som i øvelsen og til sidst
// «Prøv selv» med frit valg af forældrenes genotyper.
//
// Figuren er én svg, der tegnes forfra ved hvert trin og hver handling.
import { ny } from './figur.js';
import { GENOTYPER, TYPER, antigener, blodtype, rhesus, kryds, fordeling, genotyperFor,
  samlet, genoHTML, genoOrd } from './blodtype-model.js';
import { trinramme, knap, raekke } from './trinramme.js';

const el = id => document.getElementById(id);
const OEVELSE = '../Øvelser/Biologi/blodtypebestemmelse/blodtypebestemmelse.html';
const OPHAV = { mor: '#F7A8BF', far: '#8FD0F2' };
const STREG = { stroke: '#17211F', 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
const ANTIGEN = { A: '#FFB300', B: '#9B4FC9', D: '#3FA66B' };
const TYPE_ORD = { A: 'A-antigen', B: 'B-antigen', AB: 'A- og B-antigen', 0: 'intet antigen' };

const TRIN = [
  { kort: 'Antigener', titel: 'Fire blodtyper' },
  { kort: 'Alleler', titel: 'Ét gen, tre alleler' },
  { kort: 'Codominans', titel: 'Codominant og recessiv' },
  { kort: 'Genotyper', titel: 'Fra genotype til blodtype', opgave: true },
  { kort: 'A × B', titel: 'Mor har type A, far type B', opgave: true },
  { kort: 'A × A', titel: 'Kan to med type A få et barn med type 0?', opgave: true },
  { kort: 'AB × 0', titel: 'Mor har type AB, far type 0', opgave: true },
  { kort: 'Rhesus', titel: 'Rhesus: et andet gen' },
  { kort: 'Prøven', titel: 'Aflæs en blodtypeprøve', opgave: true },
  { kort: 'Prøv selv', titel: 'Prøv selv' }
];
const PROEV = TRIN.length - 1;
const PROCENTER = [0, 25, 50, 75, 100];

/* ── tegning ─────────────────────────────────────────── */

/* genotypen i svg; Iᴬ og Iᴮ med hævet bogstav */
function genoSVG(par, attr, g, fs, foer = '', efter = ''){
  const t = ny(par, 'text', { ...attr, style: `font-size:${fs}px` });
  if (foer) ny(t, 'tspan', {}, foer);
  let ned = 0;
  for (const a of g){
    if (a === 'A' || a === 'B'){
      ny(t, 'tspan', ned ? { dy: ned } : {}, 'I');
      ny(t, 'tspan', { dy: -0.38 * fs, style: `font-size:${0.66 * fs}px` }, a);
      ned = 0.38 * fs;
    } else {
      ny(t, 'tspan', ned ? { dy: ned } : {}, a);
      ned = 0;
    }
  }
  if (efter) ny(t, 'tspan', ned ? { dy: ned } : {}, efter);
  return t;
}

/* et antigen: A trekant, B firkant, D rundt. Formen skiller dem, ikke kun farven. */
function antigen(par, type, x, y, s, vinkel){
  // trekanten peger udad; firkanten står lige, så den ikke ligner en rombe
  const g = ny(par, 'g', { transform: `translate(${x} ${y}) rotate(${type === 'B' ? 0 : vinkel})` });
  const a = { fill: ANTIGEN[type], stroke: '#17211F', 'stroke-width': 1.6, 'stroke-linejoin': 'round' };
  if (type === 'A') ny(g, 'path', { d: `M0,${-s} L${s * 0.95},${s * 0.7} L${-s * 0.95},${s * 0.7} Z`, ...a });
  else if (type === 'B') ny(g, 'rect', { x: -s * 0.8, y: -s * 0.8, width: s * 1.6, height: s * 1.6, rx: 1.5, ...a });
  else ny(g, 'circle', { r: s * 0.85, ...a });
}

/* et rødt blodlegeme med antigener rundt om; ant er en liste af 'A', 'B', 'D' */
function blodlegeme(par, x, y, r, ant, spm){
  const g = ny(par, 'g', { transform: `translate(${x} ${y})`, 'aria-hidden': 'true' });
  const n = 8, s = Math.max(5, r * 0.2);
  if (ant.length){
    for (let i = 0; i < n; i++){
      const v = -90 + i * 360 / n, rad = v * Math.PI / 180;
      const type = ant[i % ant.length];
      ny(g, 'path', { d: `M${Math.cos(rad) * r},${Math.sin(rad) * r} L${Math.cos(rad) * (r + s * 0.9)},${Math.sin(rad) * (r + s * 0.9)}`,
        stroke: '#17211F', 'stroke-width': 2 });
      antigen(g, type, Math.cos(rad) * (r + s * 1.6), Math.sin(rad) * (r + s * 1.6), s, v + 90);
    }
  }
  ny(g, 'circle', { r, fill: '#EF7A78', ...STREG });
  ny(g, 'ellipse', { rx: r * 0.55, ry: r * 0.32, fill: '#F7A9A3', stroke: 'none' });
  if (spm) ny(g, 'text', { y: r * 0.36, class: 'b-spm', 'text-anchor': 'middle', style: `font-size:${r}px` }, '?');
  return g;
}
const aboAnt = g => { const a = antigener(g); return a.A && a.B ? ['A', 'B'] : a.A ? ['A'] : a.B ? ['B'] : []; };
const typeAnt = t => t === 'AB' ? ['A', 'B'] : t === '0' ? [] : [t];

/* en kønscelle med én allel: pink fra mor, blå fra far */
function koenscelle(par, x, y, r, p, allel){
  ny(par, 'circle', { cx: x, cy: y, r, fill: OPHAV[p], ...STREG });
  genoSVG(par, { x, y: y + r * 0.36, class: 'b-geno', 'text-anchor': 'middle' }, allel, r * 0.95);
}

const tom = (svg, viewBox, label) => {
  svg.textContent = '';
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', label);
};

/* 1. de fire blodtyper */
function sceneTyper(svg){
  tom(svg, '0 0 640 300', 'Fire røde blodlegemer. Type A har A-antigener, type B har B-antigener, type AB har begge, og type 0 har ingen.');
  TYPER.forEach((t, i) => {
    const x = 80 + i * 160;
    ny(svg, 'text', { x, y: 44, class: 'b-navn', 'text-anchor': 'middle' }, `Type ${t}`);
    blodlegeme(svg, x, 140, 46, typeAnt(t));
    ny(svg, 'text', { x, y: 232, class: 'b-under', 'text-anchor': 'middle' }, TYPE_ORD[t]);
  });
  forklaring(svg, 280, ['A', 'B']);
}

/* tegnforklaring nederst */
function forklaring(svg, y, typer){
  const navn = { A: 'A-antigen', B: 'B-antigen', D: 'D-antigen' };
  const b = 130, x0 = 320 - (typer.length * b) / 2;
  typer.forEach((t, i) => {
    antigen(svg, t, x0 + i * b + 12, y - 5, 7, 0);
    ny(svg, 'text', { x: x0 + i * b + 26, y, class: 'b-lille' }, navn[t]);
  });
}

/* 2. de tre alleler og deres enzym */
function sceneAlleler(svg){
  tom(svg, '0 0 640 300', 'De tre alleler. Iᴬ giver et enzym, der sætter A-antigen på blodlegemet. Iᴮ sætter B-antigen på. Enzymet fra i virker ikke, så der kommer intet antigen.');
  const raekker = [
    { a: 'A', tekst: ['enzym, der sætter', 'A-antigen på'], ant: ['A'] },
    { a: 'B', tekst: ['enzym, der sætter', 'B-antigen på'], ant: ['B'] },
    { a: 'i', tekst: ['enzymet virker ikke:', 'intet antigen'], ant: [] }
  ];
  raekker.forEach((r, j) => {
    const y = 58 + j * 92;
    ny(svg, 'rect', { x: 40, y: y - 30, width: 96, height: 60, rx: 14, fill: r.a === 'i' ? '#FFFFFF' : '#FFE7A3', ...STREG });
    genoSVG(svg, { x: 88, y: y + 12, class: 'b-geno', 'text-anchor': 'middle' }, r.a, 34);
    ny(svg, 'text', { x: 168, y: y + 11, class: 'b-pil', 'text-anchor': 'middle' }, '→');
    ny(svg, 'text', { x: 200, y: y - 4, class: 'b-under' }, r.tekst[0]);
    ny(svg, 'text', { x: 200, y: y + 18, class: 'b-under' }, r.tekst[1]);
    ny(svg, 'text', { x: 440, y: y + 11, class: 'b-pil', 'text-anchor': 'middle' }, '→');
    blodlegeme(svg, 530, y, 30, r.ant);
  });
}

/* 3 og 8. én allel fra hver forælder giver genotypen og blodlegemet */
function sceneKombi(svg, mor, far, rh){
  const g = samlet(mor, far);
  const type = rh ? `RhD${rhesus(g)}` : `Type ${blodtype(g)}`;
  const ant = rh ? (g.includes('D') ? ['D'] : []) : aboAnt(g);
  const om = rh ? (g.includes('D') ? 'D-antigen' : 'intet D-antigen') : TYPE_ORD[blodtype(g)];
  tom(svg, '0 0 640 300', `Allel fra mor: ${genoOrd(mor)}. Allel fra far: ${genoOrd(far)}. Genotype ${genoOrd(g)}: ${type}, ${om}.`);
  for (const [p, a, y] of [['mor', mor, 92], ['far', far, 212]]){
    ny(svg, 'text', { x: 84, y: y - 46, class: 'b-lille', 'text-anchor': 'middle' }, `fra ${p}`);
    koenscelle(svg, 84, y, 30, p, a);
  }
  ny(svg, 'path', { d: 'M122,100 C158,110 172,132 190,144 M122,204 C158,194 172,170 190,156', fill: 'none', ...STREG, 'stroke-dasharray': '4 6' });
  blodlegeme(svg, 300, 150, 74, ant);
  genoSVG(svg, { x: 510, y: 132, class: 'b-geno', 'text-anchor': 'middle' }, g, 50);
  ny(svg, 'text', { x: 510, y: 180, class: 'b-navn', 'text-anchor': 'middle' }, type);
  ny(svg, 'text', { x: 510, y: 208, class: 'b-under', 'text-anchor': 'middle' }, om);
  forklaring(svg, 288, rh ? ['D'] : ['A', 'B']);
}

/* 4. seks kort, ét pr. genotype; eleven vælger et kort og sætter blodtypen */
function sceneSeks(svg, st, vaelg){
  tom(svg, '0 0 640 300', '');
  svg.setAttribute('role', 'group');
  svg.setAttribute('aria-label', 'De seks genotyper');
  const fokus = svg.contains(document.activeElement) ? document.activeElement.dataset.geno : null;
  GENOTYPER.forEach((g, i) => {
    const x = 8 + (i % 3) * 212, y = 8 + Math.floor(i / 3) * 146;
    const loest = st.loest.has(g), valgt = !loest && st.valgt === g;
    const k = ny(svg, 'g', { class: 'b-kort' + (valgt ? ' valgt' : '') + (loest ? ' loest' : ''), 'data-geno': g });
    ny(k, 'rect', { x: x + 3, y: y + 3, width: 200, height: 134, rx: 14, class: 'skygge' });
    ny(k, 'rect', { x, y, width: 200, height: 134, rx: 14, class: 'ramme' });
    genoSVG(k, { x: x + 18, y: y + 48, class: 'b-geno' }, g, 34);
    ny(k, 'text', { x: x + 18, y: y + 96, class: 'b-navn' }, loest ? `Type ${blodtype(g)}` : 'Type ?');
    blodlegeme(k, x + 148, y + 67, 30, loest ? aboAnt(g) : [], !loest);
    if (!loest){
      k.setAttribute('role', 'button');
      k.setAttribute('tabindex', g === st.valgt ? '0' : '-1');     // valgt er altid et kort uden blodtype
      k.setAttribute('aria-pressed', valgt ? 'true' : 'false');
      k.setAttribute('aria-label', `Genotype ${genoOrd(g)}, blodtype ikke sat`);
      k.addEventListener('click', () => vaelg(g));
      k.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); vaelg(g); }
      });
    } else {
      k.setAttribute('role', 'img');
      k.setAttribute('aria-label', `Genotype ${genoOrd(g)}: type ${blodtype(g)}`);
    }
  });
  if (fokus){
    const igen = svg.querySelector(`.b-kort[data-geno="${fokus}"][role="button"]`) || svg.querySelector('.b-kort[tabindex="0"]');
    if (igen) igen.focus();
  }
}

/* 5-7 og 10. krydsningsskemaet med blodlegemer; vis = false skjuler blodtyperne */
function sceneSkema(svg, mor, far, vis){
  const felter = kryds(mor, far);
  tom(svg, '0 0 640 300', `Krydsningsskema. Mor ${genoOrd(mor)}, type ${blodtype(mor)}. Far ${genoOrd(far)}, type ${blodtype(far)}. ` +
    felter.map(f => `${genoOrd(f.barn)}${vis ? ': type ' + blodtype(f.barn) : ''}`).join('. ') + '.');
  // hjørnet: hvem er hvem
  genoSVG(svg, { x: 22, y: 30, class: 'b-lille' }, far, 14, 'far ', ` (${blodtype(far)}) →`);
  genoSVG(svg, { x: 22, y: 54, class: 'b-lille' }, mor, 14, 'mor ', ` (${blodtype(mor)}) ↓`);
  const KOL = [250, 410], RAE = [126, 236];
  KOL.forEach((x, k) => koenscelle(svg, x, 42, 23, 'far', far[k]));
  RAE.forEach((y, r) => koenscelle(svg, 140, y, 23, 'mor', mor[r]));
  felter.forEach((f, i) => {
    const cx = KOL[i % 2], cy = RAE[Math.floor(i / 2)];
    ny(svg, 'rect', { x: cx - 75, y: cy - 48, width: 150, height: 96, rx: 12, fill: '#FFFFFF', ...STREG });
    blodlegeme(svg, cx - 38, cy, 21, vis ? aboAnt(f.barn) : [], !vis);
    genoSVG(svg, { x: cx, y: cy - 4, class: 'b-geno' }, f.barn, 24);
    ny(svg, 'text', { x: cx, y: cy + 24, class: 'b-under' }, vis ? `type ${blodtype(f.barn)}` : 'type ?');
  });
  if (!vis) return;
  // optællingen til højre
  const ford = fordeling(mor, far);
  ny(svg, 'text', { x: 508, y: 40, class: 'b-lille' }, 'Børnene');
  TYPER.forEach((t, j) => {
    const y = 90 + j * 54, med = ford[t] > 0;
    const g = ny(svg, 'g', { opacity: med ? 1 : 0.35 });
    blodlegeme(g, 526, y, 11, typeAnt(t));
    ny(g, 'text', { x: 560, y: y + 6, class: 'b-under' }, `${t}: ${ford[t]} %`);
  });
}

/* 6 og 7: forældrene og et barn, der er et spørgsmål */
function sceneFamilie(svg, mor, far, barnType){
  tom(svg, '0 0 640 300', `Mor har type ${mor.type}, far har type ${far.type}. ` +
    (barnType ? `Kan de få et barn med type ${barnType}?` : 'Hvilken blodtype kan barnet få?'));
  for (const [p, d, x] of [['Mor', mor, 160], ['Far', far, 480]]){
    ny(svg, 'text', { x, y: 30, class: 'b-navn', 'text-anchor': 'middle' }, `${p}: type ${d.type}`);
    blodlegeme(svg, x, 100, 40, typeAnt(d.type));
    genoSVG(svg, { x, y: 180, class: 'b-geno', 'text-anchor': 'middle' }, d.geno.replace('?', ''), 26, '', d.geno.includes('?') ? ' ?' : '');
  }
  // stregen mellem forældrene stopper ved antigenerne (eller ved blodlegemet)
  const kant = d => 42 + (typeAnt(d.type).length ? 22 : 0);
  ny(svg, 'path', { d: `M${160 + kant(mor)},100 H${480 - kant(far)} M320,100 V194`, fill: 'none', ...STREG });
  ny(svg, 'text', { x: 320, y: 214, class: 'b-navn', 'text-anchor': 'middle' }, barnType ? `Barn: type ${barnType}?` : 'Barn: type ?');
  blodlegeme(svg, 320, 254, 26, barnType ? typeAnt(barnType) : [], !barnType);
  if (barnType) ny(svg, 'text', { x: 362, y: 270, class: 'b-spm', 'text-anchor': 'start', style: 'font-size:34px' }, '?');
}

/* 9. spotpladen: tre fordybninger med anti-A, anti-B og anti-D */
function sceneProeve(svg, proeve){
  const klump = { A: proeve.A, B: proeve.B, D: proeve.D };
  tom(svg, '0 0 640 300', 'Spotplade med tre fordybninger. ' +
    ['A', 'B', 'D'].map(a => `Anti-${a}: ${klump[a] ? 'klumper' : 'jævn, ingen klumper'}`).join('. ') + '.');
  ny(svg, 'rect', { x: 40, y: 28, width: 560, height: 228, rx: 26, fill: '#FFFFFF', ...STREG });
  ['A', 'B', 'D'].forEach((a, i) => {
    const x = 140 + i * 180, y = 136;
    ny(svg, 'text', { x, y: 62, class: 'b-navn', 'text-anchor': 'middle' }, `anti-${a}`);
    ny(svg, 'circle', { cx: x, cy: y, r: 58, fill: '#F1EDE2', ...STREG });
    if (klump[a]){
      ny(svg, 'circle', { cx: x, cy: y, r: 50, fill: '#FBE3E0' });
      // klumper: blodlegemer, der hænger sammen i uregelmæssige grupper
      const grupper = [[-20, -20, 9], [20, -18, 7], [-2, 4, 11], [24, 20, 6], [-24, 22, 8], [6, 32, 4], [-34, -2, 3]];
      const plads = [[0, 0], [7, 2], [-6, 4], [3, -7], [-5, -5], [9, -4], [1, 8], [-9, 1], [6, 8], [-2, -11], [11, 4]];
      grupper.forEach(([gx, gy, n]) => {
        for (const [px, py] of plads.slice(0, n)){
          ny(svg, 'circle', { cx: x + gx + px, cy: y + gy + py, r: 3.8, fill: '#B9312E', stroke: '#7E1F1D', 'stroke-width': 0.8 });
        }
      });
    } else {
      ny(svg, 'circle', { cx: x, cy: y, r: 50, fill: '#D9534F', opacity: 0.85 });
    }
    ny(svg, 'text', { x, y: 228, class: 'b-under', 'text-anchor': 'middle' }, klump[a] ? '+ klumper' : '− jævn');
  });
  ny(svg, 'text', { x: 320, y: 288, class: 'b-lille', 'text-anchor': 'middle' }, 'skematisk tegning af en spotplade');
}

/* ── fanen ───────────────────────────────────────────── */
export function startBlodtyper({ skrivTrin, skrivForaeldre, videre }){
  const svg = el('b-fig');
  const ramme = trinramme(el('del-blodtyper'), {
    navn: 'Blodtyperne', trin: TRIN, naarTrin: skrivTrin, videre
  });

  // hvert trins egen tilstand, så den er der endnu, når eleven kommer tilbage
  const kombi = { mor: 'A', far: 'i', set: new Set(['Ai']) };
  const seks = { valgt: 'AA', loest: new Set(), forkert: new Map() };
  const axb = { forkert: new Set() };
  const axa = { del: 1, forkert: new Set(), pct: new Set() };
  const abx0 = { forkert: new Set() };
  const rh = { mor: 'D', far: 'd' };
  const FOERSTE = { A: true, B: true, D: false };          // den første prøve: AB−
  const proeve = { p: FOERSTE, del: 'abo', forkert: new Set(), antal: 0 };
  const selv = { mor: 'Ai', far: 'Bi' };

  /* ── fælles knapper ─────────────────────────────────── */
  function svarvalg(k, valg, forkert, klik){
    const seg = k.boks.appendChild(document.createElement('div'));
    seg.className = 'tr-svarvalg';
    for (const [id, html] of valg) knap(seg, html, { nej: forkert.has(id), klik: () => klik(id) });
    return seg;
  }
  function allelRaekke(k, p, alleler, st){
    const r = raekke(k.boks, `Allel fra ${p}`, p);
    for (const a of alleler){
      knap(r, genoHTML(a), { klasse: 'btn-mini geno', presset: st[p] === a, label: `Allel fra ${p}: ${genoOrd(a)}`,
        klik: () => { if (st[p] === a) return; st[p] = a; opdater(); } });
    }
  }

  /* hvorfor en blodtype ikke passer til en genotype */
  function hvorforIkke(g, t){
    const a = antigener(g), har = typeAnt(t);
    if (t === 'AB' && !(a.A && a.B)) return 'Til AB skal der være både <i class="al">I<sup>A</sup></i> og <i class="al">I<sup>B</sup></i>.' +
      (g === 'AA' || g === 'BB' ? ` Her er der kun I<sup>${g[0]}</sup>.` : g !== 'ii' ? ' <i class="al">i</i> giver intet antigen.' : '');
    if (t === '0') return 'Type 0 kræver to <i class="al">i</i>: ingen af allelerne må give et antigen.';
    if (har.includes('A') && !a.A) return 'Der er intet <i class="al">I<sup>A</sup></i>, så der er intet A-antigen.';
    if (har.includes('B') && !a.B) return 'Der er intet <i class="al">I<sup>B</sup></i>, så der er intet B-antigen.';
    if (a.A && a.B) return '<i class="al">I<sup>A</sup></i> og <i class="al">I<sup>B</sup></i> er codominante: begge antigener ses.';
    return '<i class="al">i</i> giver intet antigen, men den anden allel gør.';
  }

  const TRINENE = [
    { // 1. fire blodtyper
      figur: () => sceneTyper(svg),
      side(){
        ramme.tekst('Blodtypen afhænger af, hvilke <strong>antigener</strong> der sidder på de røde blodlegemer. ' +
          'I ABO-systemet er der to: A og B. Type A har A-antigen, type B har B-antigen, type AB har begge, og type 0 har ingen.');
        ramme.ekstra().innerHTML = '<p class="model">I blodet er der antistoffer mod de antigener, man ikke selv har. ' +
          'Derfor skal blodet passe ved en transfusion. I Danmark har ca. 44&nbsp;% type A, 41&nbsp;% type 0, 10&nbsp;% type B og 5&nbsp;% type AB.</p>';
      }
    },
    { // 2. tre alleler
      figur: () => sceneAlleler(svg),
      side(){
        ramme.tekst('Blodtypen styres af ét gen med <strong>tre alleler</strong>: <i class="al">I<sup>A</sup></i>, <i class="al">I<sup>B</sup></i> og <i class="al">i</i>. ' +
          'Genet koder for et enzym, der sætter et antigen på blodlegemet. Enzymet fra <i class="al">i</i> virker ikke. ' +
          'Hver person har kun to af de tre alleler: én fra mor og én fra far.');
        ramme.ekstra().innerHTML = '<p class="model"><i class="al">I</i> står for isoagglutinogen, et gammelt ord for antigenet på blodlegemet.</p>';
      }
    },
    { // 3. codominans og recessiv
      figur: () => sceneKombi(svg, kombi.mor, kombi.far, false),
      side(){
        const g = samlet(kombi.mor, kombi.far);
        kombi.set.add(g);
        ramme.tekst('Vælg en allel fra mor og en fra far, og se blodlegemet. Prøv alle seks genotyper.');
        const k = ramme.kontrol();
        allelRaekke(k, 'mor', ['A', 'B', 'i'], kombi);
        allelRaekke(k, 'far', ['A', 'B', 'i'], kombi);
        k.faerdig();
        const om = {
          AB: 'Begge alleler ses: A- og B-antigen. <i class="al">I<sup>A</sup></i> og <i class="al">I<sup>B</sup></i> er <strong>codominante</strong>.',
          AA: 'To <i class="al">I<sup>A</sup></i>: A-antigen, type A.',
          BB: 'To <i class="al">I<sup>B</sup></i>: B-antigen, type B.',
          Ai: 'Kun A-antigen, for <i class="al">i</i> giver intet. <i class="al">i</i> er <strong>recessiv</strong>: <i class="al">I<sup>A</sup>i</i> har type A ligesom <i class="al">I<sup>A</sup>I<sup>A</sup></i>.',
          Bi: 'Kun B-antigen, for <i class="al">i</i> giver intet. <i class="al">i</i> er <strong>recessiv</strong>: <i class="al">I<sup>B</sup>i</i> har type B ligesom <i class="al">I<sup>B</sup>I<sup>B</sup></i>.',
          ii: 'Ingen af allelerne giver et antigen: type 0. Der skal to <i class="al">i</i> til.'
        }[g];
        ramme.svar(`${genoHTML(g)}: ${om}`);
        ramme.ekstra().innerHTML = `<p class="tr-optael">Prøvet: ${kombi.set.size} af 6 genotyper.` +
          (kombi.set.size === 6 ? ' Seks genotyper, men kun fire blodtyper.' : '') + '</p>';
      }
    },
    { // 4. opgave: de seks genotyper
      figur: () => sceneSeks(svg, seks, g => { seks.valgt = g; ramme.svar(''); opdater(); }),
      side(){
        const k = ramme.kontrol();
        if (seks.loest.size === 6){
          ramme.tekst('Hvert kort har fået sin blodtype.');
          ramme.svar('Seks genotyper giver fire blodtyper. Type A kan være <i class="al">I<sup>A</sup>I<sup>A</sup></i> eller <i class="al">I<sup>A</sup>i</i>, ' +
            'type B <i class="al">I<sup>B</sup>I<sup>B</sup></i> eller <i class="al">I<sup>B</sup>i</i>. AB og 0 har kun én genotype hver.', true);
          return;
        }
        if (seks.loest.has(seks.valgt)) seks.valgt = GENOTYPER.find(g => !seks.loest.has(g));
        const g = seks.valgt;
        ramme.tekst('Hvilken blodtype giver hver genotype? Vælg et kort med ?, og vælg blodtypen herunder.');
        const lbl = k.boks.appendChild(document.createElement('p'));
        lbl.className = 'tr-felt';
        lbl.innerHTML = `Det markerede kort: <strong>${genoHTML(g)}</strong>. Blodtype:`;
        const forkert = seks.forkert.get(g) || new Set();
        const seg = raekke(k.boks, '', 'geno');
        seg.setAttribute('aria-label', `Blodtype for ${genoOrd(g)}`);
        for (const t of TYPER){
          knap(seg, t, { klasse: 'btn-mini stor geno', nej: forkert.has(t), label: `Type ${t}`, klik: () => {
            if (t === blodtype(g)){
              seks.loest.add(g);
              ramme.svar('');
              if (seks.loest.size === 6) ramme.loes();
              else seks.valgt = GENOTYPER.find((x, i) => i > GENOTYPER.indexOf(g) && !seks.loest.has(x)) ?? GENOTYPER.find(x => !seks.loest.has(x));
              opdater();
              return;
            }
            if (!seks.forkert.has(g)) seks.forkert.set(g, new Set());
            seks.forkert.get(g).add(t);
            ramme.svar(`Ikke type ${t}. ${hvorforIkke(g, t)}`, false);
            opdater();
          } });
        }
        k.faerdig();
      }
    },
    { // 5. opgave: Iᴬi × Iᴮi
      figur: () => sceneSkema(svg, 'Ai', 'Bi', ramme.erLoest()),
      side(){
        const k = ramme.kontrol();
        ramme.tekst('Mor har type A og er <i class="al">I<sup>A</sup>i</i>. Far har type B og er <i class="al">I<sup>B</sup>i</i>. ' +
          (ramme.erLoest() ? '' : 'Hvor mange forskellige blodtyper kan deres børn få?'));
        if (ramme.erLoest()){
          ramme.svar('Rigtigt: alle fire, hver med 25&nbsp;%. To forældre med type A og B kan altså få et barn med type 0 ' +
            'og et med type AB.', true);
          return;
        }
        svarvalg(k, [1, 2, 3, 4].map(n => [n, `${n}`]), axb.forkert, n => {
          if (n === 4){ ramme.loes(); opdater(); return; }
          axb.forkert.add(n);
          ramme.svar({
            1: 'Felterne har fire forskellige genotyper. Hvilken blodtype giver hver?',
            2: 'Ikke kun A og B. Se på feltet med <i class="al">I<sup>A</sup>I<sup>B</sup></i> og feltet med <i class="al">ii</i>.',
            3: 'Se på alle fire felter. Hvad giver <i class="al">I<sup>A</sup>I<sup>B</sup></i>, og hvad giver <i class="al">ii</i>?'
          }[n] + ' Prøv igen.', false);
          opdater();
        });
        k.faerdig();
      }
    },
    { // 6. opgave: A × A
      figur(){
        if (axa.del === 1) sceneFamilie(svg, { type: 'A', geno: 'A?' }, { type: 'A', geno: 'A?' }, '0');
        else sceneSkema(svg, 'Ai', 'Ai', true);
      },
      side(){
        const k = ramme.kontrol();
        if (axa.del === 1){
          ramme.tekst('Mor og far har begge type A. Kan de få et barn med type 0?');
          svarvalg(k, [['ja', 'Ja, hvis begge er <i class="al">I<sup>A</sup>i</i>'], ['en', 'Ja, hvis én af dem er <i class="al">I<sup>A</sup>i</i>'], ['nej', 'Nej, aldrig']],
            axa.forkert, id => {
              if (id === 'ja'){ axa.del = 2; ramme.svar(''); opdater(); return; }
              axa.forkert.add(id);
              ramme.svar(id === 'nej'
                ? 'Type A kan være <i class="al">I<sup>A</sup>I<sup>A</sup></i> eller <i class="al">I<sup>A</sup>i</i>. Type 0 er <i class="al">ii</i>: barnet skal have et <i class="al">i</i> fra hver.'
                : 'Barnet får én allel fra hver forælder. Med kun ét <i class="al">i</i> bliver det <i class="al">I<sup>A</sup>i</i>: type A.', false);
              opdater();
            });
        } else if (!ramme.erLoest()){
          ramme.tekst('Ja, hvis begge er <i class="al">I<sup>A</sup>i</i>. Hvor stor er sandsynligheden så for, at et barn får type 0?');
          svarvalg(k, PROCENTER.map(p => [p, `${p} %`]), axa.pct, p => {
            if (p === 25){ ramme.loes(); opdater(); return; }
            axa.pct.add(p);
            ramme.svar((p === 50 ? '50 % er chancen for at få <i class="al">i</i> fra én bestemt forælder. Barnet skal have <i class="al">i</i> fra begge.'
              : 'Hvor mange af de fire felter er <i class="al">ii</i>?') + ' Prøv igen.', false);
            opdater();
          });
        } else {
          ramme.tekst('Mor og far har begge type A og er begge <i class="al">I<sup>A</sup>i</i>.');
          ramme.svar('Rigtigt. Ét af fire felter er <i class="al">ii</i>: 25&nbsp;%. Begge forældre har <i class="al">i</i>, men det ses ikke, for <i class="al">i</i> er recessiv.', true);
        }
        k.faerdig();
      }
    },
    { // 7. opgave: AB × 0
      figur(){
        if (ramme.erLoest()) sceneSkema(svg, 'AB', 'ii', true);
        else sceneFamilie(svg, { type: 'AB', geno: 'AB' }, { type: '0', geno: 'ii' }, null);
      },
      side(){
        const k = ramme.kontrol();
        ramme.tekst('Mor har type AB: <i class="al">I<sup>A</sup>I<sup>B</sup></i>. Far har type 0: <i class="al">ii</i>. ' +
          (ramme.erLoest() ? '' : 'Hvilke blodtyper kan deres børn få?'));
        if (ramme.erLoest()){
          ramme.svar('Rigtigt. Barnet får <i class="al">I<sup>A</sup></i> eller <i class="al">I<sup>B</sup></i> fra mor og <i class="al">i</i> fra far: type A eller type B. ' +
            'Ingen af børnene får samme blodtype som en af forældrene.', true);
          return;
        }
        svarvalg(k, [['ab', 'A eller B'], ['ab0', 'AB eller 0'], ['alle', 'A, B, AB eller 0'], ['kunab', 'Kun AB']], abx0.forkert, id => {
          if (id === 'ab'){ ramme.loes(); opdater(); return; }
          abx0.forkert.add(id);
          ramme.svar({
            ab0: 'Barnet får kun én allel fra mor: <i class="al">I<sup>A</sup></i> eller <i class="al">I<sup>B</sup></i>. Fra far får det altid <i class="al">i</i>.',
            alle: 'Far har hverken <i class="al">I<sup>A</sup></i> eller <i class="al">I<sup>B</sup></i>, og mor har intet <i class="al">i</i>.',
            kunab: 'Til AB skal barnet have både <i class="al">I<sup>A</sup></i> og <i class="al">I<sup>B</sup></i>, men far har kun <i class="al">i</i>.'
          }[id] + ' Prøv igen.', false);
          opdater();
        });
        k.faerdig();
      }
    },
    { // 8. rhesus
      figur: () => sceneKombi(svg, rh.mor, rh.far, true),
      side(){
        ramme.tekst('Blodtypen har også et andet gen, <strong>rhesus</strong> (RhD), på et andet kromosom. ' +
          '<i class="al">D</i> giver D-antigenet og er dominant. <i class="al">d</i> giver intet.');
        const k = ramme.kontrol();
        allelRaekke(k, 'mor', ['D', 'd'], rh);
        allelRaekke(k, 'far', ['D', 'd'], rh);
        k.faerdig();
        const g = samlet(rh.mor, rh.far);
        ramme.svar(g === 'dd' ? '<i class="al">dd</i>: intet D-antigen. RhD-negativ. Der skal to <i class="al">d</i> til.'
          : `${genoHTML(g)}: D-antigen. RhD-positiv${g === 'Dd' ? ', for <i class="al">D</i> er dominant' : ''}.`);
        ramme.ekstra().innerHTML = '<p class="model">Begge gener skrives i blodtypen, fx A+ eller 0−. ' +
          'Ca. 84&nbsp;% i Danmark er RhD-positive.</p>';
      }
    },
    { // 9. opgave: aflæs prøven
      figur: () => sceneProeve(svg, proeve.p),
      side(){
        ramme.ekstra().textContent = '';
        ramme.tekst(`I øvelsen <a href="${OEVELSE}">Blodtypebestemmelse</a> blandes en bloddråbe med anti-A, anti-B og anti-D. ` +
          'Et antistof binder til sit antigen, så blodlegemerne klumper.');
        const k = ramme.kontrol();
        const p = proeve.p, abo = p.A && p.B ? 'AB' : p.A ? 'A' : p.B ? 'B' : '0', rd = p.D ? '+' : '−';
        if (proeve.del === 'abo'){
          const lbl = k.boks.appendChild(document.createElement('p'));
          lbl.className = 'tr-felt';
          lbl.textContent = 'Hvilken ABO-type har personen?';
          svarvalg(k, TYPER.map(t => [t, t]), proeve.forkert, t => {
            if (t === abo){ proeve.del = 'rh'; proeve.forkert = new Set(); ramme.svar(''); opdater(); return; }
            proeve.forkert.add(t);
            ramme.svar(`Ikke ${t}. ${klumpForklaring(p, t)}`, false);
            opdater();
          });
        } else if (proeve.del === 'rh'){
          const lbl = k.boks.appendChild(document.createElement('p'));
          lbl.className = 'tr-felt';
          lbl.innerHTML = `ABO-type: <strong>${abo}</strong>. Er personen RhD-positiv eller -negativ?`;
          svarvalg(k, [['+', 'RhD+'], ['−', 'RhD−']], proeve.forkert, r => {
            if (r === rd){
              proeve.del = 'faerdig';
              proeve.antal++;
              if (!ramme.erLoest()) ramme.loes();
              opdater();
              return;
            }
            proeve.forkert.add(r);
            ramme.svar(p.D ? 'Anti-D klumper, så der er D-antigen.' : 'Anti-D klumper ikke, så der er intet D-antigen.', false);
            opdater();
          });
        } else {
          ramme.svar(`Rigtigt: <strong>${abo}${rd}</strong>. ` + (abo === 'AB' ? 'Anti-A og anti-B klumper begge: A- og B-antigen.'
            : abo === '0' ? 'Hverken anti-A eller anti-B klumper: intet A- eller B-antigen.'
            : `Kun anti-${abo} klumper: ${abo}-antigen.`) + ` Mulige genotyper: ${genotyperFor(abo).map(genoHTML).join(' eller ')}.`, true);
          knap(ramme.ekstra(), 'Ny prøve', { klik: () => {
            const alle = [];
            for (const A of [true, false]) for (const B of [true, false]) for (const D of [true, false]) alle.push({ A, B, D });
            const andre = alle.filter(q => q.A !== p.A || q.B !== p.B || q.D !== p.D);
            proeve.p = andre[Math.floor(Math.random() * andre.length)];
            proeve.del = 'abo';
            proeve.forkert = new Set();
            ramme.svar('');
            opdater();
          } });
        }
        k.faerdig();
      }
    },
    { // 10. prøv selv
      figur: () => sceneSkema(svg, selv.mor, selv.far, true),
      side(){
        ramme.tekst('Vælg forældrenes genotyper, og se, hvilke blodtyper børnene kan få.');
        const k = ramme.kontrol();
        for (const p of ['mor', 'far']){
          const r = raekke(k.boks, p === 'mor' ? 'Mor' : 'Far', p);
          for (const g of GENOTYPER){
            knap(r, genoHTML(g), { klasse: 'btn-mini geno', presset: selv[p] === g, label: `${p === 'mor' ? 'Mor' : 'Far'}: ${genoOrd(g)}, type ${blodtype(g)}`,
              klik: () => { if (selv[p] === g) return; selv[p] = g; skrivForaeldre(selv); opdater(); } });
          }
        }
        k.faerdig();
        const f = fordeling(selv.mor, selv.far);
        ramme.svar('Forventet: ' + TYPER.filter(t => f[t]).map(t => `${f[t]}&nbsp;% type ${t}`).join(' · '));
        ramme.ekstra().innerHTML = `<p class="tr-om">Bestem jeres egen blodtype i øvelsen <a href="${OEVELSE}">Blodtypebestemmelse</a>.</p>`;
      }
    }
  ];

  /* hvorfor en ABO-type ikke passer til prøven */
  function klumpForklaring(p, t){
    const har = typeAnt(t);
    for (const a of ['A', 'B']){
      if (p[a] && !har.includes(a)) return `Anti-${a} klumper, så der er ${a}-antigen.`;
      if (!p[a] && har.includes(a)) return `Anti-${a} klumper ikke, så der er intet ${a}-antigen.`;
    }
    return '';
  }

  function opdater(){
    const i = ramme.trin;
    TRINENE[i].side();
    TRINENE[i].figur();
  }

  ramme.vedSkift(() => opdater());

  return {
    vis(p){
      const n = parseInt(p.get('s'), 10);
      let i = Number.isInteger(n) ? n - 1 : 0;
      if (!p.has('s') && (p.has('m') || p.has('f'))) i = PROEV;
      if (i === PROEV){
        const mor = GENOTYPER.includes(p.get('m')) ? p.get('m') : 'Ai';
        const far = GENOTYPER.includes(p.get('f')) ? p.get('f') : 'Bi';
        if (mor !== selv.mor || far !== selv.far){
          selv.mor = mor; selv.far = far;
          if (ramme.trin === PROEV) opdater();
        }
      }
      ramme.vis(i);
    }
  };
}
