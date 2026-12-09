// B-niveau, fanerne Temperatur og pH: samme figur som på C, men med de svage
// bindinger, der holder formen, og sidegrupperne i det aktive sted. Grafen viser
// de to årsager hver for sig og deres produkt, hastigheden.
import { TEMP, PH, VARIGHEDER, hastighed } from './model-b.js';
import { figur, enzymform, ny } from './reaktion.js';

const el = id => document.getElementById(id);
const klem = x => Math.max(0, Math.min(1, x));
const pct = v => Math.round(v) + ' %';
const komma = x => x.toFixed(1).replace('.', ',');

// svage bindinger inde i enzymet: de to punkter, hver binding holder sammen
const BINDINGER = [
  [92, 208, 122, 256], [138, 262, 180, 282], [176, 232, 226, 232],
  [222, 282, 264, 262], [278, 256, 308, 208]
];
const BRYDES = [2, 0, 4, 1, 3];   // den rækkefølge, de ryger i

// Ladningerne på substratets to halvdele og de to sidegrupper i det aktive
// sted, for hver form i reaktion.js: [x, y] for tegnene, [x, y, dx, dy] for
// sidegrupperne, hvor dx og dy er, hvor langt de flyttes, når formen går tabt.
//
// Amylase og pepsin holder ikke substratet med ionbindinger: stivelse og den
// store, upolære aminosyre er uladede. De spalter bindingen med et par sure
// sidegrupper ved bindingen (to aspartat hos pepsin, glutamat og aspartat hos
// amylase), hvor den ene skal have afgivet sin H⁺, og den anden skal have sin
// endnu, så den kan give den videre til substratet (katalyse). Trypsin holder
// lysins eller arginins positive ende med en negativ sidegruppe i spalten.
const LADNINGER = {
  laktose:  { stof: [[170, 172], [230, 172]], grupper: [[118, 176, -22, 30], [282, 176, 18, 22]] },
  stivelse: { katalyse: true, grupper: [[178, 204, -20, 20], [222, 204, 20, 20]] },
  pepsin:   { katalyse: true, grupper: [[213, 186, -14, 22], [254, 178, 18, 22]] },
  trypsin:  { stof: [[171, 213], [229, 141]], grupper: [[140, 204, -22, 30], [282, 152, 18, 22]] }
};
// pH-enzymernes substrat og lomme (se FORMER i reaktion.js)
const FORM = { pepsin: 'pepsin', amylase: 'stivelse', trypsin: 'trypsin' };

/* Lægger bindinger, sidegrupper og ladninger oven på den fælles figur */
function lag(svg, tegn){
  const bind = BINDINGER.map(([x1, y1, x2, y2]) => {
    const g = ny(svg, 'g', { class: 'binding' });
    return {
      x1, y1, x2, y2,
      streg: ny(g, 'line', { x1, y1, x2, y2 }),
      a: ny(g, 'circle', { cx: x1, cy: y1, r: 7 }),
      b: ny(g, 'circle', { cx: x2, cy: y2, r: 7 })
    };
  });
  // ladningerne på substratets to halvdele følger med det
  const stofmaerker = ['+', '−'].map((tegnet, i) =>
    ny(tegn.stof[i], 'text', { x: 170 + i * 60, y: 172, class: 'ladning', 'text-anchor': 'middle' }, tegnet));
  let pladser = LADNINGER.laktose;
  const grupper = [0, 1].map(() => {
    const g = ny(svg, 'g', { class: 'gruppe-ph' });
    ny(g, 'circle', { r: 17 });
    return { g, tekst: ny(g, 'text', { y: 8, class: 'ladning', 'text-anchor': 'middle' }) };
  });

  return {
    form(navn){
      pladser = LADNINGER[navn];
      if (pladser.stof) stofmaerker.forEach((m, i) => {
        m.setAttribute('x', pladser.stof[i][0]);
        m.setAttribute('y', pladser.stof[i][1]);
      });
    },
    // andel: hvor stor en del der har mistet formen. skade: hvor skævt det tegnes.
    opdater(andel, skade, ladet){
      const brudt = Math.round(BINDINGER.length * andel);
      bind.forEach((p, i) => {
        const vaek = BRYDES.indexOf(i) < brudt;
        const d = vaek ? 7 : 0;
        const lg = Math.hypot(p.x2 - p.x1, p.y2 - p.y1);
        const ux = (p.x2 - p.x1) / lg * d, uy = (p.y2 - p.y1) / lg * d;
        p.a.setAttribute('cx', p.x1 - ux); p.a.setAttribute('cy', p.y1 - uy);
        p.b.setAttribute('cx', p.x2 + ux); p.b.setAttribute('cy', p.y2 + uy);
        p.streg.setAttribute('opacity', vaek ? 0 : 1);
      });
      const ph = ladet !== null;
      grupper.forEach((gr, i) => {
        gr.g.setAttribute('display', ph ? '' : 'none');
        stofmaerker[i].setAttribute('display', ph && !pladser.katalyse ? '' : 'none');
        if (!ph) return;
        const [x, y, dx, dy] = pladser.grupper[i];
        gr.g.setAttribute('transform', `translate(${x + dx * skade} ${y + dy * skade})`);
        // katalyse: den første skal være negativ, den anden skal have sin H⁺
        gr.tekst.textContent = pladser.katalyse
          ? ((i === 0) === ladet[i] ? '−' : 'H')
          : ladet[i] ? (i ? '+' : '−') : '0';
        gr.g.classList.toggle('forkert', !ladet[i]);
      });
    }
  };
}

export function startForholdB(){
  const roligt = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const svg = el('bf-scene');
  const tegnFigur = figur(svg, false, 3);
  const ekstra = lag(svg, tegnFigur);
  const graf = el('bf-graf');
  const smaa = Array.from({ length: 10 }, (_, i) =>
    ny(el('bf-molekyler'), 'path', { transform: `translate(${i * 340} 0)` }));

  // det undersøgte udsnit af hver kurve
  const tilstande = {};
  for (const k of [TEMP, ...Object.values(PH)])
    tilstande[k.id] = { x: k.start, fra: k.start, til: k.start };
  const provet = new Set([10]);   // de varigheder, eleven har valgt

  let faktor = 'temp', enzym = 'amylase', minutter = 10;
  let heleKurven = false, pause = false, synlig = false;
  let t = 0, tid = 0, sidste = null, billede = null;

  const kurve = () => faktor === 'temp' ? TEMP : PH[enzym];
  const lomme = () => faktor === 'temp' ? 'laktose' : FORM[enzym];
  const st = () => tilstande[kurve().id];
  const nu = () => {
    const k = kurve(), x = st().x;
    return { x, uden: k.uden(x), form: k.form(x, minutter), v: hastighed(k, x, minutter) };
  };
  const skaevhed = form => klem((1 - form - 0.4) / 0.4);
  const ladninger = (k, x) => k.id === 'temp' ? null : [k.gruppe1(x) >= 0.5, k.gruppe2(x) >= 0.5];
  const vaerdi = x => faktor === 'temp' ? Math.round(x) + ' °C' : 'pH ' + komma(x);

  /* ── Forklaringen af det, der sker lige nu ───────────── */
  function forklaring(){
    const k = kurve(), { x, form, v } = nu();
    const opt = k.optimum[minutter];
    const hoejest = hastighed(k, opt, minutter);
    if (faktor === 'temp'){
      if (form < 0.25) return 'Varmebevægelserne har revet de fleste svage bindinger over. Tertiærstrukturen er væk, og det aktive sted findes ikke mere.';
      if (v >= 0.95 * hoejest) return `Tæt på optimum for ${minutter === 1 ? '1 minut' : minutter + ' minutter'}: her giver de to modsatte virkninger det største produkt.`;
      if (x > opt) return 'Over optimum: hvert helt enzym arbejder hurtigere end før, men der er færre hele enzymer tilbage.';
      if (x < 20) return 'Koldt: kun få sammenstød har energi nok til at komme over aktiveringsenergien. Bindingerne holder, så formen er intakt.';
      return 'Varmere: sammenstødene bliver lidt hyppigere, og især får flere af dem energi nok til, at reaktionen sker.';
    }
    if (form < 0.5) return 'Så langt fra optimum skifter mange sidegrupper i hele enzymet ladning. Ionbindinger brydes, og tertiærstrukturen går tabt.';
    if (LADNINGER[lomme()].katalyse){
      if (v >= 0.9 * hoejest) return 'Tæt på optimum: den ene sure sidegruppe ved bindingen har afgivet sin H⁺, den anden har sin endnu. Sammen kan de spalte bindingen i substratet.';
      if (x < opt) return 'Surere end optimum: der er mange H⁺. Den negative sidegruppe optager en H⁺ og mister sin ladning. Substratet passer stadig, men bindingen spaltes dårligere.';
      return 'Mere basisk end optimum: der er få H⁺. Sidegruppen, der skal give sin H⁺ videre til substratet, har afgivet den til væsken. Substratet passer stadig, men bindingen spaltes dårligere.';
    }
    if (v >= 0.9 * hoejest) return 'Tæt på optimum: begge sidegrupper i det aktive sted har den rette ladning og holder substratet fast.';
    if (x < opt) return 'Surere end optimum: der er mange H⁺. Den negative sidegruppe optager flere af dem og mister sin ladning, så substratet bindes dårligere.';
    return 'Mere basisk end optimum: der er få H⁺. Den positive sidegruppe afgiver sin og mister ladningen, så substratet bindes dårligere.';
  }

  function visMolekyler(form){
    const antal = Math.max(0, Math.round(10 * (1 - form) - 0.4));
    smaa.forEach((m, i) => {
      const skadet = i >= 10 - antal;
      m.setAttribute('d', enzymform(skadet ? 1 : 0, lomme()));
      m.setAttribute('class', skadet ? 'skadet' : 'hel');
    });
    el('bf-antal').textContent = antal + ' af 10 har mistet formen';
  }

  /* ── Figuren ─────────────────────────────────────────── */
  function tegnScene(){
    const k = kurve(), { x, form, v } = nu();
    const skade = skaevhed(form);
    const ladet = ladninger(k, x);
    const passer = skade <= 0.5 && v >= 2 && (ladet === null || (ladet[0] && ladet[1]));
    // et uladet substrat passer stadig i lommen, men bliver ikke spaltet
    const sidder = !passer && skade <= 0.5 && ladet !== null && LADNINGER[lomme()].katalyse;
    let vis, ryst = null;
    if (sidder) vis = 1;
    else if (roligt) vis = passer ? 1 : 0.4;
    else if (passer) vis = t;
    else vis = 0.55 * Math.abs(Math.sin(tid * 2.4));
    if (!roligt && faktor === 'temp' && (vis < 1 || vis > 2)){
      const udsving = 1 + x / 9, fart = 3 + x / 4;
      const frit = vis < 1 ? 1 - vis : vis - 2;
      ryst = { x: Math.sin(tid * fart) * udsving * frit, y: Math.cos(tid * fart * 1.3) * udsving * 0.5 * frit };
    }
    tegnFigur.form(lomme());
    ekstra.form(lomme());
    tegnFigur(vis, 'ned', skade, ryst);
    ekstra.opdater(1 - form, skade, ladet);
  }

  /* ── Grafen ──────────────────────────────────────────── */
  function tegnGraf(){
    const bredde = Math.max(260, graf.clientWidth), hoejde = Math.max(170, graf.clientHeight);
    graf.setAttribute('viewBox', `0 0 ${bredde} ${hoejde}`);
    graf.textContent = '';
    const k = kurve(), s = st();
    const V = 40, H = 12, T = 22, B = 36;
    const X = x => V + (x - k.min) / (k.max - k.min) * (bredde - V - H);
    const Y = v => hoejde - B - v / k.loft * (hoejde - B - T);

    for (let v = 0; v <= k.loft; v += 50){
      ny(graf, 'line', { x1: V, x2: bredde - H, y1: Y(v), y2: Y(v), class: v ? 'net' : 'akse' });
      ny(graf, 'text', { x: V - 6, y: Y(v) + 4, class: 'tik', 'text-anchor': 'end' }, String(v));
    }
    for (let x = k.min; x <= k.max; x += k.tik){
      ny(graf, 'line', { x1: X(x), x2: X(x), y1: Y(0), y2: Y(0) + 4, class: 'akse' });
      ny(graf, 'text', { x: X(x), y: Y(0) + 16, class: 'tik', 'text-anchor': 'middle' }, String(x));
    }
    ny(graf, 'line', { x1: V, x2: V, y1: Y(0), y2: T, class: 'akse' });
    ny(graf, 'text', { x: (V + bredde - H) / 2, y: hoejde - 3, class: 'titel', 'text-anchor': 'middle' }, k.akse);
    ny(graf, 'text', { x: 4, y: 11, class: 'titel' },
      faktor === 'temp' ? `Gennemsnit over ${minutter} min (%)` : 'Procent');

    // kurver, der går ud over toppen, klippes ved feltets kant
    const sti = (f, fra, til) => {
      const trin = Math.max(1, Math.ceil((til - fra) / (k.max - k.min) * 200));
      let d = '', inde = false;
      for (let i = 0; i <= trin; i++){
        const x = fra + (til - fra) * i / trin, v = f(x);
        if (v > k.loft){
          if (inde) d += 'L' + X(x).toFixed(1) + ' ' + Y(k.loft).toFixed(1);
          inde = false;
          continue;
        }
        d += (inde ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(v).toFixed(1);
        inde = true;
      }
      return d;
    };
    const fra = heleKurven ? k.min : s.fra, til = heleKurven ? k.max : s.til;
    const opt = k.optimum[minutter];

    // de andre varigheder ligger svagt bagved, så optimum kan sammenlignes
    if (faktor === 'temp' && til > fra){
      for (const m of VARIGHEDER){
        if (m === minutter || !provet.has(m)) continue;
        ny(graf, 'path', { d: sti(x => hastighed(k, x, m), fra, til), class: 'anden' });
        const x = Math.max(fra, Math.min(til, k.optimum[m]));
        ny(graf, 'text', { x: X(x), y: Y(hastighed(k, x, m)) - 5, class: 'tik navn', 'text-anchor': 'middle' }, m + ' min');
      }
    }

    const margin = faktor === 'temp' ? 5 : 0.8;
    if (heleKurven || (s.fra <= opt - margin && s.til >= opt + margin)){
      ny(graf, 'line', { x1: X(opt), x2: X(opt), y1: Y(0), y2: T, class: 'optimum' });
      const hoejre = X(opt) < bredde - 130;
      ny(graf, 'text', { x: X(opt) + (hoejre ? 6 : -6), y: T + 4, class: 'titel',
        'text-anchor': hoejre ? 'start' : 'end' }, 'Optimum ' + (faktor === 'temp' ? opt + ' °C' : 'pH ' + opt));
    }

    if (til > fra){
      ny(graf, 'path', { d: sti(x => hastighed(k, x, minutter), fra, til), class: 'kurve' });
      ny(graf, 'path', { d: sti(k.uden, fra, til), class: 'uden' });
      ny(graf, 'path', { d: sti(x => 100 * k.form(x, minutter), fra, til), class: 'form' });
    }

    const { x, uden, form, v } = nu();
    ny(graf, 'line', { x1: X(x), x2: X(x), y1: Y(0), y2: Y(Math.min(k.loft, Math.max(uden, 100 * form))), class: 'tab' });
    if (uden <= k.loft) ny(graf, 'circle', { cx: X(x), cy: Y(uden), r: 4.5, class: 'p-uden' });
    ny(graf, 'circle', { cx: X(x), cy: Y(100 * form), r: 4.5, class: 'p-form' });
    ny(graf, 'circle', { cx: X(x), cy: Y(v), r: 7, class: 'punkt' });
  }

  /* ── Alt det, der ændrer sig ─────────────────────────── */
  function vis(){
    if (!synlig) return;
    const k = kurve(), { x, uden, form, v } = nu();
    const skyder = el('bf-skyder');
    skyder.min = k.min; skyder.max = k.max; skyder.step = k.trin;
    skyder.value = x;
    skyder.dataset.faktor = faktor;
    skyder.setAttribute('aria-valuetext', `${vaerdi(x)}, reaktionshastighed ${pct(v)}`);
    el('bf-skyder-navn').textContent = faktor === 'temp' ? 'Temperatur' : 'pH';
    el('bf-skyder-vaerdi').textContent = faktor === 'temp' ? vaerdi(x) : komma(x);
    el('bf-forhold').textContent = faktor === 'temp'
      ? 'Nye enzymer i hvert reagensglas'
      : `${k.navn} fra ${k.sted} spalter ${k.substrat}, ved 37 °C`;
    el('bf-tegn').innerHTML = LADNINGER[lomme()].katalyse
      ? '<b>−</b> har afgivet sin H⁺, <b>H</b> har sin H⁺'
      : '<b>+</b> <b>−</b> ladninger, <b>0</b> uladet';
    el('bf-uden').textContent = pct(uden);
    el('bf-form').textContent = pct(100 * form);
    el('bf-fart').textContent = pct(v);
    visMolekyler(form);
    const tekst = forklaring();
    if (el('bf-tekst').textContent !== tekst) el('bf-tekst').textContent = tekst;
    tegnScene();
    tegnGraf();
  }

  /* ── Animation ───────────────────────────────────────── */
  function loekke(tidspunkt){
    const dt = sidste === null ? 0 : Math.min(0.05, (tidspunkt - sidste) / 1000);
    sidste = tidspunkt;
    tid += dt;
    // én hel reaktion tager 1,8 s ved 100 %
    t = (t + dt * 3 / 1.8 * nu().v / 100) % 3;
    tegnScene();
    billede = requestAnimationFrame(loekke);
  }
  function styrAnimation(){
    const koer = synlig && !pause && !roligt;
    if (koer && billede === null){ sidste = null; billede = requestAnimationFrame(loekke); }
    if (!koer && billede !== null){ cancelAnimationFrame(billede); billede = null; }
  }

  /* ── Valg ────────────────────────────────────────────── */
  const marker = (attr, valg) => document.querySelectorAll(`[data-${attr}]`).forEach(b =>
    b.setAttribute('aria-pressed', b.dataset[attr] === valg ? 'true' : 'false'));

  el('bf-skyder').addEventListener('input', e => {
    const s = st();
    s.x = Number(e.target.value);
    s.fra = Math.min(s.fra, s.x);
    s.til = Math.max(s.til, s.x);
    vis();
  });
  el('bf-hele').addEventListener('click', () => {
    heleKurven = !heleKurven;
    el('bf-hele').setAttribute('aria-pressed', heleKurven ? 'true' : 'false');
    vis();
  });
  el('bf-pause').hidden = roligt;
  el('bf-pause').addEventListener('click', () => {
    pause = !pause;
    el('bf-pause').setAttribute('aria-pressed', pause ? 'true' : 'false');
    styrAnimation();
  });
  document.querySelectorAll('[data-minutter]').forEach(b => b.addEventListener('click', () => {
    minutter = Number(b.dataset.minutter);
    provet.add(minutter);
    marker('minutter', b.dataset.minutter);
    vis();
  }));
  document.querySelectorAll('[data-benzym]').forEach(b => b.addEventListener('click', () => {
    enzym = b.dataset.benzym;
    marker('benzym', enzym);
    t = 0;
    vis();
  }));
  new ResizeObserver(() => { if (synlig) tegnGraf(); }).observe(graf);

  return {
    vis(valg){
      synlig = true;
      faktor = valg;
      document.querySelectorAll('#b-forhold [data-kun]').forEach(n => n.hidden = n.dataset.kun !== faktor);
      t = 0;
      vis();
      styrAnimation();
    },
    skjul(){ synlig = false; styrAnimation(); }
  };
}
