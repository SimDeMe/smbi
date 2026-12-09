// B-niveau, fanen Koncentration. Udsnittet viser lige så mange enzymer og
// substratmolekyler, som der er valgt, og lige så mange aktive steder er
// optaget, som modellen siger. Grafen viser hastigheden mod den koncentration,
// skyderen ændrer, med loftet «alle aktive steder optaget» stiplet.
import { MODI, MAKS_ENZYMER, MAKS_SUBSTRAT, optaget, hastighed, begraensning } from './model-konc.js';
import { enzymform, ny, STOF, VENSTRE, HOEJRE } from './reaktion.js';

const el = id => document.getElementById(id);
const klem = x => Math.max(0, Math.min(1, x));
const blidt = x => { const k = klem(x); return k * k * (3 - 2 * k); };
const komma = x => x.toFixed(1).replace('.', ',');
const pct = x => Math.round(100 * x) + ' %';

// figurens egne mål (se reaktion.js): enzymet er ca. 292 × 202 med substrat i
const BRED = 292, HOEJ = 202, LOMME = -51;   // lommens midte over enzymets midte
const IND = 0.3, SPALTET = 0.7, SLUT = 1;    // sekunder i én omdannelse

/* Udsnittet med molekylerne */
function udsnit(svg, roligt){
  const lagRing = ny(svg, 'g', {}), lagFri = ny(svg, 'g', {}), lagEnzym = ny(svg, 'g', {}), lagStof = ny(svg, 'g', {});
  let bredde = 0, hoejde = 0, skala = 0.18;
  let pladser = [], hjem = [];
  const enzymer = [];                    // { g, ring, stof, t }
  const frie = [];                       // { g, plads, alder, ... }
  let produkter = [];
  let antalE = 0, antalS = 0;
  let tid = 0;

  function molekyle(lag){
    const g = ny(lag, 'g', {});
    const midt = ny(g, 'g', { transform: 'translate(-200 -150)' });
    const v = ny(midt, 'g', {}), h = ny(midt, 'g', {});
    ny(v, 'path', { d: VENSTRE, fill: STOF.galaktose });
    ny(h, 'path', { d: HOEJRE, fill: STOF.glukose });
    const binding = ny(midt, 'rect', { x: 183, y: 126, width: 34, height: 14, rx: 7, fill: '#FFF9EE' });
    return { g, v, h, binding };
  }
  const saet = (m, x, y, vinkel = 0) =>
    m.g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${vinkel.toFixed(0)}) scale(${skala.toFixed(3)})`);

  /* Faste pladser til enzymerne, så de ikke flytter sig, når der kommer flere */
  function laegPladser(){
    let bedst = null;
    for (const [k, r] of [[5, 4], [4, 5], [7, 3], [10, 2]]){
      const s = Math.min(bredde / k * 0.68 / BRED, hoejde / r * 0.72 / HOEJ);
      if (!bedst || s > bedst.s) bedst = { k, r, s };
    }
    const { k, r } = bedst;
    skala = Math.min(0.24, bedst.s);
    const alle = [];
    const luft = 12;   // så ringene ikke klippes i siderne
    for (let j = 0; j < r; j++)
      for (let i = 0; i < k; i++)
        alle.push({ x: luft + (bredde - 2 * luft) * (i + 0.5 + (j % 2 ? 0.1 : -0.1)) / k, y: hoejde * (j + 0.5) / r });
    // rækkefølgen spreder de første enzymer ud over hele udsnittet
    const valgt = [];
    let naeste = alle.reduce((a, b) =>
      Math.hypot(b.x - bredde * 0.3, b.y - hoejde * 0.3) < Math.hypot(a.x - bredde * 0.3, a.y - hoejde * 0.3) ? b : a);
    const pladstal = Math.min(MAKS_ENZYMER, alle.length);
    while (valgt.length < pladstal){
      valgt.push(naeste);
      alle.splice(alle.indexOf(naeste), 1);
      let afstand = -1;
      for (const p of alle){
        const d = Math.min(...valgt.map(q => Math.hypot(p.x - q.x, (p.y - q.y) * 1.3)));
        if (d > afstand){ afstand = d; naeste = p; }
      }
    }
    pladser = valgt;
  }

  /* Hjemsteder til de frie molekyler: jævnt spredt og helst fri af enzymerne */
  function laegHjem(){
    const kant = 62 * skala, trin = 7;
    const kandidater = [];
    for (let y = kant; y <= hoejde - kant; y += trin)
      for (let x = kant; x <= bredde - kant; x += trin){
        // straf for at dække et enzym, og især for at ligge ved en lomme
        let straf = 0;
        for (let i = 0; i < antalE; i++){
          const p = pladser[i], dx = Math.abs(x - p.x), dy = y - p.y;
          const dybde = Math.min(206 * skala - dx, 151 * skala - Math.abs(dy));
          if (dybde > 0) straf = Math.max(straf, Math.min(14, dybde));
          if (dx < 110 * skala && dy < 0 && dy > -150 * skala) straf = 30;
        }
        // lille uorden, så de ikke står på rækker
        const u = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        kandidater.push({ x, y, straf, naer: 60, uorden: (u - Math.floor(u)) * 9 });
      }
    hjem = [];
    for (let n = 0; n < MAKS_SUBSTRAT && kandidater.length; n++){
      let bedst = 0, score = -Infinity;
      kandidater.forEach((c, i) => {
        const s = c.naer - c.straf + c.uorden;
        if (s > score){ score = s; bedst = i; }
      });
      const c = kandidater.splice(bedst, 1)[0];
      hjem.push(c);
      for (const d of kandidater) d.naer = Math.min(d.naer, Math.hypot(c.x - d.x, c.y - d.y));
    }
  }

  const stedFor = f => {
    const p = hjem[f.plads % hjem.length];
    if (roligt) return { x: p.x, y: p.y, vinkel: f.vinkel };
    const a = 22 * skala;
    return {
      x: p.x + a * Math.sin(tid * f.fart + f.fase),
      y: p.y + a * Math.cos(tid * f.fart * 1.37 + f.fase * 2),
      vinkel: f.vinkel + 18 * Math.sin(tid * f.fart * 0.6 + f.fase)
    };
  };

  function nytFrit(blidtFrem){
    const brugt = new Set(frie.map(f => f.plads));
    let plads = 0;
    while (brugt.has(plads)) plads++;
    const m = molekyle(lagFri);
    const f = {
      ...m, plads, alder: blidtFrem ? 0 : 1,
      fase: plads * 2.4, fart: 1.1 + (plads % 5) * 0.23, vinkel: (plads * 47) % 70 - 35
    };
    frie.push(f);
    return f;
  }
  function fjernFrit(f){ f.g.remove(); frie.splice(frie.indexOf(f), 1); }

  const optagne = () => enzymer.filter(e => e.stof).length;
  const maalOptaget = () => Math.min(antalE, antalS, Math.round(optaget(antalE, antalS)));
  const tilfaeldig = liste => liste[Math.floor(Math.random() * liste.length)];

  /* Får antallet af enzymer, frie og bundne molekyler til at passe.
     straks: eleven har ændret noget, så billedet skifter med det samme. */
  function afstem(straks){
    while (enzymer.length < antalE){
      const ring = ny(lagRing, 'ellipse', { class: 'ring' });
      const g = ny(lagEnzym, 'g', {});
      ny(g, 'path', { d: enzymform(0), fill: '#FF6A3D', transform: 'translate(-200 -201)' });
      enzymer.push({ g, ring, stof: null, t: 0 });
    }
    while (enzymer.length > antalE){
      const e = enzymer.pop();
      e.g.remove();
      e.ring.remove();
      if (e.stof) e.stof.g.remove();
    }
    const n = maalOptaget();
    while (optagne() > n){
      const e = tilfaeldig(enzymer.filter(x => x.stof));
      e.stof.g.remove();
      e.stof = null;
    }
    while (optagne() < n){
      const i = enzymer.indexOf(tilfaeldig(enzymer.filter(x => !x.stof)));
      const e = enzymer[i], p = pladser[i];
      let fra = null;
      if (!straks && frie.length){
        const naer = f => Math.hypot(stedFor(f).x - p.x, stedFor(f).y - p.y);
        const f = frie.reduce((a, b) => naer(b) < naer(a) ? b : a);
        fra = stedFor(f);
        fjernFrit(f);
      }
      e.stof = molekyle(lagStof);
      e.stof.fra = fra;
      e.t = straks ? (roligt ? 0.5 : IND + Math.random() * (SLUT - IND)) : 0;
    }
    const skalVaere = antalS - optagne();
    while (frie.length > skalVaere) fjernFrit(frie[frie.length - 1]);
    while (frie.length < skalVaere) nytFrit(!straks);
  }

  function tegn(){
    enzymer.forEach((e, i) => {
      const p = pladser[i];
      e.g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${skala.toFixed(3)})`);
      // ringen viser, at det aktive sted er optaget
      e.ring.setAttribute('cx', p.x);
      e.ring.setAttribute('cy', p.y);
      e.ring.setAttribute('rx', 170 * skala);
      e.ring.setAttribute('ry', 138 * skala);
      e.ring.setAttribute('display', e.stof ? '' : 'none');
      if (!e.stof) return;
      const m = e.stof, ly = p.y + LOMME * skala;
      const k = m.fra ? blidt(e.t / IND) : 1;
      const fra = m.fra || { x: p.x, y: ly, vinkel: 0 };
      saet(m, fra.x + (p.x - fra.x) * k, fra.y + (ly - fra.y) * k, fra.vinkel * (1 - k));
      m.binding.setAttribute('opacity', e.t < SPALTET ? 1 : 0);
    });
    for (const f of frie){
      const s = stedFor(f);
      saet(f, s.x, s.y, s.vinkel);
      f.g.setAttribute('opacity', f.alder);
    }
    for (const pr of produkter){
      const k = pr.alder / 0.55;
      saet(pr.m, pr.x, pr.y - 70 * skala * blidt(k));
      pr.m.v.setAttribute('transform', `translate(${-65 * blidt(k)} 0)`);
      pr.m.h.setAttribute('transform', `translate(${65 * blidt(k)} 0)`);
      pr.m.g.setAttribute('opacity', klem(2 - 2 * k));
    }
  }

  function ryd(){
    produkter.forEach(p => p.m.g.remove());
    produkter = [];
  }

  return {
    optagne,
    saetAntal(E, S){
      const nyE = E !== antalE;
      antalE = E; antalS = S;
      if (!bredde) return;
      if (nyE){ laegHjem(); ryd(); }
      afstem(true);
      tegn();
    },
    maal(){
      const b = svg.clientWidth, h = svg.clientHeight;
      if (!b || !h || (b === bredde && h === hoejde)) return;
      bredde = b; hoejde = h;
      svg.setAttribute('viewBox', `0 0 ${b} ${h}`);
      laegPladser();
      laegHjem();
      ryd();
      afstem(true);
      tegn();
    },
    skridt(dt){
      if (!bredde) return;
      tid += dt;
      for (const f of frie) f.alder = Math.min(1, f.alder + dt / 0.4);
      for (const pr of produkter) pr.alder += dt;
      produkter = produkter.filter(pr => pr.alder < 0.55 || (pr.m.g.remove(), false));
      enzymer.forEach((e, i) => {
        if (!e.stof) return;
        e.t += dt;
        if (e.t < SLUT) return;
        // produkterne slipper
        produkter.push({ m: e.stof, x: pladser[i].x, y: pladser[i].y + LOMME * skala, alder: 0 });
        e.stof = null;
      });
      afstem(false);
      tegn();
    }
  };
}

export function startKoncentration(){
  const roligt = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const boks = el('k-boks');
  const molekyler = udsnit(boks, roligt);
  const graf = el('k-graf');

  // det undersøgte udsnit af hver kurve og de valg, eleven har prøvet
  const tilstande = {};
  for (const [id, m] of Object.entries(MODI))
    tilstande[id] = { x: m.start, fra: m.start, til: m.start, valg: m.standard, provet: new Set([m.standard]) };

  let modus = 's';
  let heleKurven = false, pause = false, synlig = false;
  let sidste = null, billede = null;

  const m = () => MODI[modus];
  const st = () => tilstande[modus];
  const nu = () => {
    const { E, S } = m().antal(st().x, st().valg);
    return { E, S, v: hastighed(E, S), ...begraensning(E, S) };
  };

  function forklaring({ E, S, faktor }){
    if (!E) return 'Uden enzym går reaktionen så langsomt, at der ikke er noget at måle.';
    if (!S) return 'Intet substrat: alle aktive steder er tomme, og der sker ingen reaktion.';
    if (modus === 's'){
      if (faktor === 'substrat') return 'Mange aktive steder står tomme og venter. Mere substrat giver flere træffere, så hastigheden stiger tydeligt.';
      if (faktor === 'begge') return 'Flere og flere aktive steder er optaget. Nyt substrat har sværere ved at finde et ledigt sted, så kurven bøjer af.';
      if (optaget(E, S) / E >= 0.85) return 'Mætning: næsten alle aktive steder er optaget. Nyt substrat må vente på et ledigt sted, så mere substrat gør næsten ingen forskel.';
      return 'De fleste aktive steder er optaget. Mere substrat giver kun lidt ekstra nu, men flere enzymer giver meget.';
    }
    if (faktor === 'enzym') return 'Der er substrat nok til hvert nyt enzym, så hastigheden stiger næsten i takt med enzymkoncentrationen.';
    if (faktor === 'begge') return 'Nu skal substratet deles mellem flere enzymer. Hvert ekstra enzym giver lidt mindre end det forrige.';
    return 'Der er flere aktive steder, end substratet kan holde optaget. Flere enzymer hjælper næsten ikke.';
  }

  /* ── Grafen ──────────────────────────────────────────── */
  function tegnGraf(){
    const bredde = Math.max(260, graf.clientWidth), hoejde = Math.max(170, graf.clientHeight);
    graf.setAttribute('viewBox', `0 0 ${bredde} ${hoejde}`);
    graf.textContent = '';
    const k = m(), s = st();
    const V = 34, H = 12, T = 22, B = 36;
    const X = x => V + x / k.max * (bredde - V - H);
    const Y = v => hoejde - B - v / k.loft * (hoejde - B - T);

    for (let v = 0; v <= k.loft; v += k.ytik){
      ny(graf, 'line', { x1: V, x2: bredde - H, y1: Y(v), y2: Y(v), class: v ? 'net' : 'akse' });
      ny(graf, 'text', { x: V - 6, y: Y(v) + 4, class: 'tik', 'text-anchor': 'end' }, String(v));
    }
    for (let x = 0; x <= k.max; x += k.tik){
      ny(graf, 'line', { x1: X(x), x2: X(x), y1: Y(0), y2: Y(0) + 4, class: 'akse' });
      ny(graf, 'text', { x: X(x), y: Y(0) + 16, class: 'tik', 'text-anchor': 'middle' }, String(x));
    }
    ny(graf, 'line', { x1: V, x2: V, y1: Y(0), y2: T, class: 'akse' });
    ny(graf, 'text', { x: (V + bredde - H) / 2, y: hoejde - 3, class: 'titel', 'text-anchor': 'middle' }, k.akse);
    ny(graf, 'text', { x: 4, y: 11, class: 'titel' }, 'Omdannede molekyler pr. sekund');

    const kurve = (valg, fra, til) => {
      let d = '';
      for (let i = 0; i <= 120; i++){
        const x = fra + (til - fra) * i / 120;
        const { E, S } = k.antal(x, valg);
        d += (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(hastighed(E, S)).toFixed(1);
      }
      return d;
    };
    const fra = heleKurven ? 0 : s.fra, til = heleKurven ? k.max : s.til;

    // loftet: hvis alle aktive steder var optaget
    const loft = x => k.antal(x, s.valg).E;
    ny(graf, 'path', { d: `M${X(0)} ${Y(loft(0))}L${X(k.max)} ${Y(loft(k.max))}`, class: 'uden' });
    if (modus === 's')
      ny(graf, 'text', { x: V + 8, y: Y(s.valg) - 8, class: 'tik navn loft' }, `alle ${s.valg} aktive steder optaget`);
    else
      ny(graf, 'text', { x: X(11) - 6, y: Y(11) - 5, class: 'tik navn loft', 'text-anchor': 'end' }, 'alle aktive steder optaget');

    // de andre valg ligger svagt bagved til sammenligning
    if (til > fra){
      for (const valg of k.valg){
        if (valg === s.valg || !s.provet.has(valg)) continue;
        ny(graf, 'path', { d: kurve(valg, fra, til), class: 'anden' });
        const { E, S } = k.antal(til, valg);
        ny(graf, 'text', { x: X(til) - 6, y: Y(hastighed(E, S)) + 13, class: 'tik navn', 'text-anchor': 'end' }, `${valg} ${k.enhed}`);
      }
      ny(graf, 'path', { d: kurve(s.valg, fra, til), class: 'kurve' });
    }

    const { E, v } = nu();
    ny(graf, 'line', { x1: X(s.x), x2: X(s.x), y1: Y(0), y2: Y(E), class: 'tab' });
    ny(graf, 'circle', { cx: X(s.x), cy: Y(E), r: 4.5, class: 'p-uden' });
    ny(graf, 'circle', { cx: X(s.x), cy: Y(v), r: 7, class: 'punkt' });
  }

  /* ── Alt det, der ændrer sig ─────────────────────────── */
  function vis(){
    if (!synlig) return;
    const k = m(), s = st(), t = nu();
    const { E, S, v, mereS, mereE, faktor } = t;

    molekyler.saetAntal(E, S);
    molekyler.maal();
    const n = molekyler.optagne();
    el('k-antal').textContent = `${n} af ${E} aktive steder er optaget`;

    const skyder = el('k-skyder');
    skyder.min = 0; skyder.max = k.max; skyder.step = 1;
    skyder.value = s.x;
    skyder.setAttribute('aria-valuetext', `${s.x}, ${n} af ${E} aktive steder optaget, hastighed ${komma(v)} pr. sekund`);
    el('k-skyder-navn').textContent = k.navn;
    el('k-skyder-vaerdi').textContent = s.x;

    el('k-steder').textContent = E;
    el('k-andel').textContent = E ? pct(v / E) : '–';
    el('k-fart').textContent = komma(v);
    el('k-mere-s').textContent = mereS === null ? '–' : '+' + pct(mereS);
    el('k-mere-e').textContent = mereE === null ? '–' : '+' + pct(mereE);
    el('k-faktor').textContent = { substrat: 'substratet', enzym: 'enzymet', begge: 'begge dele' }[faktor];

    const tekst = forklaring(t);
    if (el('k-tekst').textContent !== tekst) el('k-tekst').textContent = tekst;
    tegnGraf();
  }

  /* ── Animation ───────────────────────────────────────── */
  function loekke(tidspunkt){
    const dt = sidste === null ? 0 : Math.min(0.05, (tidspunkt - sidste) / 1000);
    sidste = tidspunkt;
    molekyler.skridt(dt);
    billede = requestAnimationFrame(loekke);
  }
  function styrAnimation(){
    const koer = synlig && !pause && !roligt;
    if (koer && billede === null){ sidste = null; billede = requestAnimationFrame(loekke); }
    if (!koer && billede !== null){ cancelAnimationFrame(billede); billede = null; }
  }

  /* ── Valg ────────────────────────────────────────────── */
  const antalKnapper = [...document.querySelectorAll('[data-kantal]')];
  function marker(){
    document.querySelectorAll('[data-kx]').forEach(b =>
      b.setAttribute('aria-pressed', b.dataset.kx === modus ? 'true' : 'false'));
    el('k-fast').textContent = m().fast;
    antalKnapper.forEach((b, i) => {
      b.textContent = m().valg[i];
      b.setAttribute('aria-pressed', m().valg[i] === st().valg ? 'true' : 'false');
    });
    el('k-skyder').dataset.faktor = modus;
    document.querySelectorAll('#b-konc [data-kun]').forEach(n => n.hidden = n.dataset.kun !== modus);
  }

  el('k-skyder').addEventListener('input', e => {
    const s = st();
    s.x = Number(e.target.value);
    s.fra = Math.min(s.fra, s.x);
    s.til = Math.max(s.til, s.x);
    vis();
  });
  document.querySelectorAll('[data-kx]').forEach(b => b.addEventListener('click', () => {
    modus = b.dataset.kx;
    marker();
    vis();
  }));
  antalKnapper.forEach((b, i) => b.addEventListener('click', () => {
    const s = st();
    s.valg = m().valg[i];
    s.provet.add(s.valg);
    marker();
    vis();
  }));
  el('k-hele').addEventListener('click', () => {
    heleKurven = !heleKurven;
    el('k-hele').setAttribute('aria-pressed', heleKurven ? 'true' : 'false');
    vis();
  });
  el('k-pause').hidden = roligt;
  el('k-pause').addEventListener('click', () => {
    pause = !pause;
    el('k-pause').setAttribute('aria-pressed', pause ? 'true' : 'false');
    styrAnimation();
  });
  new ResizeObserver(() => { if (synlig){ molekyler.maal(); tegnGraf(); } }).observe(graf);
  new ResizeObserver(() => { if (synlig) molekyler.maal(); }).observe(boks);
  marker();

  return {
    vis(){
      synlig = true;
      vis();
      styrAnimation();
    },
    skjul(){ synlig = false; styrAnimation(); }
  };
}
