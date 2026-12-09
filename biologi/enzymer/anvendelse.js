// Anvendelse: eleven vælger enzymet til en opgave i kroppen eller i industrien.
// Under hver binding hænger et mærke, og enzymets aktive sted har samme form
// som de bindinger, det kan klippe. Derfor passer kun ét enzym til hver opgave.
// Figuren er skematisk: farver som i reaktionen (blå substrat, lilla produkt).
import { ny } from './reaktion.js';

const el = id => document.getElementById(id);
const klem = x => Math.max(0, Math.min(1, x));
const blidt = x => { const k = klem(x); return k * k * (3 - 2 * k); };
const BLAA = [79, 195, 247], LILLA = [169, 139, 236];
const bland = k => 'rgb(' + BLAA.map((v, i) => Math.round(v + (LILLA[i] - v) * k)).join(',') + ')';

// formen på bindingens mærke og på enzymets aktive sted
const FORM = {
  amylase:   '-13,0 L-13,9 A13,13 0 0 0 13,9 L13,0',
  protease:  '-15,0 L0,23 L15,0',
  lipase:    '-12,0 L-12,21 L12,21 L12,0',
  laktase:   '-15,0 L-15,9 L-6,9 L-6,22 L6,22 L6,9 L15,9 L15,0',
  cellulase: '-15,0 L-15,22 L0,9 L15,22 L15,0'
};
const NAVN = { amylase: 'Amylase', protease: 'Protease', lipase: 'Lipase', laktase: 'Laktase', cellulase: 'Cellulase' };

const Y = 100;                       // molekylets højde i figuren
const HVILE = { x: 320, y: 196 };    // enzymet, før det bruges
const DOK = Y + 24;                  // enzymet sidder på mærket

/* ── Molekylerne ───────────────────────────────────────
   dele: byggestenene med deres plads. bindinger: a og b er de to dele,
   den holder sammen; k er den kæde, delene flytter sig i. */
function kaede(type, antal = 8){
  const dele = Array.from({ length: antal }, (_, i) => ({ type, x: 320 + (i - (antal - 1) / 2) * 70, k: 0, op: i % 2 === 0 }));
  const bindinger = dele.slice(1).map((d, i) => ({ a: i, b: i + 1, x: (dele[i].x + d.x) / 2, k: 0 }));
  return { dele, bindinger };
}
const stivelse = () => { const m = kaede('glukose'); m.dele.forEach(d => d.op = true); return m; };
const cellulose = () => kaede('glukose');   // hver anden glukose vender på hovedet
const protein = () => kaede('aminosyre');
const fedt = () => ({
  dele: [
    { type: 'hale', x: 188, k: 0 },
    { type: 'glycerol', x: 320, k: 0 },
    { type: 'hale', x: 452, k: 0 }
  ],
  bindinger: [{ a: 0, b: 1, x: 273.5, k: 0 }, { a: 1, b: 2, x: 366.5, k: 0 }]
});
const laktose = () => {
  const dele = [], bindinger = [];
  [130, 320, 510].forEach((midt, k) => {
    dele.push({ type: 'galaktose', x: midt - 31, k }, { type: 'glukose', x: midt + 31, k, maerke: 'Glu' });
    bindinger.push({ a: k * 2, b: k * 2 + 1, x: midt, k });
  });
  return { dele, bindinger };
};

/* ── Opgaverne ─────────────────────────────────────────
   svar: det enzym, der passer. snit: de bindinger, det klipper. */
export const OPGAVER = {
  broed: {
    spm: 'Du tygger på et stykke brød. Stivelsen er lange kæder af glukose.',
    stof: 'Stivelse', produkt: 'Maltose (to glukose)', molekyle: stivelse, svar: 'amylase', snit: [1, 3, 5],
    ja: 'Amylase klipper stivelsen til maltose, både i spyttet og i tyndtarmen. Tyg længe på brødet, så smager det sødt. Enzymet maltase deler bagefter maltosen til glukose.'
  },
  koed: {
    spm: 'Kødet er nået ned i mavesækken. Proteinerne er lange kæder af aminosyrer.',
    stof: 'Protein', produkt: 'Peptider (korte kæder)', molekyle: protein, svar: 'protease', snit: [2, 4],
    ja: 'En protease klipper proteinet til peptider. I mavesækken hedder den pepsin og virker bedst ved pH 2. I tyndtarmen klipper trypsin og andre enzymer videre til aminosyrer.'
  },
  olie: {
    spm: 'Olien fra salatdressingen er nået til tyndtarmen. Et fedtstof er glycerol med tre fedtsyrer.',
    stof: 'Fedtstof', produkt: 'To fedtsyrer og et monoglycerid', molekyle: fedt, svar: 'lipase', snit: [0, 1],
    ja: 'Lipase klipper to fedtsyrer af, så der er et monoglycerid tilbage. Galden har først delt olien i små dråber, så lipasen kan komme til.'
  },
  salat: {
    spm: 'Salaten indeholder cellulose. Det er også kæder af glukose, men hver anden vender på hovedet.',
    stof: 'Cellulose', produkt: 'Korte stykker', molekyle: cellulose, svar: 'cellulase', snit: [1, 3, 5],
    ja: 'Cellulase kan klippe cellulose, men din krop danner den ikke. Derfor går cellulosen gennem tarmen som kostfibre. Køer har mikroorganismer i vommen, der laver cellulase.',
    forkert: { amylase: 'Amylase passer ikke. Stivelse og cellulose består begge af glukose, men bindingerne er forskellige.' }
  },
  plet: {
    spm: 'Der er æg på din bomuldstrøje. Pletten er mest protein. Hvad skal der i vaskemidlet?',
    stof: 'Protein fra æg', produkt: 'Peptider, der skylles væk', molekyle: protein, svar: 'protease', snit: [1, 3, 5],
    ja: 'Protease klipper proteinet i små stykker, der skylles væk, allerede ved 30-40 °C. Bomulden tager ingen skade, for den er cellulose. Uld og silke er protein og må ikke få den slags vaskemiddel.',
    forkert: { cellulase: 'Cellulase passer ikke på æg. Den virker på selve bomulden, som er cellulose.' }
  },
  maelk: {
    spm: 'Et mejeri vil lave laktosefri mælk. Mælkesukkeret laktose er galaktose bundet til glukose.',
    stof: 'Laktose', produkt: 'Galaktose og glukose', molekyle: laktose, svar: 'laktase', snit: [0, 1, 2],
    ja: 'Laktase deler laktosen, så mælken kan drikkes af folk, der ikke selv danner nok laktase. Den smager også lidt sødere.'
  },
  sirup: {
    spm: 'En fabrik vil lave sirup af majsstivelse ved omkring 90 °C. Stivelsen skal først klippes i stykker.',
    stof: 'Majsstivelse', produkt: 'Korte stykker stivelse', molekyle: stivelse, svar: 'amylase', snit: [2, 4],
    ja: 'En amylase fra bakterier klipper stivelsen og tåler varmen. Amylasen i dit spyt ville være denatureret længe før. Et andet enzym gør bagefter stykkerne til glukose.',
    forkert: { cellulase: 'Cellulase passer ikke. Stivelse og cellulose består begge af glukose, men bindingerne er forskellige.' }
  },
  jeans: {
    spm: 'Nye jeans skal se slidte ud. Bomuld er cellulose. Hvilket enzym kan slide i overfladen?',
    stof: 'Cellulose i bomuld', produkt: 'Små stykker, der falder af', molekyle: cellulose, svar: 'cellulase', snit: [1, 3, 5],
    ja: 'Cellulase klipper de yderste bomuldsfibre, så lidt farve følger med af. Det giver et slidt udseende uden at slibe med sten. I vaskemiddel fjerner den fnuller.',
    forkert: { amylase: 'Amylase passer ikke. Stivelse og cellulose består begge af glukose, men bindingerne er forskellige.' }
  }
};

/* ── Tegning ───────────────────────────────────────────── */
const STREG = { stroke: '#17211F', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
const sekskant = r => `M${-r},0 L${-r / 2},${-r * 0.87} L${r / 2},${-r * 0.87} L${r},0 L${r / 2},${r * 0.87} L${-r / 2},${r * 0.87} Z`;

// en fedtsyre: en lang zigzag-hale, tegnet som en tyk streg med sort kant
function hale(g, punkter){
  ny(g, 'polyline', { points: punkter, fill: 'none', ...STREG, 'stroke-width': 17 });
  return ny(g, 'polyline', { points: punkter, fill: 'none', ...STREG, stroke: bland(0), 'stroke-width': 11 });
}

// returnerer de elementer, der skifter farve, når produktet dannes
function tegnDel(g, d){
  if (d.type === 'hale'){
    return [{ n: hale(g, '-72,6 -48,-8 -24,6 0,-8 24,6 48,-8 72,6'), egenskab: 'stroke' }];
  }
  if (d.type === 'glycerol'){
    // den midterste fedtsyre bliver siddende på glycerol
    const f = hale(g, '0,-18 -8,-29 6,-39 -8,-49 6,-59 -2,-66');
    const r = ny(g, 'rect', { x: -33, y: -19, width: 66, height: 38, rx: 6, fill: bland(0), ...STREG });
    ny(g, 'text', { y: 5, class: 'inde', 'text-anchor': 'middle' }, 'Glycerol');
    return [{ n: r, egenskab: 'fill' }, { n: f, egenskab: 'stroke' }];
  }
  if (d.type === 'aminosyre'){
    return [{ n: ny(g, 'circle', { r: 21, fill: bland(0), ...STREG }), egenskab: 'fill' }];
  }
  if (d.op !== undefined){
    // sidegruppen viser, hvilken vej glukosen vender
    const y = d.op ? -1 : 1;
    ny(g, 'path', { d: `M0,${y * 19} L0,${y * 30}`, ...STREG });
    ny(g, 'circle', { cy: y * 33, r: 5, fill: '#FFF9EE', ...STREG, 'stroke-width': 2.5 });
  }
  const s = ny(g, 'path', { d: sekskant(23), fill: bland(0), ...STREG });
  const navn = d.type === 'galaktose' ? 'Gal' : d.maerke;
  if (navn) ny(g, 'text', { y: 5, class: 'inde', 'text-anchor': 'middle' }, navn);
  return [{ n: s, egenskab: 'fill' }];
}

export function startAnvendelse(naarOpgaveSkiftes){
  const roligt = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const svg = el('b-scene');

  let id = null, op = null, mol = null;
  let dele = [], bindinger = [], navnet, enzym, enzymForm, enzymNavn, nej;
  let snit = [], pos = { ...HVILE };       // hvor langt hver binding er klippet, og enzymets plads
  let forloeb = null, billede = null, sidste = null;

  /* hvor meget en del er skubbet, når kæden er klippet */
  const skub = i => mol.bindinger.reduce((s, b, nr) =>
    b.k === mol.dele[i].k ? s + (i > b.a ? 1 : -1) * snit[nr] * 13 : s, 0);
  const bindingX = nr => {
    const b = mol.bindinger[nr];
    return b.x + (skub(b.a) + skub(b.b)) / 2;
  };

  function byg(){
    svg.textContent = '';
    mol = op.molekyle();
    snit = mol.bindinger.map(() => 0);
    pos = { ...HVILE };
    navnet = ny(svg, 'text', { x: 4, y: 18, class: 'navn' }, op.stof);
    bindinger = mol.bindinger.map(() => {
      const g = ny(svg, 'g', {});
      return {
        g,
        streg: ny(g, 'path', STREG),
        maerke: ny(g, 'path', { d: `M${FORM[op.svar]} Z`, transform: `translate(0 ${DOK - Y})`, fill: '#FFF9EE', ...STREG })
      };
    });
    dele = mol.dele.map(d => {
      const g = ny(svg, 'g', {});
      return { g, farves: tegnDel(g, d) };
    });
    enzym = ny(svg, 'g', {});
    enzymForm = ny(enzym, 'path', { fill: '#FF6A3D', ...STREG });
    enzymNavn = ny(enzym, 'text', { y: 52, class: 'navn', 'text-anchor': 'middle' });
    nej = ny(svg, 'text', { class: 'nej', 'text-anchor': 'start' }, '✕ passer ikke');
    nej.setAttribute('opacity', 0);
    visEnzym(null);
  }

  function visEnzym(ase){
    enzymForm.setAttribute('opacity', ase ? 1 : 0.4);
    // uden valg: et blegt, stiplet enzym uden aktivt sted
    const lomme = ase ? ` L${FORM[ase]}` : '';
    enzymForm.setAttribute('d', `M-62,0${lomme} L62,0 C80,26 62,72 0,72 C-62,72 -80,26 -62,0 Z`);
    enzymForm.setAttribute('stroke-dasharray', ase ? 'none' : '7 6');
    enzymNavn.textContent = ase ? NAVN[ase] : 'Enzym?';
  }

  function tegn(){
    const faerdig = op.snit.reduce((s, nr) => s + snit[nr], 0) / op.snit.length;
    dele.forEach((d, i) => {
      d.g.setAttribute('transform', `translate(${mol.dele[i].x + skub(i)} ${Y})`);
      d.farves.forEach(f => f.n.setAttribute(f.egenskab, bland(faerdig)));
    });
    bindinger.forEach((b, nr) => {
      const x = bindingX(nr);
      const { a, b: bb } = mol.bindinger[nr];
      const fra = mol.dele[a].x + skub(a), til = mol.dele[bb].x + skub(bb);
      b.g.setAttribute('opacity', 1 - klem(snit[nr] * 1.6));
      b.streg.setAttribute('d', `M${fra},${Y} L${til},${Y} M${x},${Y} L${x},${DOK}`);
      b.maerke.setAttribute('transform', `translate(${x} ${DOK})`);
    });
    enzym.setAttribute('transform', `translate(${pos.x} ${pos.y})`);
    const navn = faerdig > 0.99 ? `${op.stof} → ${op.produkt.charAt(0).toLowerCase()}${op.produkt.slice(1)}` : op.stof;
    if (navnet.textContent !== navn) navnet.textContent = navn;
    const etiket = `Skematisk figur: ${navn}`;
    if (svg.getAttribute('aria-label') !== etiket) svg.setAttribute('aria-label', etiket);
  }

  /* ── Forløbet: enzymet flytter sig, dokker og klipper ── */
  function skridt(ase){
    const liste = [];
    if (ase === op.svar){
      op.snit.forEach((nr, i) => {
        liste.push({ tid: i ? 0.3 : 0.4, binding: nr, y: DOK + 30 });
        liste.push({ tid: 0.25, binding: nr, y: DOK, efter: i === 0 ? 'ja' : null });
        liste.push({ tid: 0.35, binding: nr, y: DOK, klip: nr });
        liste.push({ tid: 0.2, binding: nr, y: DOK + 30 });
      });
      liste.push({ tid: 0.45, x: HVILE.x, y: HVILE.y, slut: true });
    } else {
      const midt = Math.floor((mol.bindinger.length - 1) / 2);
      // stopper lige under mærket: formerne går ikke i hinanden
      liste.push({ tid: 0.5, binding: midt, y: DOK + 26, efter: 'nej' });
      liste.push({ tid: 0.5, binding: midt, y: DOK + 26, ryst: true });
      liste.push({ tid: 0.5, x: HVILE.x, y: HVILE.y });
    }
    return liste;
  }

  function haendelse(h, ase){
    if (h === 'ja'){
      document.querySelector(`[data-opgave="${id}"]`).dataset.loest = '1';
      el('b-tekst').textContent = op.ja;
    } else {
      nej.setAttribute('opacity', 1);
      nej.setAttribute('x', pos.x + 78);
      nej.setAttribute('y', pos.y + 42);
      el('b-tekst').textContent = (op.forkert && op.forkert[ase]) ||
        `${NAVN[ase]} passer ikke: det aktive sted har en anden form end bindingen. Et enzym virker kun på bestemte stoffer. Prøv et andet.`;
    }
  }

  function stop(){
    if (billede !== null) cancelAnimationFrame(billede);
    billede = null;
    forloeb = null;
  }

  function loekke(nu){
    const dt = sidste === null ? 0 : Math.min(0.05, (nu - sidste) / 1000);
    sidste = nu;
    const f = forloeb, s = f.liste[f.nr];
    f.t += dt;
    const k = blidt(f.t / s.tid);
    const maalX = s.binding === undefined ? s.x : bindingX(s.binding);
    pos.x = f.fra.x + (maalX - f.fra.x) * k;
    pos.y = f.fra.y + (s.y - f.fra.y) * k;
    if (s.ryst) pos.x = maalX + Math.sin(f.t * 38) * 7 * (1 - klem(f.t / s.tid));
    if (s.klip !== undefined) snit[s.klip] = k;
    tegn();
    if (f.t >= s.tid){
      if (s.efter) haendelse(s.efter, f.ase);
      f.nr++; f.t = 0; f.fra = { ...pos };
    }
    if (f.nr < f.liste.length) billede = requestAnimationFrame(loekke);
    else stop();
  }

  function proev(ase){
    stop();
    byg();
    visEnzym(ase);
    marker('ase', ase);
    if (roligt){
      // uden bevægelse: vis resultatet med det samme
      const passer = ase === op.svar;
      if (passer){
        op.snit.forEach(nr => snit[nr] = 1);
      } else {
        const midt = Math.floor((mol.bindinger.length - 1) / 2);
        pos = { x: bindingX(midt), y: DOK + 26 };
      }
      tegn();
      haendelse(passer ? 'ja' : 'nej', ase);
      return;
    }
    el('b-tekst').textContent = '';
    tegn();
    forloeb = { liste: skridt(ase), nr: 0, t: 0, fra: { ...pos }, ase };
    sidste = null;
    billede = requestAnimationFrame(loekke);
  }

  const marker = (attr, valg) => document.querySelectorAll(`[data-${attr}]`).forEach(b =>
    b.setAttribute('aria-pressed', b.dataset[attr] === valg ? 'true' : 'false'));

  function saetOpgave(valg){
    stop();
    id = OPGAVER[valg] ? valg : 'broed';
    op = OPGAVER[id];
    marker('opgave', id);
    marker('ase', null);
    el('b-spm').textContent = op.spm;
    el('b-tekst').textContent = 'Vælg et enzym, og se, om det passer.';
    byg();
    tegn();
  }

  document.querySelectorAll('[data-opgave]').forEach(b => b.addEventListener('click', () => {
    saetOpgave(b.dataset.opgave);
    naarOpgaveSkiftes(id);
  }));
  document.querySelectorAll('[data-ase]').forEach(b => b.addEventListener('click', () => proev(b.dataset.ase)));

  return {
    vis(valg){ saetOpgave(valg); },
    skjul(){ stop(); }
  };
}
