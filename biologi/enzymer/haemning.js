// B-niveau, fanen Hæmning. Udsnittet viser 8 enzymer med substrat og hæmmere.
// Et aktivt sted er optaget af substrat (lyserød ring, reaktionen foregår),
// blokeret af en hæmmer (grå ring, intet sker) eller ledigt. Grafen viser
// hastigheden med og uden hæmmer og tegnes, mens eleven skruer.
import { MODI, ENZYMER, MAKS_S, MAKS_I, bundet, uden, loft, tegnet } from './model-haemning.js';
import { enzymform, ny, STOF, VENSTRE, HOEJRE, HAEMMER } from './reaktion.js';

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
  const enzymer = [];                    // { g, ring, stof: molekyle eller null }
  const frie = { s: [], i: [] };         // frie molekyler af hvert slags
  let produkter = [];
  let antal = { s: 0, i: 0 }, maal = { s: 0, i: 0 };
  let varigt = false;
  let tid = 0;

  /* substrat ('s') med de to halvdele, eller hæmmer ('i') i ét stykke */
  function molekyle(lag, type){
    const g = ny(lag, 'g', {});
    const midt = ny(g, 'g', { transform: 'translate(-200 -150)' });
    if (type === 'i'){
      ny(midt, 'path', { d: HAEMMER, fill: STOF.haemmer });
      // den kemiske binding, når hæmmeren sidder fast for altid
      const laas = ny(midt, 'rect', { x: 123, y: 143, width: 34, height: 14, rx: 7, fill: '#FFF9EE', display: 'none' });
      return { g, type, laas };
    }
    const v = ny(midt, 'g', {}), h = ny(midt, 'g', {});
    ny(v, 'path', { d: VENSTRE, fill: STOF.galaktose });
    ny(h, 'path', { d: HOEJRE, fill: STOF.glukose });
    const binding = ny(midt, 'rect', { x: 183, y: 126, width: 34, height: 14, rx: 7, fill: '#FFF9EE' });
    return { g, type, v, h, binding };
  }
  const saet = (m, x, y, vinkel = 0) =>
    m.g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${vinkel.toFixed(0)}) scale(${skala.toFixed(3)})`);

  for (let i = 0; i < ENZYMER; i++){
    const ring = ny(lagRing, 'ellipse', { class: 'ring' });
    const g = ny(lagEnzym, 'g', {});
    ny(g, 'path', { d: enzymform(0), fill: '#FF6A3D', transform: 'translate(-200 -201)' });
    enzymer.push({ g, ring, stof: null });
  }

  /* Faste pladser til de otte enzymer */
  function laegPladser(){
    let bedst = null;
    for (const [k, r] of [[4, 2], [3, 3], [5, 2], [4, 3]]){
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
    while (valgt.length < ENZYMER){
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
        for (let i = 0; i < ENZYMER; i++){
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
    for (let n = 0; n < MAKS_S + MAKS_I && kandidater.length; n++){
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

  function nytFrit(type, blidtFrem){
    // hjemstederne deles af begge slags, så de ikke ligger oven på hinanden
    const brugt = new Set([...frie.s, ...frie.i].map(f => f.plads));
    let plads = 0;
    while (brugt.has(plads)) plads++;
    const m = molekyle(lagFri, type);
    const f = {
      ...m, plads, alder: blidtFrem ? 0 : 1,
      fase: plads * 2.4, fart: 1.1 + (plads % 5) * 0.23, vinkel: (plads * 47) % 70 - 35
    };
    frie[type].push(f);
    return f;
  }
  function fjernFrit(type, f){ f.g.remove(); frie[type].splice(frie[type].indexOf(f), 1); }

  const bundne = type => enzymer.filter(e => e.stof && e.stof.type === type);
  const tilfaeldig = liste => liste[Math.floor(Math.random() * liste.length)];

  function bind(type, straks){
    const e = tilfaeldig(enzymer.filter(x => !x.stof));
    const p = pladser[enzymer.indexOf(e)];
    let fra = null;
    if (!straks && frie[type].length){
      const naer = f => Math.hypot(stedFor(f).x - p.x, stedFor(f).y - p.y);
      const f = frie[type].reduce((a, b) => naer(b) < naer(a) ? b : a);
      fra = stedFor(f);
      fjernFrit(type, f);
    }
    const m = molekyle(lagStof, type);
    m.fra = fra;
    // en konkurrerende hæmmer slipper igen efter nogle sekunder
    m.levetid = 2.5 + Math.random() * 3;
    const slut = type === 's' ? SLUT : m.levetid;
    m.t = straks ? (roligt ? 0.5 : IND + Math.random() * (slut - IND)) : 0;
    e.stof = m;
  }

  /* Får antallet af bundne og frie molekyler til at passe.
     straks: eleven har ændret noget, så billedet skifter med det samme. */
  function afstem(straks){
    for (const type of ['i', 's']){
      let b = bundne(type);
      while (b.length > maal[type]){
        const e = tilfaeldig(b);
        e.stof.g.remove();
        e.stof = null;
        b = bundne(type);
      }
    }
    for (const type of ['i', 's'])
      while (bundne(type).length < maal[type]) bind(type, straks);
    for (const type of ['s', 'i']){
      const skalVaere = antal[type] - bundne(type).length;
      while (frie[type].length > skalVaere) fjernFrit(type, frie[type][frie[type].length - 1]);
      while (frie[type].length < skalVaere) nytFrit(type, !straks);
    }
  }

  function tegn(){
    enzymer.forEach((e, i) => {
      const p = pladser[i];
      e.g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${skala.toFixed(3)})`);
      // ringen viser, at det aktive sted er optaget: lyserød af substrat, grå af en hæmmer
      e.ring.setAttribute('cx', p.x);
      e.ring.setAttribute('cy', p.y);
      e.ring.setAttribute('rx', 170 * skala);
      e.ring.setAttribute('ry', 138 * skala);
      e.ring.setAttribute('display', e.stof ? '' : 'none');
      if (!e.stof) return;
      const m = e.stof, ly = p.y + LOMME * skala;
      e.ring.setAttribute('class', m.type === 'i' ? 'ring blokeret' : 'ring');
      const k = m.fra ? blidt(m.t / IND) : 1;
      const fra = m.fra || { x: p.x, y: ly, vinkel: 0 };
      saet(m, fra.x + (p.x - fra.x) * k, fra.y + (ly - fra.y) * k, fra.vinkel * (1 - k));
      if (m.type === 's') m.binding.setAttribute('opacity', m.t < SPALTET ? 1 : 0);
      else m.laas.setAttribute('display', varigt && k >= 1 ? '' : 'none');
    });
    for (const type of ['s', 'i'])
      for (const f of frie[type]){
        const s = stedFor(f);
        saet(f, s.x, s.y, s.vinkel);
        f.g.setAttribute('opacity', f.alder);
      }
    for (const pr of produkter){
      const k = pr.alder / 0.55;
      saet(pr.m, pr.x, pr.y - 70 * skala * blidt(k));
      if (pr.m.type === 's'){
        pr.m.v.setAttribute('transform', `translate(${-65 * blidt(k)} 0)`);
        pr.m.h.setAttribute('transform', `translate(${65 * blidt(k)} 0)`);
      }
      pr.m.g.setAttribute('opacity', klem(2 - 2 * k));
    }
  }

  function ryd(){
    produkter.forEach(p => p.m.g.remove());
    produkter = [];
  }

  return {
    taeller: type => bundne(type).length,
    /* S og I: molekyler i udsnittet. bS og bI: hvor mange aktive steder der tegnes optaget. */
    saetAntal(S, I, bS, bI, varig){
      antal = { s: S, i: I };
      maal = { s: bS, i: bI };
      varigt = varig;
      if (!bredde) return;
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
      for (const type of ['s', 'i'])
        for (const f of frie[type]) f.alder = Math.min(1, f.alder + dt / 0.4);
      for (const pr of produkter) pr.alder += dt;
      produkter = produkter.filter(pr => pr.alder < 0.55 || (pr.m.g.remove(), false));
      enzymer.forEach((e, i) => {
        const m = e.stof;
        if (!m) return;
        m.t += dt;
        // substratet er spaltet, og produkterne slipper. En konkurrerende hæmmer
        // slipper også igen, men en varig sidder fast.
        const slipper = m.type === 's' ? m.t >= SLUT : !varigt && m.t >= m.levetid;
        if (!slipper) return;
        produkter.push({ m, x: pladser[i].x, y: pladser[i].y + LOMME * skala, alder: 0 });
        e.stof = null;
      });
      afstem(false);
      tegn();
    }
  };
}

export function startHaemning(){
  const roligt = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const boks = el('h-boks');
  const molekyler = udsnit(boks, roligt);
  const graf = el('h-graf');

  // det undersøgte udsnit af hver kurve og de valg, eleven har prøvet
  const tilstande = {};
  for (const [type, modi] of Object.entries(MODI))
    for (const [id, m] of Object.entries(modi))
      tilstande[type + id] = { x: m.start, fra: m.start, til: m.start, valg: m.standard, provet: new Set([m.standard]) };

  let type = 'k', modus = 's';
  let heleKurven = false, pause = false, synlig = false;
  let sidste = null, billede = null;

  const m = () => MODI[type][modus];
  const st = () => tilstande[type + modus];
  const nu = () => {
    const { S, I } = m().antal(st().x, st().valg);
    const b = bundet(type, S, I);
    return { S, I, v: b.substrat, v0: uden(S), slukket: b.haemmer, tegnet: tegnet(type, S, I) };
  };

  function forklaring({ S, I, v, v0, slukket }){
    if (type === 'v'){
      if (!I) return 'Ingen hæmmer: alle enzymerne virker som sædvanligt.';
      if (slukket >= ENZYMER) return 'Alle enzymerne er slukket for altid. Der sker ingenting mere, uanset hvor meget substrat der er.';
      return `${slukket} af ${ENZYMER} enzymer er slukket for altid. De andre arbejder som før, men der er færre af dem. Mere substrat kan ikke vække de slukkede.`;
    }
    if (!I) return 'Ingen hæmmer: substratet har alle de aktive steder for sig selv.';
    if (!S) return 'Uden substrat sker der ingenting. Hæmmerne sidder i nogle aktive steder, men de omdanner ikke noget.';
    const fald = 1 - v / v0;
    if (fald < 0.12) return 'Substratet vinder næsten alle pladserne, så hæmmeren betyder kun lidt. Det er dem, der er flest af, der vinder konkurrencen.';
    if (fald < 0.4) return 'Substrat og hæmmer kæmper om de samme aktive steder. Hæmmeren sidder i nogle af dem, så hastigheden er lavere end uden hæmmer. Mere substrat vinder pladserne tilbage.';
    return 'Hæmmerne optager mange aktive steder, så substratet kommer sjældent ind. Hastigheden er langt under det, den var uden hæmmer. Prøv at give enzymerne meget mere substrat.';
  }

  /* ── Grafen ──────────────────────────────────────────── */
  function tegnGraf(){
    const bredde = Math.max(260, graf.clientWidth), hoejde = Math.max(170, graf.clientHeight);
    graf.setAttribute('viewBox', `0 0 ${bredde} ${hoejde}`);
    graf.textContent = '';
    const k = m(), s = st();
    const V = 34, H = 12, T = 22, B = 36;
    const YMAKS = ENZYMER, YTIK = 2;
    const X = x => V + x / k.max * (bredde - V - H);
    const Y = v => hoejde - B - v / YMAKS * (hoejde - B - T);

    for (let v = 0; v <= YMAKS; v += YTIK){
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

    const kurve = (valg, fra, til, f) => {
      let d = '';
      for (let i = 0; i <= 120; i++){
        const x = fra + (til - fra) * i / 120;
        const { S, I } = k.antal(x, valg);
        d += (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(f(S, I)).toFixed(1);
      }
      return d;
    };
    const fra = heleKurven ? 0 : s.fra, til = heleKurven ? k.max : s.til;
    const med = (S, I) => bundet(type, S, I).substrat;
    const ude = S => uden(S);

    // loftet, når substratet skrues op: de enzymer, der kan arbejde
    if (modus === 's'){
      const l = loft(type, s.valg);
      ny(graf, 'line', { x1: V, x2: bredde - H, y1: Y(l), y2: Y(l), class: 'loftlinje' });
      // navnet står, hvor kurverne ikke er: under linjen til venstre, når den ligger øverst,
      // ellers over linjen til højre (dér ligger "uden hæmmer"-kurven højere oppe)
      if (type === 'k')
        ny(graf, 'text', { x: V + 8, y: Y(l) + 15, class: 'tik navn loft' }, `alle ${ENZYMER} aktive steder`);
      else
        ny(graf, 'text', { x: bredde - H - 4, y: Y(l) - 5, class: 'tik navn loft', 'text-anchor': 'end' },
          l ? `kun ${l} enzymer virker` : 'alle enzymer er slukket');
    }

    // uden hæmmer, til sammenligning
    const v0 = ude(k.antal(0, s.valg).S);
    if (modus === 'h')
      ny(graf, 'path', { d: `M${X(0)} ${Y(v0)}L${X(k.max)} ${Y(v0)}`, class: 'uden' });
    else if (til > fra)
      ny(graf, 'path', { d: kurve(s.valg, fra, til, S => ude(S)), class: 'uden' });
    {
      const x = modus === 'h' ? k.max : til;
      if (modus === 'h' || til > fra)
        ny(graf, 'text', { x: X(x) - 6, y: Y(modus === 'h' ? v0 : ude(x)) - 7, class: 'tik navn uden-navn', 'text-anchor': 'end' }, 'uden hæmmer');
    }

    // de andre valg ligger svagt bagved til sammenligning
    if (til > fra){
      for (const valg of k.valg){
        if (valg === s.valg || !s.provet.has(valg)) continue;
        ny(graf, 'path', { d: kurve(valg, fra, til, med), class: 'anden' });
        const { S, I } = k.antal(til, valg);
        ny(graf, 'text', { x: X(til) - 6, y: Y(med(S, I)) + 13, class: 'tik navn', 'text-anchor': 'end' }, `${valg} ${k.enhed}`);
      }
      ny(graf, 'path', { d: kurve(s.valg, fra, til, med), class: 'kurve' });
    }

    const { S, I, v } = nu();
    ny(graf, 'line', { x1: X(s.x), x2: X(s.x), y1: Y(0), y2: Y(ude(S)), class: 'tab' });
    ny(graf, 'circle', { cx: X(s.x), cy: Y(ude(S)), r: 4.5, class: 'p-uden' });
    ny(graf, 'circle', { cx: X(s.x), cy: Y(v), r: 7, class: 'punkt' });
  }

  /* ── Alt det, der ændrer sig ─────────────────────────── */
  const ental = (n, en, flere) => n === 1 ? en : flere;
  function vis(){
    if (!synlig) return;
    const k = m(), s = st(), t = nu();
    const { S, I, v, v0 } = t;

    molekyler.saetAntal(S, I, t.tegnet.S, t.tegnet.I, type === 'v');
    molekyler.maal();
    const nS = molekyler.taeller('s'), nI = molekyler.taeller('i'), ledige = ENZYMER - nS - nI;
    el('h-ns').textContent = `${nS} med substrat`;
    el('h-ni').textContent = `${nI} med hæmmer`;
    el('h-nl').textContent = `${ledige} ${ental(ledige, 'ledigt', 'ledige')}`;
    el('h-tegn').setAttribute('aria-label',
      `Af ${ENZYMER} aktive steder har ${nS} substrat, ${nI} har en hæmmer, og ${ledige} er ledige`);

    const skyder = el('h-skyder');
    skyder.min = 0; skyder.max = k.max; skyder.step = 1;
    skyder.value = s.x;
    skyder.setAttribute('aria-valuetext', `${s.x}, hastighed ${komma(v)} pr. sekund`);
    el('h-skyder-navn').textContent = k.navn;
    el('h-skyder-vaerdi').textContent = s.x;

    el('h-uden').textContent = komma(v0);
    el('h-med').textContent = komma(v);
    el('h-fald').textContent = v0 ? pct(1 - v / v0) : '–';

    const tekst = forklaring(t);
    if (el('h-tekst').textContent !== tekst) el('h-tekst').textContent = tekst;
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
  const antalKnapper = [...document.querySelectorAll('[data-hantal]')];
  function marker(){
    document.querySelectorAll('[data-htype]').forEach(b =>
      b.setAttribute('aria-pressed', b.dataset.htype === type ? 'true' : 'false'));
    document.querySelectorAll('[data-hx]').forEach(b =>
      b.setAttribute('aria-pressed', b.dataset.hx === modus ? 'true' : 'false'));
    el('h-fast').textContent = m().fast;
    antalKnapper.forEach((b, i) => {
      b.textContent = m().valg[i];
      b.setAttribute('aria-pressed', m().valg[i] === st().valg ? 'true' : 'false');
    });
    el('h-skyder').dataset.faktor = modus;
    document.querySelectorAll('#b-haem [data-kun]').forEach(n => n.hidden = n.dataset.kun !== type);
  }

  el('h-skyder').addEventListener('input', e => {
    const s = st();
    s.x = Number(e.target.value);
    s.fra = Math.min(s.fra, s.x);
    s.til = Math.max(s.til, s.x);
    vis();
  });
  document.querySelectorAll('[data-htype]').forEach(b => b.addEventListener('click', () => {
    type = b.dataset.htype;
    marker();
    vis();
  }));
  document.querySelectorAll('[data-hx]').forEach(b => b.addEventListener('click', () => {
    modus = b.dataset.hx;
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
  el('h-hele').addEventListener('click', () => {
    heleKurven = !heleKurven;
    el('h-hele').setAttribute('aria-pressed', heleKurven ? 'true' : 'false');
    vis();
  });
  el('h-pause').hidden = roligt;
  el('h-pause').addEventListener('click', () => {
    pause = !pause;
    el('h-pause').setAttribute('aria-pressed', pause ? 'true' : 'false');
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
