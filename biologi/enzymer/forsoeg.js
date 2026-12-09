// B-niveau, fanen Forsøg. Til venstre planlægger eleven forsøget, til højre
// står glassene, grafen og tabellen, og nederst drager eleven sin konklusion.
// Tallene og vurderingen af designet kommer fra model-forsoeg.js.
import { FORSOEG, HYPOTESER, STIVHED, TID_MAKS, konstante, koer, vurder } from './model-forsoeg.js';
import { ny } from './reaktion.js';

const el = id => document.getElementById(id);
const komma = (x, n) => x.toFixed(n).replace('.', ',');
const BLAA = '#34479B', GUL = '#EBCB63', GELATINE = '#F3D892';
const KOERSEL = 3500;      // ms, som de 10 minutter presses sammen til

const SVAR = { ja: 'Hypotesen støttes', nej: 'Hypotesen afvises', uafgjort: 'Kan ikke afgøres' };

function knap(forael, tekst, valgt, klik){
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn-mini';
  b.textContent = tekst;
  b.setAttribute('aria-pressed', valgt ? 'true' : 'false');
  b.addEventListener('click', () => klik(b));
  forael.append(b);
  return b;
}
const trykket = (b, ja) => b.setAttribute('aria-pressed', ja ? 'true' : 'false');
function afsnit(forael, tekst, klasse){
  const p = document.createElement('p');
  if (klasse) p.className = klasse;
  p.textContent = tekst;
  forael.append(p);
  return p;
}

export function startForsoeg(vedSkift = () => {}){
  const roligt = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const glasSvg = el('fs-glas'), graf = el('fs-graf'), tabel = el('fs-tabel');

  // hver øvelse husker sit eget design og sine egne data
  const nytDesign = x => ({ x, hypotese: '', vaerdier: new Set(), fast: new Set(), kontrol: 'ingen', antal: 1 });
  const tilstande = {};
  for (const [id, ex] of Object.entries(FORSOEG))
    tilstande[id] = { design: nytDesign(ex.uafhaengige[0]), resultat: null, svar: null, visning: 'glas' };

  let id = 'amylase', synlig = false;
  let tid = null;            // sekunder på stopuret, mens forsøget kører
  let billede = null, vagt = null;

  const ex = () => FORSOEG[id];
  const st = () => tilstande[id];
  const dg = () => st().design;
  const faktor = () => ex().faktorer[dg().x];
  const design = () => ({ ...dg(), vaerdier: [...dg().vaerdier] });

  /* Noget i designet er ændret: de gamle data hører ikke til det længere */
  function aendret(){
    standsUr();
    Object.assign(st(), { resultat: null, svar: null, visning: 'glas' });
    vis();
  }

  /* ── Planen ──────────────────────────────────────────── */
  function bygVariable(){
    const boks = el('fs-x');
    boks.textContent = '';
    for (const x of ex().uafhaengige){
      const b = knap(boks, x === 'ph' ? 'pH' : ex().faktorer[x].navn, x === dg().x, () => {
        if (dg().x === x) return;
        st().design = { ...nytDesign(x), kontrol: dg().kontrol, antal: dg().antal };
        [...boks.children].forEach(n => trykket(n, n === b));
        bygValg();
        aendret();
      });
      if (x === 'ph') b.classList.add('enhed');
    }
    const k = el('fs-kontrol');
    k.textContent = '';
    for (const [navn, tekst] of Object.entries(ex().kontroller))
      knap(k, tekst, dg().kontrol === navn, b => {
        dg().kontrol = navn;
        [...k.children].forEach(n => trykket(n, n === b));
        aendret();
      });
    [...el('fs-antal').children].forEach(n => trykket(n, Number(n.dataset.antal) === dg().antal));
  }

  /* hypotese, værdier og det, der kan holdes konstant, følger variablen */
  function bygValg(){
    const hyp = el('fs-hypotese');
    hyp.textContent = '';
    hyp.append(new Option('Vælg din hypotese …', ''));
    for (const [navn, tekst] of Object.entries(HYPOTESER[id][dg().x])) hyp.append(new Option(tekst, navn));
    hyp.value = dg().hypotese;

    const v = el('fs-vaerdier');
    v.textContent = '';
    for (const w of faktor().valg){
      const tekst = dg().x === 'temp' ? `${w} °C` : dg().x === 'ph' ? String(w)
        : dg().x === 'spyt' ? `${String(w).replace('.', ',')} mL` : faktor().vis(w);
      knap(v, tekst, dg().vaerdier.has(w), b => {
        if (!dg().vaerdier.delete(w)) dg().vaerdier.add(w);
        trykket(b, dg().vaerdier.has(w));
        aendret();
      }).classList.add('enhed');
    }
    el('fs-vaerdier-navn').textContent = dg().x === 'ph' ? 'pH-værdier' : 'Værdier';

    const f = el('fs-fast');
    f.textContent = '';
    for (const navn of konstante(id, dg().x)){
      const d = ex().faktorer[navn];
      knap(f, d.vis(d.fast), dg().fast.has(navn), b => {
        if (!dg().fast.delete(navn)) dg().fast.add(navn);
        trykket(b, dg().fast.has(navn));
        aendret();
      }).classList.add('hold', 'enhed');
    }
  }

  const mangler = () => {
    const m = [];
    if (!dg().hypotese) m.push('en hypotese');
    if (!dg().vaerdier.size) m.push('mindst én værdi');
    return m.length ? 'Vælg ' + m.join(' og ') + '.' : '';
  };

  /* ── Kørslen ─────────────────────────────────────────── */
  function standsUr(){
    if (billede !== null) cancelAnimationFrame(billede);
    clearTimeout(vagt);
    billede = null;
    tid = null;
  }
  function faerdig(){
    standsUr();
    st().visning = 'graf';
    vis();
  }
  function start(){
    if (mangler()) return;
    standsUr();
    Object.assign(st(), { resultat: koer(id, design()), svar: null, visning: 'glas' });
    if (roligt){ faerdig(); return; }
    let begyndt = null;
    const skridt = nu => {
      if (begyndt === null) begyndt = nu;
      const k = (nu - begyndt) / KOERSEL;
      if (k >= 1){ faerdig(); return; }
      // uret går langsomt i begyndelsen, hvor glassene skifter tæt efter hinanden
      tid = TID_MAKS * Math.pow(k, 2.2);
      tegnGlas();
      billede = requestAnimationFrame(skridt);
    };
    tid = 0;
    vis();
    billede = requestAnimationFrame(skridt);
    // billederne står stille, når vinduet er skjult; resultatet skal komme alligevel
    vagt = setTimeout(faerdig, KOERSEL + 600);
  }

  /* ── Glassene ────────────────────────────────────────── */
  const grupperNu = () => {
    if (st().resultat) return st().resultat.grupper;
    // planen, før forsøget er kørt: det, der ikke holdes konstant, er ukendt
    const d = design();
    const g = [...d.vaerdier].sort((a, b) => a - b).map(w => ({ vaerdi: w, kontrol: false, glas: Array(d.antal).fill(null) }));
    if (d.kontrol !== 'ingen') g.push({ vaerdi: null, kontrol: true, glas: [null] });
    return g;
  };
  const loese = () => st().resultat ? st().resultat.loest : konstante(id, dg().x).filter(f => !dg().fast.has(f));
  const gruppenavn = g => g.kontrol ? 'kontrol' : faktor().vis(g.vaerdi);

  function tegnGlas(){
    const bredde = glasSvg.clientWidth, hoejde = glasSvg.clientHeight;
    if (!bredde || !hoejde) return;
    glasSvg.setAttribute('viewBox', `0 0 ${bredde} ${hoejde}`);
    glasSvg.textContent = '';
    const grupper = grupperNu(), stiv = ex().maaling === 'stivhed';
    const resultat = st().resultat, slut = resultat && tid === null;

    if (!grupper.length){
      ny(glasSvg, 'text', { x: bredde / 2, y: hoejde / 2, class: 'tom', 'text-anchor': 'middle' }, 'Vælg værdier, så kommer glassene frem.');
      return;
    }
    if (!stiv && resultat){
      const s = Math.round(tid === null ? TID_MAKS : tid);
      ny(glasSvg, 'text', { x: bredde - 8, y: 20, class: 'ur', 'text-anchor': 'end' },
        `Stopur ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
    }

    const fri = loese();
    const linjer = 2 + fri.length;                       // navn, udfald og de løse forhold
    const luft = 14;
    const stykker = grupper.reduce((a, g) => a + g.glas.length, 0);
    // plads i siderne til de vippede glas
    const rand = stiv && slut ? 26 : 0;
    const gb = Math.max(7, Math.min(24, (bredde - 2 * rand - luft * grupper.length - 40) / stykker * 0.78));
    const trin = gb * 1.28;
    // mindst plads til navnet, også ved ét glas
    const gruppebredde = g => Math.max(46, g.glas.length * trin);
    const plads = (bredde - 2 * rand - grupper.reduce((a, g) => a + gruppebredde(g), 0)) / grupper.length;
    const top = 34, bund = hoejde - 8 - linjer * 15;
    const gh = Math.max(40, Math.min(150, bund - top));
    const y0 = top + (bund - top - gh) / 2;
    const defs = ny(glasSvg, 'defs', {});

    let x = rand;
    grupper.forEach((g, i) => {
      const w = gruppebredde(g), felt = w + plads, midt = x + felt / 2;
      g.glas.forEach((glas, j) => {
        const gx = midt - g.glas.length * trin / 2 + j * trin + (trin - gb) / 2, r = gb / 2;
        const form = `M${gx} ${y0}V${y0 + gh - r}A${r} ${r} 0 0 0 ${gx + gb} ${y0 + gh - r}V${y0}`;
        const lag = ny(glasSvg, 'g', {});
        const niveau = y0 + gh * 0.38;
        if (stiv){
          const kendt = slut && glas;
          const vip = kendt ? 28 : 0;
          const cx = gx + r, cy = y0 + gh / 2;
          const om = `rotate(${vip} ${cx} ${cy})`;
          lag.setAttribute('transform', om);
          const klip = ny(ny(defs, 'clipPath', { id: `fs-k${i}-${j}` }), 'path', { d: form + 'Z' });
          klip.setAttribute('transform', om);
          // overfladen følger glasset, når det er stivnet, og ligger vandret, når det flyder
          const v = vip * Math.PI / 180;
          const px = cx - (niveau - cy) * Math.sin(v), py = cy + (niveau - cy) * Math.cos(v);
          const ude = ny(glasSvg, 'g', { 'clip-path': `url(#fs-k${i}-${j})` });
          ny(ude, 'rect', {
            x: px - 2 * gh, y: py, width: 4 * gh, height: 2 * gh, fill: GELATINE, class: 'flade',
            transform: `rotate(${kendt ? vip * (1 - glas.y) : 0} ${px} ${py})`
          });
          glasSvg.append(lag);
        } else {
          const skiftet = glas && glas.t !== null && (tid === null || tid >= glas.t);
          ny(lag, 'path', {
            d: `M${gx} ${niveau}V${y0 + gh - r}A${r} ${r} 0 0 0 ${gx + gb} ${y0 + gh - r}V${niveau}Z`,
            fill: skiftet ? GUL : BLAA
          });
        }
        ny(lag, 'path', { d: form, class: 'glas' });
        ny(lag, 'line', { x1: gx - 2, x2: gx + gb + 2, y1: y0, y2: y0, class: 'glas' });
      });

      const lav = (tekst, nr, klasse) => ny(glasSvg, 'text', {
        x: midt, y: y0 + gh + 16 + nr * 15, class: klasse, 'text-anchor': 'middle'
      }, tekst);
      // smalle felter får korte navne
      const kort = t => felt < 80 ? t.replace('ikke opvarmet', 'rå').replace(' dråber syre', ' dr.').replace('ingen syre', '0 dr.').replace(' mL spyt', ' mL') : t;
      lav(kort(gruppenavn(g)), 0, g.kontrol ? 'g-navn kontrol' : 'g-navn');
      if (slut){
        if (stiv){
          const ens = g.glas.every(q => q.y === g.glas[0].y);
          lav(ens ? STIVHED[g.glas[0].y] : 'blandet', 1, 'g-udfald');
        } else {
          const t = g.glas.filter(q => q.t !== null).map(q => q.t);
          const snit = t.reduce((a, b) => a + b, 0) / t.length;
          lav(!t.length ? 'blå' : t.length < g.glas.length ? 'blandet' : `${Math.round(snit)} s`, 1, 'g-udfald');
        }
      }
      fri.forEach((f, n) => {
        const d = ex().faktorer[f];
        const tekst = resultat ? d.vis(g.forhold[f]) : `${d.tegn} ?`;
        lav(kort(tekst).replace(' mL stivelse', felt < 90 ? ' mL st.' : ' mL stivelse'), 2 + n, 'g-loes');
      });
      x += felt;
    });

    const beskriv = grupper.map(g => `${gruppenavn(g)}: ${g.glas.length} glas`).join(', ');
    glasSvg.setAttribute('aria-label', `Forsøgsopstillingen. ${beskriv}.`);
  }

  /* ── Grafen ──────────────────────────────────────────── */
  function tegnGraf(){
    const res = st().resultat;
    const bredde = graf.clientWidth, hoejde = graf.clientHeight;
    if (!res || !bredde || !hoejde) return;
    graf.setAttribute('viewBox', `0 0 ${bredde} ${hoejde}`);
    graf.textContent = '';
    const stiv = ex().maaling === 'stivhed';
    const grupper = res.grupper;
    const V = stiv ? 62 : 46, H = 8, T = 24, B = 36;
    const maks = Math.max(...grupper.flatMap(g => g.glas.map(q => q.y)), 0.001);
    const trin = [0.002, 0.005, 0.01, 0.02, 0.05].find(s => maks / s <= 5) || 0.1;
    const loft = stiv ? 1.12 : Math.ceil(maks * 1.12 / trin) * trin;
    const Y = v => hoejde - B - v / loft * (hoejde - B - T);
    const felt = (bredde - V - H) / grupper.length;

    if (stiv){
      for (const [v, navn] of [[0, 'stivnet'], [0.5, 'delvist'], [1, 'flydende']]){
        ny(graf, 'line', { x1: V, x2: bredde - H, y1: Y(v), y2: Y(v), class: v ? 'net' : 'akse' });
        ny(graf, 'text', { x: V - 6, y: Y(v) + 4, class: 'tik', 'text-anchor': 'end' }, navn);
      }
    } else {
      for (let v = 0; v <= loft + trin / 2; v += trin){
        ny(graf, 'line', { x1: V, x2: bredde - H, y1: Y(v), y2: Y(v), class: v ? 'net' : 'akse' });
        ny(graf, 'text', { x: V - 6, y: Y(v) + 4, class: 'tik', 'text-anchor': 'end' }, komma(v, trin < 0.01 ? 3 : 2));
      }
    }
    ny(graf, 'line', { x1: V, x2: V, y1: hoejde - B, y2: T, class: 'akse' });
    ny(graf, 'text', { x: 4, y: 12, class: 'titel' }, stiv ? 'Gelatinen' : 'Hastighed v = 1/t (s⁻¹)');
    ny(graf, 'text', { x: (V + bredde - H) / 2, y: hoejde - 3, class: 'titel', 'text-anchor': 'middle' }, faktor().navn);

    grupper.forEach((g, i) => {
      const x = V + felt * (i + 0.5);
      if (g.kontrol) ny(graf, 'line', { x1: V + felt * i, x2: V + felt * i, y1: hoejde - B, y2: T, class: 'tab' });
      const navn = g.kontrol ? 'kontrol' : dg().x === 'spyt' ? `${String(g.vaerdi).replace('.', ',')} mL`
        : dg().x === 'varme' ? (g.vaerdi === 20 ? 'rå' : faktor().vis(g.vaerdi))
        : dg().x === 'syre' ? `${g.vaerdi} dr.` : faktor().vis(g.vaerdi);
      ny(graf, 'text', { x, y: hoejde - B + 16, class: 'tik', 'text-anchor': 'middle' }, navn);
      const bred = Math.min(46, felt * 0.62);
      if (g.glas.length > 1)
        ny(graf, 'line', { x1: x - bred / 2, x2: x + bred / 2, y1: Y(g.snit), y2: Y(g.snit), class: 'snit' });
      g.glas.forEach((q, j) => {
        const dx = g.glas.length > 1 ? (j / (g.glas.length - 1) - 0.5) * bred * 0.8 : 0;
        ny(graf, 'circle', { cx: x + dx, cy: Y(q.y), r: 5, class: 'punkt' });
      });
      if (!stiv && g.glas.every(q => q.t === null))
        ny(graf, 'text', { x, y: Y(0) - 10, class: 'tik', 'text-anchor': 'middle' }, 'blå');
    });
    graf.setAttribute('aria-label', 'Graf over målingerne. ' + grupper.map(g =>
      `${gruppenavn(g)}: ${stiv ? g.glas.map(q => STIVHED[q.y]).join(', ')
        : g.glas.map(q => q.t === null ? 'ikke skiftet' : q.t + ' sekunder').join(', ')}`).join('. '));
  }

  /* ── Tabellen ────────────────────────────────────────── */
  function bygTabel(){
    const res = st().resultat;
    tabel.textContent = '';
    if (!res) return;
    const stiv = ex().maaling === 'stivhed';
    const navne = Object.keys(ex().faktorer);
    const t = document.createElement('table');
    t.createCaption().textContent = 'Simulerede målinger';
    const raekke = (forael, celler, tag = 'td', klasser = []) => {
      const tr = forael.insertRow();
      celler.forEach((c, i) => {
        const n = document.createElement(tag);
        n.textContent = c;
        if (klasser[i]) n.className = klasser[i];
        tr.append(n);
      });
      return tr;
    };
    const stort = s => s === 'pH' ? s : s[0].toUpperCase() + s.slice(1);
    raekke(t.createTHead(), ['Glas', ...navne.map(f => stort(ex().faktorer[f].tegn)),
      ...(stiv ? ['Gelatinen'] : ['t (s)', 'v (s⁻¹)'])], 'th');
    const krop = t.createTBody();
    let nr = 0;
    for (const g of res.grupper)
      for (const q of g.glas){
        const celler = navne.map(f => {
          const d = ex().faktorer[f];
          if (g.kontrol && f === 'spyt') return dg().kontrol === 'kogt' ? 'kogt' : 'vand';
          if (g.kontrol && f === 'saft') return 'vand';
          if (g.kontrol && (f === 'varme' || f === 'syre')) return '–';
          if (f === 'ph') return String(g.forhold[f]);
          return d.vis(g.forhold[f]).replace(/ (spyt|stivelse|saft|syre|plade)$/, '').replace(' dråber', ' dr.');
        });
        raekke(krop, [g.kontrol ? 'kontrol' : String(++nr), ...celler,
          ...(stiv ? [STIVHED[q.y]] : [q.t === null ? 'blå' : String(q.t), q.t === null ? '0' : komma(q.y, 4)])],
          'td', ['', ...navne.map(f => f === dg().x ? 'x' : res.loest.includes(f) ? 'loes' : '')]);
      }
    tabel.append(t);
    afsnit(tabel, stiv ? 'Den uafhængige variabel er fremhævet.'
      : `«blå» = intet farveskift efter ${TID_MAKS / 60} minutter (v sættes til 0). Den uafhængige variabel er fremhævet.`, 'note');
  }

  /* ── Konklusionen ────────────────────────────────────── */
  function bygKonklusion(){
    const boks = el('fs-konkl');
    boks.textContent = '';
    const s = st();
    if (!s.resultat){
      afsnit(boks, 'Planlæg forsøget til venstre: en hypotese, det du ændrer, det du holder konstant, en kontrol og gentagelser. Kør det, og se, om du kan konkludere noget.', 'fs-hjaelp');
      return;
    }
    if (tid !== null){
      afsnit(boks, 'Forsøget kører …', 'fs-hjaelp');
      return;
    }
    afsnit(boks, `Hypotese: ${HYPOTESER[id][dg().x][dg().hypotese]}`, 'fs-hyp');
    const valg = document.createElement('div');
    valg.className = 'seg';
    valg.setAttribute('role', 'group');
    valg.setAttribute('aria-label', 'Hvad viser dine data?');
    boks.append(valg);
    const dom = vurder(id, design(), dg().hypotese, s.resultat);
    const svar = document.createElement('div');
    svar.className = 'fs-svar';
    svar.setAttribute('aria-live', 'polite');
    const visSvar = () => {
      svar.textContent = '';
      if (!s.svar){
        afsnit(svar, 'Se på dine data: hvad kan du konkludere om hypotesen?', 'fs-hjaelp');
        return;
      }
      const rigtigt = s.svar === dom.svar;
      afsnit(svar, rigtigt ? `✓ Ja: ${SVAR[dom.svar].toLowerCase()}.` : `✗ Ikke helt. Her er svaret: ${SVAR[dom.svar].toLowerCase()}.`,
        'fs-dom ' + (rigtigt ? 'rigtig' : 'forkert'));
      if (dom.fejl.length){
        const ul = document.createElement('ul');
        for (const f of dom.fejl){
          const li = document.createElement('li');
          li.textContent = f;
          ul.append(li);
        }
        svar.append(ul);
        afsnit(svar, 'Ret designet til venstre, og kør igen.');
      } else {
        afsnit(svar, [dom.tekst, dom.kontrol, dom.svag].filter(Boolean).join(' '));
      }
    };
    for (const [navn, tekst] of Object.entries(SVAR))
      knap(valg, tekst, s.svar === navn, b => {
        s.svar = navn;
        [...valg.children].forEach(n => trykket(n, n === b));
        visSvar();
      });
    boks.append(svar);
    visSvar();
  }

  /* ── Alt det, der ændrer sig ─────────────────────────── */
  function visVisning(){
    const v = st().visning, res = st().resultat;
    document.querySelectorAll('[data-fsvis]').forEach(b => {
      trykket(b, b.dataset.fsvis === v);
      b.disabled = b.dataset.fsvis !== 'glas' && (!res || tid !== null);
    });
    glasSvg.toggleAttribute('hidden', v !== 'glas');
    graf.toggleAttribute('hidden', v !== 'graf');
    tabel.hidden = v !== 'tabel';
    if (v === 'glas') tegnGlas();
    if (v === 'graf') tegnGraf();
  }

  function vis(){
    if (!synlig) return;
    const m = mangler();
    el('fs-koer').disabled = !!m || tid !== null;
    el('fs-koer').textContent = st().resultat ? 'Kør igen' : 'Kør forsøget';
    el('fs-mangler').textContent = m;
    bygTabel();
    visVisning();
    bygKonklusion();
  }

  function skiftOevelse(nyt){
    standsUr();
    id = nyt;
    document.querySelectorAll('[data-fsx]').forEach(b => trykket(b, b.dataset.fsx === id));
    document.querySelectorAll('#b-forsoeg [data-kun]').forEach(n => n.hidden = n.dataset.kun !== id);
    el('fs-vejledning').href = ex().ovelse;
    bygVariable();
    bygValg();
    vis();
  }

  document.querySelectorAll('[data-fsx]').forEach(b => b.addEventListener('click', () => {
    skiftOevelse(b.dataset.fsx);
    vedSkift(id);
  }));
  el('fs-hypotese').addEventListener('change', e => { dg().hypotese = e.target.value; aendret(); });
  document.querySelectorAll('[data-antal]').forEach(b => b.addEventListener('click', () => {
    dg().antal = Number(b.dataset.antal);
    [...el('fs-antal').children].forEach(n => trykket(n, n === b));
    aendret();
  }));
  el('fs-koer').addEventListener('click', start);
  document.querySelectorAll('[data-fsvis]').forEach(b => b.addEventListener('click', () => {
    st().visning = b.dataset.fsvis;
    visVisning();
  }));
  const tilpas = new ResizeObserver(() => { if (synlig) visVisning(); });
  tilpas.observe(glasSvg);
  tilpas.observe(graf);
  skiftOevelse(id);

  return {
    vis(oevelse){
      synlig = true;
      const nyt = Object.hasOwn(FORSOEG, oevelse) ? oevelse : id;
      if (nyt !== id) skiftOevelse(nyt); else vis();
    },
    skjul(){
      if (tid !== null) faerdig();
      synlig = false;
    }
  };
}
