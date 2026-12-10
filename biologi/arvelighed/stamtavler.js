// Fanen «Stamtavler» i trinform: to korte trin om, hvordan en stamtavle læses,
// og hvad der kendetegner de tre arvegange. Derefter én opfundet familie pr.
// trin: eleven finder arvegangen og sætter genotyper på personerne med «?».
// Trinlinjen viser ✓, når en familie er løst, og en forklaring, når et svar ikke
// passer. Personerne, der mangler en genotype, har et «?»; eleven trækker
// genotyperne fra sidefeltet hen på dem (eller klikker genotype og person, eller
// person og genotype). Prikken (bærer) vises først, når eleven selv har fundet
// personens genotype: den ville ellers røbe, at egenskaben er recessiv.
import { ny, stamtegn, genoSVG } from './figur.js';
import { genoHTML } from './model.js';
import { TAVLER } from './stamtavle-data.js';
import { ARVEGANGE, ARV_NAVN, lavTavle, muligeGenotyper, tilladt, genotypeValg, erBaerer } from './stamtavle-model.js';
import { trinramme, knap as rammeKnap } from './trinramme.js';

const el = id => document.getElementById(id);
const ROM = ['I', 'II', 'III', 'IV'];

// tegningens mål (svg-enheder): søskende står COL fra hinanden, RAEKKE mellem generationerne
const COL = 96, RAEKKE = 78, TOP = 30, HOEJDE = 232;

const TRAEK = 'Træk den rigtige genotype hen på hver person med <strong>?</strong>.';
const SPOERGSMAAL = {
  dominant: `${TRAEK} <i class="al">A</i> er den dominante allel og giver egenskaben.`,
  recessiv: `${TRAEK} <i class="al">A</i> er den normale allel, <i class="al">a</i> den recessive.`,
  xrec: `${TRAEK} X<sup><i class="al">A</i></sup> er den normale allel, X<sup><i class="al">a</i></sup> den recessive.`
};
/* de genotyper, der ligger klar i sidefeltet */
const ALLE = { dominant: ['AA', 'Aa', 'aa'], recessiv: ['AA', 'Aa', 'aa'], xrec: ['AA', 'Aa', 'aa', 'AY', 'aY'] };
const SLUT = {
  dominant: 'Ved dominant arv er der ingen bærere: har man ét <i class="al">A</i>, ses egenskaben.',
  recessiv: 'Prikkerne er bærere: raske personer med <i class="al">a</i>. De kan give <i class="al">a</i> videre til deres børn.',
  xrec: 'Prikkerne er bærere: raske kvinder med X<sup><i class="al">a</i></sup>. Hver af deres sønner har 50 % risiko.'
};

/* genotypen, så en skærmlæser kan sige den */
const genoOrd = (g, x) => !x ? g : [...g].map(a => a === 'Y' ? 'Y' : `X ${a === 'A' ? 'stort A' : 'lille a'}`).join(', ');

function nytTrin(){
  return {
    trin: 'arv',               // arv → geno → faerdig
    afvist: new Set(),         // arvegange, der ikke passede
    geno: {},                  // person → rigtig genotype
    valgt: null,               // personen, der er klikket på (venter på en genotype)
    holdt: null,               // genotypen, der er klikket på (venter på en person)
    vis: [],                   // personer, forklaringen peger på
    tekst: '',
    ok: undefined              // om svaret var rigtigt (true), forkert (false) eller ingen af delene
  };
}

// trinene: først læsningen af en stamtavle og arvegangene, så én familie pr. trin
const INTRO = [
  { kort: 'Stamtavlen', titel: 'Sådan læses en stamtavle' },
  { kort: 'Arvegange', titel: 'Tre arvegange' }
];
const KENDETEGN = '<dl class="tr-kendetegn">' +
  '<div style="--f:#FFB300"><dt>Dominant</dt><dd>Ét <i class="al">A</i> er nok. Et barn med egenskaben har altid en forælder med den.</dd></div>' +
  '<div style="--f:#9B4FC9"><dt>Recessiv</dt><dd>Der skal to <i class="al">a</i> til. To forældre uden egenskaben kan få et barn med den. Så er de begge bærere.</dd></div>' +
  '<div style="--f:#8FD0F2"><dt>X-bunden recessiv</dt><dd>Genet sidder på X. En mand har kun ét X og rammes oftere end en kvinde. En kvinde med egenskaben har en far med den.</dd></div>' +
  '</dl>';
// tre små eksempler på trinnet om arvegangene: forældre og ét barn
const EKSEMPLER = [
  { arv: 'dominant', far: [true, false], mor: [false, false], barn: [false, true, false],
    tekst: 'Ét <i class="al">A</i> er nok. Et barn med egenskaben har altid en forælder med den.' },
  { arv: 'recessiv', far: [false, true], mor: [false, true], barn: [false, true, false],
    tekst: 'Der skal to <i class="al">a</i> til. To forældre uden egenskaben kan få et barn med den. Så er de begge bærere (prik).' },
  { arv: 'xrec', far: [false, false], mor: [false, true], barn: [true, true, false],
    tekst: 'Genet sidder på X. En mand har kun ét X og rammes oftere. En kvinde med egenskaben har en far med den.' }
];
const FORUDSAETNING = 'Familierne er opfundet. Personer, der kommer ind udefra (uden forældre i stamtavlen), regnes ikke for bærere.';

export function startStamtavler({ skrivTrin, videre }){
  const svg = el('t-fig');
  const tavler = TAVLER.map(lavTavle);
  // det rigtige svar på hver markeret person (modellen har kun én mulig genotype)
  tavler.forEach(t => {
    const mulige = muligeGenotyper(t, t.arv);
    t.svar = Object.fromEntries(Object.keys(t.spoerg).map(id => [id, [...mulige[id]][0]]));
  });
  const tilstande = new Map(tavler.map(t => [t.id, nytTrin()]));
  let nu = tavler[0];
  let rovId = null;                  // den person, Tab fører til i figuren
  const st = () => tilstande.get(nu.id);
  const x = () => nu.arv === 'xrec';

  /* de personer, der endnu mangler en genotype, fra venstre mod højre */
  const aabne = () => Object.keys(nu.spoerg).filter(id => !st().geno[id]);

  const ramme = trinramme(el('del-stamtavler'), {
    navn: 'Stamtavlerne', naarTrin: skrivTrin,
    videre: videre && { tekst: 'Blodtyper ›', gaa: videre },
    trin: [...INTRO, ...tavler.map(t => ({ kort: t.knap, titel: t.navn, opgave: true }))]
  });
  const tavleTrin = t => INTRO.length + tavler.indexOf(t);

  /* ── tegning ─────────────────────────────────────────── */
  function tegnFigur(){
    const s = st();
    const fokusId = svg.contains(document.activeElement) ? document.activeElement.dataset.id : null;
    svg.textContent = '';
    const personer = [...nu.person.values()];
    const min = Math.min(...personer.map(p => p.x)), max = Math.max(...personer.map(p => p.x));
    svg.setAttribute('viewBox', `${min * COL - 64} 0 ${(max - min) * COL + 118} ${HOEJDE}`);
    const forskyd = (3 - nu.generationer) * RAEKKE / 2;       // to generationer står midt i højden
    const X = p => p.x * COL, Y = p => TOP + forskyd + p.gen * RAEKKE;

    // streger: parret, og lodret fra parret ned til søskendelinjen
    const linjer = ny(svg, 'g', { class: 'linjer', 'aria-hidden': 'true' });
    for (const par of nu.par){
      const mor = nu.person.get(par.mor), far = nu.person.get(par.far);
      const y = Y(mor), a = Math.min(X(mor), X(far)), b = Math.max(X(mor), X(far));
      const midt = (a + b) / 2, ys = y + 51;
      const boern = par.boern.map(id => nu.person.get(id));
      const l = Math.min(midt, ...boern.map(X)), r = Math.max(midt, ...boern.map(X));
      ny(linjer, 'path', {
        d: `M${a + 22},${y} H${b - 22} M${midt},${y} V${ys} M${l},${ys} H${r}` +
           boern.map(c => `M${X(c)},${ys} V${Y(c) - 21}`).join('')
      });
    }
    for (let g = 0; g < nu.generationer; g++){
      ny(svg, 'text', { x: min * COL - 50, y: TOP + forskyd + g * RAEKKE + 5, class: 'gen', 'aria-hidden': 'true' }, ROM[g]);
    }

    const kandidater = s.trin === 'geno' && !intro() ? aabne() : [];
    const rov = kandidater.includes(s.valgt) ? s.valgt : kandidater.includes(rovId) ? rovId : kandidater[0];
    const gruppe = ny(svg, 'g', { role: 'group', 'aria-label': 'Personer, der mangler en genotype' });
    for (const p of personer){
      const geno = s.geno[p.id];
      const aaben = kandidater.includes(p.id);
      const g = ny(gruppe, 'g', { transform: `translate(${X(p)} ${Y(p)})`, class: 'person', 'data-id': p.id });
      if (aaben){
        const valgt = s.valgt === p.id;
        g.setAttribute('role', 'button');
        g.setAttribute('aria-pressed', valgt ? 'true' : 'false');
        g.setAttribute('tabindex', p.id === rov ? '0' : '-1');
        g.setAttribute('aria-label',
          `${p.id}, ${p.mand ? 'mand' : 'kvinde'}, ${p.syg ? 'har' : 'har ikke'} egenskaben. Mangler genotype`);
        g.classList.add('aaben');
        if (valgt) g.classList.add('valgt');
        ny(g, 'circle', { r: 33, class: 'klik' });
        ny(g, 'circle', { r: 31, class: 'fokus' });
      } else {
        g.setAttribute('aria-hidden', 'true');
      }
      stamtegn(g, p.mand, p.syg, !intro() && !!geno && erBaerer(nu.arv, p, geno));
      const navn = ny(g, 'text', { y: 43, class: 'id', 'text-anchor': 'middle' });
      ny(navn, 'tspan', {}, p.id);
      if (geno && !intro()){
        const t = ny(navn, 'tspan', { class: 'g-geno', dx: 6 });
        genoSVG(t, geno, x(), 15);
      }
      // de personer, forklaringen handler om: en markering bag navnet
      if (!intro() && s.vis.includes(p.id)){
        const bb = navn.getBBox();
        g.insertBefore(ny(g, 'rect', { x: bb.x - 5, y: bb.y - 1, width: bb.width + 10, height: bb.height + 2, rx: 6, class: 'vis' }), navn);
      }
      if (aaben){
        const m = ny(g, 'g', { class: 'spm', transform: 'translate(24 -22)', 'aria-hidden': 'true' });
        ny(m, 'circle', { r: 11 });
        ny(m, 'text', { y: 5.5, 'text-anchor': 'middle' }, '?');
      }
    }
    if (fokusId){
      const igen = svg.querySelector(`.aaben[data-id="${fokusId}"]`) || svg.querySelector('.aaben[tabindex="0"]');
      if (igen) igen.focus();
    }
  }

  /* en tekst til skærmlæseren: hvem er med, og hvem er børn af hvem */
  function beskriv(){
    const dele = [];
    for (let g = 0; g < nu.generationer; g++){
      const folk = nu.raekkefoelge.filter(p => p.gen === g).map(p =>
        `${p.id} ${p.mand ? 'mand' : 'kvinde'} ${p.syg ? 'med' : 'uden'} egenskaben${p.ude ? ', kommet ind udefra' : ''}`);
      dele.push(`Generation ${ROM[g]}: ${folk.join('; ')}.`);
    }
    nu.par.forEach(par => dele.push(`${par.mor} og ${par.far} har børnene ${par.boern.join(', ')}.`));
    el('t-beskriv').textContent = `Stamtavle for ${nu.navn.toLowerCase()}. ` + dele.join(' ');
  }

  /* ── knapperne i sidefeltet ──────────────────────────── */
  function tegnStyring(){
    const k = ramme.kontrol(), boks = k.boks, s = st();
    if (s.trin === 'arv'){
      const seg = boks.appendChild(document.createElement('div'));
      seg.className = 'tr-svarvalg';
      seg.setAttribute('role', 'group');
      seg.setAttribute('aria-label', 'Vælg arvegang');
      for (const a of ARVEGANGE){
        rammeKnap(seg, ARV_NAVN[a], { klasse: 'btn-mini', nej: s.afvist.has(a), klik: () => gaetArv(a) });
      }
    } else if (s.trin === 'geno'){
      const seg = boks.appendChild(document.createElement('div'));
      seg.className = 'seg t-styring' + (ALLE[nu.arv].length > 3 ? ' fem' : '');
      seg.setAttribute('role', 'group');
      seg.setAttribute('aria-label', 'Genotyper, der kan trækkes hen på personerne');
      for (const g of ALLE[nu.arv]){
        const b = rammeKnap(seg, genoHTML(g, x()), { klasse: 'btn-mini stor geno', label: genoOrd(g, x()),
          presset: s.holdt === g, klik: e => klikGeno(g, e) });
        b.dataset.geno = g;
        traekbar(b, g);
      }
    }
    k.faerdig();
  }

  /* ── alt, der ændrer sig, når eleven svarer ──────────── */
  const intro = () => ramme.trin < INTRO.length;
  function opdater(){
    svg.setAttribute('aria-label', `Stamtavle: ${nu.navn.toLowerCase()}`);
    tegnFigur();
    if (intro()){
      ramme.tekst(ramme.trin === 0
        ? 'En <strong>stamtavle</strong> viser en slægt. Cirkel er en kvinde, firkant en mand. ' +
          'Fyldt betyder, at personen har egenskaben, her albinisme. En vandret streg forbinder et par, og børnene hænger under dem. ' +
          'Generationerne har romertal, og personerne tælles fra venstre: II-1 er den første i anden generation.'
        : 'I seks familier skal du finde ud af, hvordan egenskaben nedarves. Der er tre muligheder; ' +
          'figuren viser et typisk eksempel på hver.');
      return;
    }
    const s = st();
    // i et span, så <sup> ikke bliver sit eget element i en flexboks
    ramme.tekst(s.trin === 'arv' ? 'Hvem har egenskaben, og har deres forældre den? Hvordan nedarves den?'
      : s.trin === 'geno' ? SPOERGSMAAL[nu.arv] : SLUT[nu.arv]);
    ramme.svar(s.tekst, s.ok);
    tegnStyring();
  }

  function gaetArv(a){
    const s = st();
    if (a === nu.arv){
      Object.assign(s, { trin: 'geno', vis: nu.ja.vis, tekst: nu.ja.tekst, valgt: null, holdt: null, ok: true });
    } else {
      s.afvist.add(a);
      Object.assign(s, { vis: nu.forkert[a].vis, tekst: nu.forkert[a].tekst, ok: false });
    }
    opdater();
  }

  /* hvorfor genotypen ikke kan passe til personens egenskab, hvis det er grunden */
  function grundTilEgenskab(p, g){
    const id = `<strong>${p.id}</strong>`;
    if (!genotypeValg(nu.arv, p).includes(g)){
      return p.mand ? `${id} er en mand. Han har ét X og ét Y: X<sup><i class="al">A</i></sup>Y eller X<sup><i class="al">a</i></sup>Y.`
        : `${id} er en kvinde. Hun har to X og intet Y.`;
    }
    if (tilladt(nu.arv, p, false).includes(g)) return null;
    if (nu.arv === 'dominant'){
      return p.syg ? `${id} har egenskaben, og den er dominant. Så der er mindst ét <i class="al">A</i>.`
        : `${id} har ikke egenskaben. Ved dominant arv ville ét <i class="al">A</i> give den, så der er ikke noget <i class="al">A</i>.`;
    }
    if (nu.arv === 'recessiv'){
      return p.syg ? `${id} har egenskaben, og den er recessiv. Der skal to <i class="al">a</i> til.`
        : `${id} har ikke egenskaben, så der er mindst ét <i class="al">A</i>. Med to <i class="al">a</i> ville ${p.id} have den.`;
    }
    const Xa = 'X<sup><i class="al">a</i></sup>';
    if (p.mand){
      return p.syg ? `${id} er en mand med egenskaben. Han har kun ét X, og det har <i class="al">a</i>.`
        : `${id} er en mand uden egenskaben. Han har kun ét X, og det har <i class="al">A</i>.`;
    }
    return p.syg ? `${id} er en kvinde med egenskaben, så begge hendes X har <i class="al">a</i>: ${Xa} på begge.`
      : `${id} er en kvinde uden egenskaben, så mindst ét af hendes X har <i class="al">A</i>.`;
  }

  /* genotypen g sættes på personen id. fraKnap: personen var valgt, og genotypen
     blev klikket bagefter; ved et forkert svar er personen så stadig valgt. */
  function saet(id, g, fraKnap){
    const s = st(), p = nu.person.get(id);
    s.vis = [];
    s.holdt = null;
    if (g === nu.svar[id]){
      s.geno[id] = g;
      const mangler = aabne();
      const alle = Object.keys(nu.spoerg), fra = alle.indexOf(id);
      const naeste = mangler.find(m => alle.indexOf(m) > fra) || mangler[0] || null;
      rovId = naeste;
      s.ok = true;
      s.valgt = null;
      if (mangler.length){
        s.tekst = nu.spoerg[id];
      } else {
        s.trin = 'faerdig';
        const rest = tavler.filter(t => tilstande.get(t.id).trin !== 'faerdig').length;
        s.tekst = `${nu.spoerg[id]} <strong>Familien er løst.</strong>` + (rest ? '' : ' Alle seks familier er løst.');
        ramme.loes();
      }
    } else {
      s.ok = false;
      if (!fraKnap) s.valgt = null;
      s.tekst = `<strong>${id}</strong> er ikke ${genoHTML(g, x())}. ${grundTilEgenskab(p, g) || nu.spoerg[id]} Prøv igen.`;
    }
    opdater();
  }

  /* klik på en genotype: til den valgte person, eller hold den, til der klikkes på en person */
  function klikGeno(g, e){
    if (blokerKlik) return;
    const s = st();
    if (s.valgt){ saet(s.valgt, g, true); return; }
    s.holdt = s.holdt === g ? null : g;
    s.vis = [];
    s.ok = undefined;
    s.tekst = s.holdt ? `Klik på den person med <strong>?</strong>, der har ${genoHTML(g, x())}.` : '';
    opdater();
    // med tastaturet går fokus videre til personerne
    if (s.holdt && e && e.detail === 0){
      const p = svg.querySelector('.aaben[tabindex="0"]');
      if (p) p.focus();
    }
  }

  /* klik på en person: får den holdte genotype, eller venter på en */
  function klikPerson(id){
    const s = st();
    if (s.trin !== 'geno' || !aabne().includes(id)) return;
    rovId = id;
    if (s.holdt){ saet(id, s.holdt, false); return; }
    s.valgt = s.valgt === id ? null : id;
    s.vis = [];
    s.ok = undefined;
    s.tekst = s.valgt ? `Hvilken genotype har ${id}? Klik på den, eller træk den hen på ${id}.` : '';
    opdater();
  }

  /* træk en genotype med mus eller finger; et kort tryk er et almindeligt klik */
  let traek = null, blokerKlik = false;
  const personVed = (x, y) => {
    const e = document.elementFromPoint(x, y);
    return e && e.closest ? e.closest('#t-fig .person.aaben') : null;
  };
  // Bevægelse og slip følges på hele vinduet, ikke kun på knappen: ikke alle
  // browsere sender slippet tilbage til knappen (pointer capture), og så ville
  // kopien blive hængende.
  function slutTraek(slip){
    window.removeEventListener('pointermove', flyt);
    window.removeEventListener('pointerup', slipTraek);
    window.removeEventListener('pointercancel', afbryd);
    window.removeEventListener('blur', afbryd);
    if (!traek) return;
    const { kopi, over, g } = traek;
    traek = null;
    if (!kopi) return;
    kopi.remove();
    document.body.classList.remove('t-traekker');
    if (over) over.classList.remove('over');
    // klikket, der følger efter et træk, er ikke et klik
    blokerKlik = true;
    setTimeout(() => { blokerKlik = false; }, 0);
    if (slip && over) saet(over.dataset.id, g, false);
  }
  const afbryd = () => slutTraek(false);
  function slipTraek(e){
    if (!traek || e.pointerId !== traek.id) return;
    if (traek.kopi) flyt(e);
    slutTraek(true);
  }
  function flyt(e){
    if (!traek || e.pointerId !== traek.id) return;
    // musen er sluppet, uden at slippet nåede frem: træk slutter, hvor det er
    if (e.pointerType === 'mouse' && e.buttons === 0){ slutTraek(true); return; }
    if (!traek.kopi){
      if (Math.hypot(e.clientX - traek.x0, e.clientY - traek.y0) < 6) return;
      traek.kopi = document.body.appendChild(document.createElement('div'));
      traek.kopi.className = 't-traek';
      traek.kopi.innerHTML = traek.html;
      document.body.classList.add('t-traekker');
    }
    traek.kopi.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -110%)`;
    const p = personVed(e.clientX, e.clientY);
    if (p !== traek.over){
      if (traek.over) traek.over.classList.remove('over');
      if (p) p.classList.add('over');
      traek.over = p;
    }
  }
  function traekbar(b, g){
    b.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      slutTraek(false);                                   // et gammelt træk, der aldrig blev sluppet
      document.querySelectorAll('.t-traek').forEach(k => k.remove());
      traek = { g, html: b.innerHTML, id: e.pointerId, x0: e.clientX, y0: e.clientY, kopi: null, over: null };
      window.addEventListener('pointermove', flyt);
      window.addEventListener('pointerup', slipTraek);
      window.addEventListener('pointercancel', afbryd);
      window.addEventListener('blur', afbryd);
      // berøring: ellers sender browseren resten af bevægelsen til knappen
      if (b.hasPointerCapture && b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId);
    });
    // en browser må ikke trække knappens tekst eller selve knappen
    b.addEventListener('dragstart', e => e.preventDefault());
  }

  svg.addEventListener('click', e => {
    const r = e.target.closest('.aaben');
    if (!r) return;
    klikPerson(r.dataset.id);
    const igen = svg.querySelector(`.aaben[data-id="${r.dataset.id}"]`);
    if (igen) igen.focus({ focusVisible: false });
  });
  // piletaster flytter mellem personerne; Enter eller mellemrum vælger
  svg.addEventListener('keydown', e => {
    const r = e.target.closest && e.target.closest('.aaben');
    if (!r) return;
    if (e.key === ' ' || e.key === 'Enter'){
      e.preventDefault();
      klikPerson(r.dataset.id);
      return;
    }
    const liste = [...svg.querySelectorAll('.aaben')], i = liste.indexOf(r);
    let til = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') til = liste[(i + 1) % liste.length];
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') til = liste[(i - 1 + liste.length) % liste.length];
    if (!til) return;
    e.preventDefault();
    r.setAttribute('tabindex', '-1');
    til.setAttribute('tabindex', '0');
    rovId = til.dataset.id;
    til.focus();
  });

  /* trinnet om arvegangene: tre kort med en lille stamtavle i hvert */
  const kort = el('t-kendetegn');
  for (const ex of EKSEMPLER){
    const k = kort.appendChild(document.createElement('div'));
    k.className = 't-kort';
    const fig = ny(k, 'svg', { viewBox: '0 0 160 112', 'aria-hidden': 'true' });
    const l = ny(fig, 'g', { class: 'linjer' });
    ny(l, 'path', { d: 'M58,30 H102 M80,30 V62 V82' });
    stamtegn(ny(fig, 'g', { transform: 'translate(36 30)' }), true, ex.far[0], ex.far[1]);
    stamtegn(ny(fig, 'g', { transform: 'translate(124 30)' }), false, ex.mor[0], ex.mor[1]);
    stamtegn(ny(fig, 'g', { transform: 'translate(80 86)' }), ex.barn[0], ex.barn[1], ex.barn[2]);
    const h = k.appendChild(document.createElement('h3'));
    h.textContent = ARV_NAVN[ex.arv];
    const p = k.appendChild(document.createElement('p'));
    p.innerHTML = ex.tekst;
  }

  ramme.vedSkift(i => {
    nu = i < INTRO.length ? tavler[0] : tavler[i - INTRO.length];
    svg.toggleAttribute('hidden', i === 1);       // svg har ikke egenskaben hidden
    kort.hidden = i !== 1;
    beskriv();
    opdater();
    const e = ramme.ekstra();
    if (i === 1) e.innerHTML = `<p class="model">${FORUDSAETNING}</p>`;
    else if (i > 1) e.innerHTML = `<details class="tr-fold"><summary>Kendetegnene</summary>${KENDETEGN}<p class="model">${FORUDSAETNING}</p></details>`;
  });

  return {
    /* fra adressen: s= er trinnet; ældre links havde o= med familien */
    vis(p){
      const n = parseInt(p.get('s'), 10);
      const t = tavler.find(t => t.id === p.get('o'));
      ramme.vis(Number.isInteger(n) ? n - 1 : t ? tavleTrin(t) : 0);
    }
  };
}
