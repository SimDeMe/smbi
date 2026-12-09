// Fanerne Temperatur og pH: skyderen styrer forholdene, figuren viser enzymets form
// og hvor hurtigt reaktionen går, og grafen tegnes, efterhånden som eleven
// undersøger den.
import { KURVER, hastighed, denatureret, skaevhed } from './model.js';
import { figur, enzymform, ny } from './reaktion.js';

const el = id => document.getElementById(id);
const klem = (x, a, b) => Math.max(a, Math.min(b, x));

// tal med komma; pH har én decimal, temperatur ingen
const tal = (k, x) => k.id === 'temp' ? String(Math.round(x)) : x.toFixed(1).replace('.', ',');
const vaerdi = (k, x) => k.id === 'temp' ? tal(k, x) + ' °C' : 'pH ' + tal(k, x);

export function startForhold(){
  const roligt = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const tegnFigur = figur(el('f-scene'), false, 3);
  const graf = el('graf');
  // ti molekyler, så man ser, hvor stor en del der har mistet formen
  const smaa = Array.from({ length: 10 }, (_, i) =>
    ny(el('f-molekyler'), 'path', { transform: `translate(${i * 340} 0)` }));

  // hver kurve husker sin egen værdi, sit enzym og det, der er undersøgt
  const tilstande = {};
  for (const id in KURVER){
    const x = KURVER[id].start;
    tilstande[id] = { x, lav: x, hoej: x, fra: x, til: x };
  }

  let faktor = 'temp', enzym = 'amylase';
  let heleKurven = false, pause = false, synlig = false;
  let t = 0, tid = 0, sidste = null, billede = null;

  const kurve = () => KURVER[faktor === 'temp' ? 'temp' : enzym];
  // hvert pH-enzym har sit eget substrat og sin egen lomme
  const form = () => faktor === 'temp' ? 'laktose' : (enzym === 'amylase' ? 'stivelse' : enzym);
  const st = () => tilstande[kurve().id];
  const nuHastighed = () => hastighed(kurve(), st().x, st().lav, st().hoej);

  /* ── Skyder og enzym ─────────────────────────────────── */
  function flyt(x){
    const k = kurve(), s = st();
    s.x = x;
    s.lav = Math.min(s.lav, x);
    s.hoej = Math.max(s.hoej, x);
    undersoegt();
    vis();
  }
  // kurven udvides kun med målinger fra et enzym, der ikke er skadet
  function undersoegt(){
    const k = kurve(), s = st();
    if (hastighed(k, s.x) - hastighed(k, s.x, s.lav, s.hoej) < 1){
      s.fra = Math.min(s.fra, s.x);
      s.til = Math.max(s.til, s.x);
    }
  }
  function nytEnzym(){
    const s = st();
    s.lav = s.hoej = s.x;
    t = 0;
    undersoegt();
    vis();
    el('skyder').focus();
  }

  /* ── Tekst om det, der sker lige nu ──────────────────── */
  function forklaring(){
    const k = kurve(), s = st();
    const v = nuHastighed(), frisk = hastighed(k, s.x);
    const temp = k.id === 'temp';
    if (frisk - v > 5) return temp
      ? 'Enzymet har været for varmt. Det er denatureret og får ikke formen tilbage, selv om du køler ned.'
      : 'Enzymet har været i en for sur eller basisk væske. Det er denatureret og får ikke formen tilbage.';
    if (k.nu(s.x) > 0.5) return 'De fleste enzymer er denatureret: formen er ændret, så substratet ikke passer i det aktive sted.';
    if (v >= 90) return 'Tæt på optimum: her går reaktionen hurtigst.';
    if (temp){
      if (s.x > k.optimum) return 'Over optimum: flere og flere enzymer mister formen, og reaktionen går langsommere.';
      if (s.x < 25) return 'Koldt: molekylerne bevæger sig langsomt og støder sjældent sammen. Enzymet tager ikke skade.';
      return 'Når det bliver varmere, bevæger molekylerne sig hurtigere og støder oftere sammen.';
    }
    return (s.x < k.optimum ? 'Surere' : 'Mere basisk') +
      ' end optimum: det aktive sted ændrer sig en smule, så substratet passer dårligere.';
  }

  function visMolekyler(){
    const k = kurve(), s = st();
    const antal = Math.max(0, Math.round(10 * denatureret(k, s.x, s.lav, s.hoej) - 0.4));
    smaa.forEach((m, i) => {
      const skadet = i >= 10 - antal;
      m.setAttribute('d', enzymform(skadet ? 1 : 0, form()));
      m.setAttribute('class', skadet ? 'skadet' : 'hel');
    });
    el('f-antal').textContent = antal + ' af 10 denatureret';
  }

  /* ── Figuren ─────────────────────────────────────────── */
  function tegnScene(){
    const k = kurve(), s = st();
    const skade = skaevhed(k, s.x, s.lav, s.hoej);
    const v = nuHastighed();
    const passer = skade <= 0.5 && v >= 2;
    let vis, ryst = null;
    if (roligt){
      vis = passer ? 1 : 0.4;
    } else if (passer){
      vis = t;
    } else {
      // substratet støder mod enzymet uden at komme ned i lommen
      vis = 0.55 * Math.abs(Math.sin(tid * 2.4));
    }
    // varmebevægelsen: jo varmere, jo mere ryster det frie substrat
    if (!roligt && k.id === 'temp' && (vis < 1 || vis > 2)){
      const udsving = 1 + s.x / 9;
      const fart = 3 + s.x / 4;
      const frit = vis < 1 ? 1 - vis : vis - 2;
      ryst = { x: Math.sin(tid * fart) * udsving * frit, y: Math.cos(tid * fart * 1.3) * udsving * 0.5 * frit };
    }
    tegnFigur.form(form());
    tegnFigur(vis, 'ned', skade, ryst);
  }

  /* ── Grafen ──────────────────────────────────────────── */
  function tegnGraf(){
    const bredde = Math.max(260, graf.clientWidth), hoejde = Math.max(180, graf.clientHeight);
    graf.setAttribute('viewBox', `0 0 ${bredde} ${hoejde}`);
    graf.textContent = '';
    const k = kurve(), s = st();
    const V = 46, H = 12, T = 34, B = 38;
    const X = x => V + (x - k.min) / (k.max - k.min) * (bredde - V - H);
    const Y = v => hoejde - B - v / 100 * (hoejde - B - T);

    for (let v = 0; v <= 100; v += 25){
      ny(graf, 'line', { x1: V, x2: bredde - H, y1: Y(v), y2: Y(v), class: v ? 'net' : 'akse' });
      ny(graf, 'text', { x: V - 6, y: Y(v) + 4, class: 'tik', 'text-anchor': 'end' }, String(v));
    }
    for (let x = k.min; x <= k.max; x += k.tik){
      ny(graf, 'line', { x1: X(x), x2: X(x), y1: Y(0), y2: Y(0) + 4, class: 'akse' });
      ny(graf, 'text', { x: X(x), y: Y(0) + 17, class: 'tik', 'text-anchor': 'middle' }, String(x));
    }
    ny(graf, 'line', { x1: V, x2: V, y1: Y(0), y2: T, class: 'akse' });
    ny(graf, 'text', { x: (V + bredde - H) / 2, y: hoejde - 4, class: 'titel', 'text-anchor': 'middle' }, k.akse);
    ny(graf, 'text', { x: 4, y: 11, class: 'titel' }, 'Reaktionshastighed (% af højeste)');

    const sti = (kk, fra, til) => {
      const trin = Math.max(1, Math.ceil((til - fra) / (kk.max - kk.min) * 160));
      let d = '';
      for (let i = 0; i <= trin; i++){
        const x = fra + (til - fra) * i / trin;
        d += (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(hastighed(kk, x)).toFixed(1);
      }
      return d;
    };
    const udsnit = (kk, ss) => heleKurven ? [kk.min, kk.max] : [ss.fra, ss.til];
    const fundet = (kk, ss) => {
      const margin = kk.id === 'temp' ? 5 : 0.8;
      return heleKurven || (ss.fra <= kk.optimum - margin && ss.til >= kk.optimum + margin);
    };

    // de andre enzymers kurver ligger svagt bagved, så de kan sammenlignes
    if (k.id !== 'temp'){
      for (const id of ['pepsin', 'amylase', 'trypsin']){
        const kk = KURVER[id], ss = tilstande[id];
        const [fra, til] = udsnit(kk, ss);
        if (id === k.id || til - fra < 0.3) continue;
        ny(graf, 'path', { d: sti(kk, fra, til), class: 'anden' });
        const x = klem(kk.optimum, fra, til);
        ny(graf, 'text', { x: X(x) + (id === 'amylase' ? -6 : 6), y: Y(hastighed(kk, x)) + 12,
          class: 'tik', 'text-anchor': id === 'amylase' ? 'end' : 'start' }, kk.navn);
      }
    }

    if (fundet(k, s)){
      ny(graf, 'line', { x1: X(k.optimum), x2: X(k.optimum), y1: Y(0), y2: Y(100), class: 'optimum' });
      const hoejre = X(k.optimum) < bredde - 150;
      ny(graf, 'text', { x: X(k.optimum) + (hoejre ? 7 : -7), y: Y(100) - 8, class: 'titel',
        'text-anchor': hoejre ? 'start' : 'end' },
        (k.id === 'temp' ? 'Optimum ' : 'pH-optimum ') + (k.id === 'temp' ? vaerdi(k, k.optimum) : k.optimum));
    }

    const [fra, til] = udsnit(k, s);
    if (til > fra) ny(graf, 'path', { d: sti(k, fra, til), class: 'kurve' });

    // punktet: dette enzym lige nu
    const v = nuHastighed(), frisk = hastighed(k, s.x);
    if (frisk - v > 5){
      ny(graf, 'line', { x1: X(s.x), x2: X(s.x), y1: Y(v), y2: Y(frisk), class: 'tab' });
      ny(graf, 'circle', { cx: X(s.x), cy: Y(frisk), r: 5, class: 'friskt' });
    }
    ny(graf, 'circle', { cx: X(s.x), cy: Y(v), r: 7, class: 'punkt' });
  }

  /* ── Alt det, der ændrer sig med skyderen ────────────── */
  function vis(){
    if (!synlig) return;
    const k = kurve(), s = st();
    const v = nuHastighed();
    const skyder = el('skyder');
    skyder.min = k.min; skyder.max = k.max; skyder.step = k.trin;
    skyder.value = s.x;
    skyder.dataset.faktor = faktor;
    skyder.setAttribute('aria-valuetext', `${vaerdi(k, s.x)}, reaktionshastighed ${Math.round(v)} procent`);
    el('skyder-navn').textContent = faktor === 'temp' ? 'Temperatur' : 'pH';
    el('skyder-vaerdi').textContent = faktor === 'temp' ? vaerdi(k, s.x) : tal(k, s.x);
    el('f-forhold').textContent = faktor === 'temp'
      ? 'Et enzym fra mennesket, ved dets bedste pH'
      : `${k.navn} fra ${k.sted} spalter ${k.substrat}, ved 37 °C`;
    el('f-fart').textContent = Math.round(v) + ' %';
    visMolekyler();
    const tekst = forklaring();
    if (el('f-tekst').textContent !== tekst) el('f-tekst').textContent = tekst;
    el('btn-nyt').classList.toggle('skjult', !(hastighed(k, s.x) - v > 5));
    tegnScene();
    tegnGraf();
  }

  /* ── Animation ───────────────────────────────────────── */
  function loekke(nu){
    const dt = sidste === null ? 0 : Math.min(0.05, (nu - sidste) / 1000);
    sidste = nu;
    tid += dt;
    // én hel reaktion tager 1,8 s ved den højeste hastighed
    t = (t + dt * 3 / 1.8 * nuHastighed() / 100) % 3;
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

  function saetFaktor(valg){
    faktor = valg;
    document.querySelectorAll('#c-forhold [data-kun]').forEach(n => n.hidden = n.dataset.kun !== faktor);
    t = 0;
    vis();
  }

  el('skyder').addEventListener('input', e => flyt(Number(e.target.value)));
  el('btn-nyt').addEventListener('click', nytEnzym);
  el('btn-hele').addEventListener('click', () => {
    heleKurven = !heleKurven;
    el('btn-hele').setAttribute('aria-pressed', heleKurven ? 'true' : 'false');
    vis();
  });
  el('btn-pause').hidden = roligt;
  el('btn-pause').addEventListener('click', () => {
    pause = !pause;
    el('btn-pause').setAttribute('aria-pressed', pause ? 'true' : 'false');
    styrAnimation();
  });
  document.querySelectorAll('[data-enzym]').forEach(b => b.addEventListener('click', () => {
    enzym = b.dataset.enzym;
    marker('enzym', enzym);
    t = 0;
    vis();
  }));
  new ResizeObserver(() => { if (synlig) tegnGraf(); }).observe(graf);

  return {
    vis(valg){ synlig = true; saetFaktor(valg); styrAnimation(); },
    skjul(){ synlig = false; styrAnimation(); }
  };
}
