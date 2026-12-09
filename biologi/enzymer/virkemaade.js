// B-niveau, fanen Virkemåde. Én energiprofil (substrat → overgangstilstand →
// produkter) og enzymets lomme ved siden af. Tre visninger, én pointe hver:
//
//   a  Barrieren: enzymet sænker toppen (aktiveringsenergien), men flytter
//      hverken start eller slut. Eleven trækker i reaktionens forløb.
//   b  Formændring: lommen former sig efter substratet, når det binder, og
//      trækker i det. Jo mere lommen passer til overgangstilstanden, jo lavere
//      barriere. Eleven trækker i formændringen.
//   c  Cofaktorer: metalion, prostetisk gruppe og coenzym er hjælpere, enzymet
//      skal have på plads for at virke.
//
// Figuren og grafen følger de samme tal (model-virkemaade.js).
import { EA_UDEN, EA_MED, SAENKNING, DG, YMIN, YMAKS, ea, profil } from './model-virkemaade.js';
import { ny, STOF, VENSTRE, HOEJRE } from './reaktion.js';

const el = id => document.getElementById(id);
const klem = x => Math.max(0, Math.min(1, x));
const blidt = x => { const k = klem(x); return k * k * (3 - 2 * k); };
const kj = x => Math.round(x) + ' kJ/mol';

const D = 18;   // hvor langt hver halvdel af substratet strækkes ved overgangstilstanden
const STREG = { stroke: '#17211F', 'stroke-width': 4, 'stroke-linejoin': 'round' };

// Enzymets omrids med en lomme, der er 2·d bredere end substratet i hvile
// (samme form som ENZYM i reaktion.js, når d = 0)
const enzymSti = d =>
  `M${140 - d},130 L${140 - d},170 A30,30 0 0 0 ${200 - d},170 L${200 + d},170 L${230 + d},200 ` +
  `L${260 + d},170 L${260 + d},130 C${310 + d},112 352,150 346,208 C340,276 276,302 200,302 ` +
  `C118,302 54,272 54,208 C54,150 90,112 ${140 - d},130 Z`;

// de tre slags cofaktorer: hvor de sidder, og hvor de ligger, når de mangler
const COF = {
  metal: { navn: 'Zn²⁺', side: -1, hjem: [114, 172], vaek: [-48, -112] },
  prost: { navn: 'Hæm',  side: -1, hjem: [98, 182],  vaek: [-40, -112] },
  co:    { navn: 'NAD⁺', side: 1,  hjem: [302, 176], vaek: [16, -112] }
};
const COF_NAVN = { metal: 'metalionen', prost: 'hæm-gruppen', co: 'coenzymet' };

/* Figuren: enzym med lomme, substratets to halvdele og evt. en cofaktor */
function figurV(svg){
  const g = ny(svg, 'g', {});
  const enzymG = ny(g, 'g', {});
  const enzym = ny(enzymG, 'path', { d: enzymSti(0), fill: '#FF6A3D', ...STREG });
  ny(enzymG, 'text', { x: 200, y: 268, class: 'navn', 'text-anchor': 'middle' }, 'Enzym');

  const cofLag = ny(enzymG, 'g', {});
  const cof = {};
  for (const [id, c] of Object.entries(COF)){
    const gr = ny(cofLag, 'g', {});
    const plads = ny(gr, 'g', { opacity: 0 });
    const krop = ny(gr, 'g', {});
    const [x, y] = c.hjem;
    const slot = { fill: 'none', stroke: '#566B68', 'stroke-width': 2.5, 'stroke-dasharray': '5 4' };
    const krops = { fill: STOF.cofaktor, ...STREG };
    let bind = null;
    if (id === 'metal'){
      ny(plads, 'circle', { cx: x, cy: y, r: 21, ...slot });
      ny(krop, 'circle', { cx: x, cy: y, r: 21, ...krops });
    } else {
      const b = id === 'prost' ? 46 : 52;
      ny(plads, 'rect', { x: x - b / 2, y: y - 20, width: b, height: 40, rx: 9, ...slot });
      ny(krop, 'rect', { x: x - b / 2, y: y - 20, width: b, height: 40, rx: 9, ...krops,
        ...(id === 'co' ? { 'stroke-dasharray': '7 4' } : {}) });
      // den prostetiske gruppe sidder fast med en kemisk binding (samme tegn som i reaktionen)
      if (id === 'prost')
        bind = ny(gr, 'rect', { x: 121, y: 175, width: 22, height: 14, rx: 7, fill: '#FFF9EE', stroke: '#17211F', 'stroke-width': 3 });
    }
    ny(krop, 'text', { x, y: y + 5, class: 'inde', 'text-anchor': 'middle' }, c.navn);
    cof[id] = { gr, plads, krop, bind, ...c };
  }

  const v = ny(g, 'g', {}), h = ny(g, 'g', {});
  ny(v, 'path', { d: VENSTRE, fill: STOF.galaktose, ...STREG });
  ny(h, 'path', { d: HOEJRE, fill: STOF.glukose, ...STREG });
  const bindingen = ny(g, 'rect', { x: 183, y: 126, width: 34, height: 14, rx: 7,
    fill: '#FFF9EE', stroke: '#17211F', 'stroke-width': 3.5 });
  const navn = ny(g, 'text', { x: 200, y: 92, class: 'navn', 'text-anchor': 'middle' });

  let sidsteD = null;
  /* s: enzym (vises det?), d (lommens bredde), ud (hver halvdels forskydning),
     loeft (substratets højde over lommen), binding (0-1), navn, cof ({ type, k } eller null) */
  return s => {
    enzymG.setAttribute('display', s.enzym ? '' : 'none');
    if (s.d !== sidsteD){ sidsteD = s.d; enzym.setAttribute('d', enzymSti(s.d)); }
    cofLag.setAttribute('display', s.cof ? '' : 'none');
    if (s.cof) for (const [id, c] of Object.entries(cof)){
      const her = id === s.cof.type;
      c.gr.setAttribute('display', her ? '' : 'none');
      if (!her) continue;
      c.gr.setAttribute('transform', `translate(${c.side * s.d} 0)`);
      c.krop.setAttribute('transform', `translate(${c.vaek[0] * (1 - s.cof.k)} ${c.vaek[1] * (1 - s.cof.k)})`);
      c.plads.setAttribute('opacity', 1 - s.cof.k);
      if (c.bind) c.bind.setAttribute('opacity', klem((s.cof.k - 0.7) / 0.3));
    }
    v.setAttribute('transform', `translate(${-s.ud} ${-s.loeft})`);
    h.setAttribute('transform', `translate(${s.ud} ${-s.loeft})`);
    // bindingen mellem de to halvdele følger med, når de trækkes fra hinanden
    const strakt = Math.min(s.ud, D);
    bindingen.setAttribute('x', 183 - strakt);
    bindingen.setAttribute('width', 34 + 2 * strakt);
    bindingen.setAttribute('transform', `translate(0 ${-s.loeft})`);
    bindingen.setAttribute('opacity', s.binding);
    navn.textContent = s.navn;
    navn.setAttribute('y', 92 - s.loeft);
  };
}

/* Reaktionens fire stadier, når eleven trækker i forløbet */
const stadie = p => p < 0.1 ? 0 : p < 0.42 ? 1 : p < 0.62 ? 2 : 3;
const STADIER = ['Substrat', 'Bindingen strækkes', 'Overgangstilstand', 'Produkter'];

export function startVirkemaade(){
  const roligt = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const tegnFigur = figurV(el('v-scene'));
  const graf = el('v-graf');

  // hvad eleven har valgt i hver visning
  const st = {
    visning: 'a',
    a: { p: 0, enzym: true },
    b: { f: 0.3, bundet: true },
    c: { type: 'metal', med: false }
  };
  // de to overgange, der animeres: substratet ind i lommen (b) og cofaktoren på plads (c)
  const mal = { b: 1, c: 0 }, vist = { b: 1, c: 0 };
  let synlig = false, sidste = null, billede = null;

  /* ── Hvad figuren og grafen viser lige nu ────────────── */
  function nu(){
    const { visning } = st;
    if (visning === 'a'){
      const { p, enzym } = st.a;
      const s = blidt(p / 0.5);
      // lommen følger substratet til toppen og slipper det, når produkterne er ude
      const ud = p <= 0.5 ? D * s : p < 0.6 ? D : D + (55 - D) * blidt((p - 0.6) / 0.4);
      const d = enzym ? (p <= 0.85 ? D * s : D * (1 - blidt((p - 0.85) / 0.15))) : 0;
      return {
        eaMed: EA_MED,
        fig: {
          enzym, d, ud, cof: null, navn: STADIER[stadie(p)],
          loeft: enzym ? 75 * blidt((p - 0.55) / 0.45) : 0,
          binding: p <= 0.5 ? 1 - 0.3 * s : 0.7 * (1 - klem((p - 0.5) / 0.1))
        }
      };
    }
    if (visning === 'b'){
      const { f } = st.b, k = blidt(vist.b);
      return {
        eaMed: ea(f),
        fig: { enzym: true, d: D * f * k, ud: D * f * k, loeft: 75 * (1 - k), cof: null,
          binding: 1 - 0.3 * f * k, navn: 'Substrat' }
      };
    }
    const k = blidt(vist.c);
    return {
      eaMed: EA_UDEN - SAENKNING * k,
      fig: { enzym: true, d: D * k, ud: D * k, loeft: 0, binding: 1 - 0.3 * k, navn: 'Substrat',
        cof: { type: st.c.type, k } }
    };
  }

  function forklaring(eaMed){
    if (st.visning === 'a'){
      const { p, enzym } = st.a;
      switch (stadie(p)){
        case 0: return enzym
          ? 'Substratet sidder i enzymets lomme. For at reagere skal bindingen i det først strækkes, og det kræver energi. Træk i skyderen, og følg energien på grafen.'
          : 'Substratet er alene. For at reagere skal bindingen i det strækkes, og det kræver energi. Træk i skyderen, og følg energien på grafen.';
        case 1: return enzym
          ? 'Bindingen strækkes, og energien stiger. Lommen følger med og holder fast i substratet.'
          : 'Bindingen strækkes, og energien stiger. Molekylet må selv skaffe energien ved sammenstød med andre molekyler.';
        case 2: return enzym
          ? `Toppen er overgangstilstanden: bindingen er halvt brudt, og energien er højest. Med enzym er toppen kun ${kj(EA_MED)} over substratet.`
          : `Toppen er overgangstilstanden: bindingen er halvt brudt. Uden enzym er toppen ${kj(EA_UDEN)} over substratet, så kun få sammenstød har energi nok.`;
        default: return `Produkterne har lavere energi end substratet: reaktionen frigiver ${kj(-DG)}. Det er det samme med og uden enzym. Enzymet sænker kun toppen.`;
      }
    }
    if (st.visning === 'b'){
      const { f, bundet } = st.b;
      if (!bundet) return 'Før binding har enzymet sin hvileform, og lommen passer til substratets almindelige form. Tryk på Efter binding, og se, hvad enzymet gør.';
      if (f < 0.03) return `Stiv lås: lommen passer præcis til substratet, og enzymet ændrer ikke form. Substratet holdes fast, men det bliver ikke lettere at nå toppen. Barrieren er stadig ${kj(EA_UDEN)}. Træk i skyderen.`;
      if (f < 0.95) return `Enzymet ændrer form, når substratet binder. Lommen trækker i substratet og strækker bindingen mod overgangstilstanden. Barrieren er sænket fra ${Math.round(EA_UDEN)} til ${kj(eaMed)}.`;
      return `Lommen passer nu bedst til overgangstilstanden. Den holder fast i det strakte substrat, og barrieren er lavest: ${kj(eaMed)}.`;
    }
    const { type, med } = st.c;
    if (!med) return `Uden cofaktor mangler enzymet en del af det aktive sted. Lommen får ikke den rette form, og barrieren er lige så høj som uden enzym (${kj(EA_UDEN)}). Sæt ${COF_NAVN[type]} på plads.`;
    return {
      metal: `Metalionen (her Zn²⁺) sidder i det aktive sted, holdt af sidegrupper med modsat ladning. Den hjælper med at holde substratet og med at stabilisere overgangstilstanden. Barrieren er ${kj(eaMed)}. Findes fx i carboanhydrase.`,
      prost: `Hæm-gruppen med jern sidder fast på enzymet med en kemisk binding og følger det hele livet. Den er en del af det aktive sted. Barrieren er ${kj(eaMed)}. Findes fx i katalase.`,
      co: `Coenzymet (her NAD⁺) binder løst i det aktive sted, hjælper med at flytte atomer eller elektroner og forlader enzymet igen. Mange coenzymer er lavet af vitaminer. Barrieren er ${kj(eaMed)}.`
    }[type];
  }

  /* ── Grafen ──────────────────────────────────────────── */
  function pil(x, y1, y2, klasse){
    ny(graf, 'line', { x1: x, x2: x, y1, y2, class: klasse });
    if (Math.abs(y1 - y2) < 18) return;
    const s = y1 < y2 ? 1 : -1;
    for (const [y, r] of [[y1, 1], [y2, -1]])
      ny(graf, 'path', { d: `M${x} ${y}L${x - 3.5} ${y + s * r * 7}L${x + 3.5} ${y + s * r * 7}Z`, class: klasse + ' hoved' });
  }

  function tegnGraf(eaMed){
    const bredde = Math.max(260, graf.clientWidth), hoejde = Math.max(170, graf.clientHeight);
    graf.setAttribute('viewBox', `0 0 ${bredde} ${hoejde}`);
    graf.textContent = '';
    const V = 40, H = 84, T = 22, B = 40;
    const X = x => V + x * (bredde - V - H);
    const Y = e => hoejde - B - (e - YMIN) / (YMAKS - YMIN) * (hoejde - B - T);
    const uden = profil(EA_UDEN), med = profil(eaMed);

    for (const e of [0, 50, 100]){
      ny(graf, 'line', { x1: V, x2: bredde - H, y1: Y(e), y2: Y(e), class: e ? 'net' : 'loftlinje' });
      ny(graf, 'text', { x: V - 6, y: Y(e) + 4, class: 'tik', 'text-anchor': 'end' }, String(e));
    }
    ny(graf, 'line', { x1: V, x2: bredde - H, y1: Y(DG), y2: Y(DG), class: 'loftlinje' });
    ny(graf, 'line', { x1: V, x2: V, y1: Y(YMIN), y2: T, class: 'akse' });
    ny(graf, 'line', { x1: V, x2: bredde - H, y1: Y(YMIN), y2: Y(YMIN), class: 'akse' });
    ny(graf, 'text', { x: 4, y: 11, class: 'titel' }, 'Energi (kJ/mol)');
    for (const [x, tekst, ank] of [[0, 'Substrat', 'start'], [0.5, 'Overgangstilstand', 'middle'], [1, 'Produkter', 'end']]){
      ny(graf, 'line', { x1: X(x), x2: X(x), y1: Y(YMIN), y2: Y(YMIN) + 4, class: 'akse' });
      ny(graf, 'text', { x: X(x), y: Y(YMIN) + 16, class: 'tik', 'text-anchor': ank }, tekst);
    }
    ny(graf, 'text', { x: (V + bredde - H) / 2, y: hoejde - 3, class: 'titel', 'text-anchor': 'middle' }, 'Reaktionens forløb →');

    // energien, reaktionen frigiver: den er den samme med og uden enzym
    const xa = bredde - H + 10;
    pil(xa, Y(0), Y(DG), 'pil-dg');
    ny(graf, 'text', { x: xa + 7, y: (Y(0) + Y(DG)) / 2 - 1, class: 'tik navn dg' }, Math.round(-DG) + ' kJ/mol');
    ny(graf, 'text', { x: xa + 7, y: (Y(0) + Y(DG)) / 2 + 11, class: 'tik navn dg' }, 'frigives');

    // aktiveringsenergien: højden fra substratet til toppen
    const kurve = p => {
      let d = '';
      for (let i = 0; i <= 120; i++) d += (i ? 'L' : 'M') + X(i / 120).toFixed(1) + ' ' + Y(p.energi(i / 120)).toFixed(1);
      return d;
    };
    ny(graf, 'path', { d: kurve(med), class: 'kurve' });
    ny(graf, 'path', { d: kurve(uden), class: 'uden' });

    const x1 = X(0.04), x2 = X(0.12);
    ny(graf, 'line', { x1, x2: X(uden.xTop), y1: Y(EA_UDEN), y2: Y(EA_UDEN), class: 'toplinje uden-linje' });
    pil(x1, Y(0), Y(EA_UDEN), 'pil-uden');
    ny(graf, 'text', { x: x1 + 7, y: Y(EA_UDEN) - 5, class: 'tik navn ea-uden' }, `Ea = ${Math.round(EA_UDEN)}`);
    ny(graf, 'line', { x1: x2, x2: X(med.xTop), y1: Y(eaMed), y2: Y(eaMed), class: 'toplinje med-linje' });
    pil(x2, Y(0), Y(eaMed), 'pil-med');
    ny(graf, 'text', { x: x2 + 7, y: Y(eaMed) + 14, class: 'tik navn ea-med' }, `Ea = ${Math.round(eaMed)}`);

    if (st.visning === 'a'){
      const { p, enzym } = st.a;
      const x = X(p), y = Y((enzym ? med : uden).energi(p));
      ny(graf, 'line', { x1: x, x2: x, y1: Y(YMIN), y2: y, class: 'tab' });
      ny(graf, 'circle', { cx: x, cy: y, r: 7, class: 'punkt' });
    } else {
      ny(graf, 'circle', { cx: X(uden.xTop), cy: Y(uden.top), r: 4.5, class: 'p-uden' });
      ny(graf, 'circle', { cx: X(med.xTop), cy: Y(med.top), r: 7, class: 'punkt' });
    }
  }

  /* ── Alt det, der ændrer sig ─────────────────────────── */
  function vis(){
    if (!synlig) return;
    const { visning } = st;
    const { fig, eaMed } = nu();
    tegnFigur(fig);

    document.querySelectorAll('#b-virk [data-kun]').forEach(n =>
      n.hidden = !n.dataset.kun.split(' ').includes(visning));
    document.querySelectorAll('[data-vvis]').forEach(b =>
      b.setAttribute('aria-pressed', b.dataset.vvis === visning ? 'true' : 'false'));
    document.querySelectorAll('[data-venzym]').forEach(b =>
      b.setAttribute('aria-pressed', (b.dataset.venzym === 'med') === st.a.enzym ? 'true' : 'false'));
    document.querySelectorAll('[data-vbind]').forEach(b =>
      b.setAttribute('aria-pressed', (b.dataset.vbind === 'ind') === st.b.bundet ? 'true' : 'false'));
    document.querySelectorAll('[data-vtype]').forEach(b =>
      b.setAttribute('aria-pressed', b.dataset.vtype === st.c.type ? 'true' : 'false'));
    document.querySelectorAll('[data-vcof]').forEach(b =>
      b.setAttribute('aria-pressed', (b.dataset.vcof === 'med') === st.c.med ? 'true' : 'false'));

    const pct = Math.round(st.a.p * 100);
    el('v-skyder-a').value = pct;
    el('v-vaerdi-a').textContent = pct + ' %';
    el('v-skyder-a').setAttribute('aria-valuetext', `${pct} %, ${STADIER[stadie(st.a.p)]}`);
    const f = Math.round(st.b.f * 100);
    el('v-skyder-b').value = f;
    el('v-vaerdi-b').textContent = f + ' %';

    el('v-uden').textContent = kj(EA_UDEN);
    el('v-med').textContent = kj(eaMed);
    el('v-saenket').textContent = kj(EA_UDEN - Math.round(eaMed));
    el('v-med-navn').textContent = visning === 'c'
      ? (st.c.med ? 'Med cofaktor' : 'Uden cofaktor') : 'Med enzym';

    const tekst = forklaring(eaMed);
    if (el('v-tekst').textContent !== tekst) el('v-tekst').textContent = tekst;
    tegnGraf(eaMed);
  }

  /* ── Overgangene ─────────────────────────────────────── */
  function loekke(nu){
    const dt = sidste === null ? 0 : Math.min(0.05, (nu - sidste) / 1000);
    sidste = nu;
    let igang = false;
    for (const n of ['b', 'c']){
      const diff = mal[n] - vist[n];
      if (!diff) continue;
      const skridt = dt / 0.8;
      vist[n] = Math.abs(diff) <= skridt ? mal[n] : vist[n] + Math.sign(diff) * skridt;
      if (vist[n] !== mal[n]) igang = true;
    }
    vis();
    billede = igang && synlig ? requestAnimationFrame(loekke) : null;
  }
  function overgang(){
    if (roligt){ vist.b = mal.b; vist.c = mal.c; vis(); return; }
    if (billede === null){ sidste = null; billede = requestAnimationFrame(loekke); }
  }

  /* ── Valg ────────────────────────────────────────────── */
  document.querySelectorAll('[data-vvis]').forEach(b => b.addEventListener('click', () => {
    st.visning = b.dataset.vvis;
    vis();
  }));
  document.querySelectorAll('[data-venzym]').forEach(b => b.addEventListener('click', () => {
    st.a.enzym = b.dataset.venzym === 'med';
    vis();
  }));
  document.querySelectorAll('[data-vbind]').forEach(b => b.addEventListener('click', () => {
    st.b.bundet = b.dataset.vbind === 'ind';
    mal.b = st.b.bundet ? 1 : 0;
    overgang();
  }));
  document.querySelectorAll('[data-vtype]').forEach(b => b.addEventListener('click', () => {
    st.c.type = b.dataset.vtype;
    vis();
  }));
  document.querySelectorAll('[data-vcof]').forEach(b => b.addEventListener('click', () => {
    st.c.med = b.dataset.vcof === 'med';
    mal.c = st.c.med ? 1 : 0;
    overgang();
  }));
  el('v-skyder-a').addEventListener('input', e => { st.a.p = Number(e.target.value) / 100; vis(); });
  el('v-skyder-b').addEventListener('input', e => { st.b.f = Number(e.target.value) / 100; vis(); });
  new ResizeObserver(() => { if (synlig) vis(); }).observe(graf);

  return {
    vis(){ synlig = true; vis(); },
    skjul(){ synlig = false; if (billede !== null){ cancelAnimationFrame(billede); billede = null; } }
  };
}
