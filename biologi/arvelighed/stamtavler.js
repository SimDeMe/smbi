// Fanen «Stamtavler» i trinform: to korte trin om, hvordan en stamtavle læses,
// og hvad der kendetegner de tre arvegange. Derefter én opfundet familie pr.
// trin: eleven finder arvegangen og sætter genotyper på de markerede personer.
// Trinlinjen viser ✓, når en familie er løst, og en forklaring, når et svar ikke
// passer. Prikken (bærer) vises først, når eleven selv har fundet personens
// genotype: den ville ellers røbe, at egenskaben er recessiv.
import { ny, stamtegn, genoSVG } from './figur.js';
import { genoHTML } from './model.js';
import { TAVLER } from './stamtavle-data.js';
import { ARVEGANGE, ARV_NAVN, lavTavle, muligeGenotyper, tilladt, genotypeValg, erBaerer } from './stamtavle-model.js';
import { trinramme, knap as rammeKnap } from './trinramme.js';

const el = id => document.getElementById(id);
const ROM = ['I', 'II', 'III', 'IV'];

// tegningens mål (svg-enheder): søskende står COL fra hinanden, RAEKKE mellem generationerne
const COL = 96, RAEKKE = 78, TOP = 30, HOEJDE = 232;

const SPOERGSMAAL = {
  dominant: 'Sæt genotype på de stiplede personer. A er den dominante allel og giver egenskaben.',
  recessiv: 'Sæt genotype på de stiplede personer. A er den normale allel, a den recessive.',
  xrec: 'Sæt genotype på de stiplede personer. X<sup>A</sup> er den normale allel, X<sup>a</sup> den recessive.'
};
const SLUT = {
  dominant: 'Ved dominant arv er der ingen bærere: har man ét A, ses egenskaben.',
  recessiv: 'Prikkerne er bærere: raske personer med a. De kan give a videre til deres børn.',
  xrec: 'Prikkerne er bærere: raske kvinder med X<sup>a</sup>. Hver af deres sønner har 50 % risiko.'
};

/* genotypen, så en skærmlæser kan sige den */
const genoOrd = (g, x) => !x ? g : [...g].map(a => a === 'Y' ? 'Y' : `X ${a === 'A' ? 'stort A' : 'lille a'}`).join(', ');

function nytTrin(){
  return {
    trin: 'arv',               // arv → geno → faerdig
    afvist: new Set(),         // arvegange, der ikke passede
    forsoeg: {},               // person → genotyper, der ikke passede
    geno: {},                  // person → rigtig genotype
    valgt: null,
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
  '<div style="--f:#FFB300"><dt>Dominant</dt><dd>Ét A er nok. Et barn med egenskaben har altid en forælder med den.</dd></div>' +
  '<div style="--f:#9B4FC9"><dt>Recessiv</dt><dd>Der skal to a til. To forældre uden egenskaben kan få et barn med den. Så er de begge bærere.</dd></div>' +
  '<div style="--f:#8FD0F2"><dt>X-bunden recessiv</dt><dd>Genet sidder på X. En mand har kun ét X og rammes oftere end en kvinde. En kvinde med egenskaben har en far med den.</dd></div>' +
  '</dl>';
// tre små eksempler på trinnet om arvegangene: forældre og ét barn
const EKSEMPLER = [
  { arv: 'dominant', far: [true, false], mor: [false, false], barn: [false, true, false],
    tekst: 'Ét A er nok. Et barn med egenskaben har altid en forælder med den.' },
  { arv: 'recessiv', far: [false, true], mor: [false, true], barn: [false, true, false],
    tekst: 'Der skal to a til. To forældre uden egenskaben kan få et barn med den. Så er de begge bærere (prik).' },
  { arv: 'xrec', far: [false, false], mor: [false, true], barn: [true, true, false],
    tekst: 'Genet sidder på X. En mand har kun ét X og rammes oftere. En kvinde med egenskaben har en far med den.' }
];
const FORUDSAETNING = 'Familierne er opfundet. Personer, der kommer ind udefra (uden forældre i stamtavlen), regnes ikke for bærere.';

export function startStamtavler({ skrivTrin }){
  const svg = el('t-fig');
  const tavler = TAVLER.map(lavTavle);
  // det rigtige svar på hver markeret person (modellen har kun én mulig genotype)
  tavler.forEach(t => {
    const mulige = muligeGenotyper(t, t.arv);
    t.svar = Object.fromEntries(Object.keys(t.spoerg).map(id => [id, [...mulige[id]][0]]));
  });
  const tilstande = new Map(tavler.map(t => [t.id, nytTrin()]));
  let nu = tavler[0];
  const st = () => tilstande.get(nu.id);
  const x = () => nu.arv === 'xrec';

  /* de personer, der endnu mangler en genotype, fra venstre mod højre */
  const aabne = () => Object.keys(nu.spoerg).filter(id => !st().geno[id]);

  const ramme = trinramme(el('del-stamtavler'), {
    navn: 'Stamtavlerne', naarTrin: skrivTrin,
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

    const markeret = new Set(s.trin === 'arv' || intro() ? [] : Object.keys(nu.spoerg));
    const gruppe = ny(svg, 'g', { role: 'radiogroup', 'aria-label': 'Personer, der skal have en genotype' });
    const kandidater = s.trin === 'geno' && !intro() ? aabne() : [];
    for (const p of personer){
      const geno = s.geno[p.id];
      const radio = kandidater.includes(p.id);
      const g = ny(gruppe, 'g', { transform: `translate(${X(p)} ${Y(p)})`, class: 'person', 'data-id': p.id });
      if (radio){
        const valgt = s.valgt === p.id;
        g.setAttribute('role', 'radio');
        g.setAttribute('aria-checked', valgt ? 'true' : 'false');
        g.setAttribute('tabindex', valgt ? '0' : '-1');
        g.setAttribute('aria-label',
          `${p.id}, ${p.mand ? 'mand' : 'kvinde'}, ${p.syg ? 'har' : 'har ikke'} egenskaben. Vælg genotype`);
        g.classList.add('radio');
        if (valgt) g.classList.add('valgt');
      } else {
        g.setAttribute('aria-hidden', 'true');
      }
      if (!intro() && s.vis.includes(p.id)) ny(g, 'circle', { r: 31, class: 'vis' });
      if (markeret.has(p.id) && !geno) ny(g, 'circle', { r: 27, class: 'mark' });
      if (radio) {
        ny(g, 'circle', { r: 31, class: 'fokus' });
        ny(g, 'circle', { r: 31, class: 'klik' });
      }
      stamtegn(g, p.mand, p.syg, !intro() && !!geno && erBaerer(nu.arv, p, geno));
      const navn = ny(g, 'text', { y: 43, class: 'id', 'text-anchor': 'middle' });
      ny(navn, 'tspan', {}, p.id);
      if (geno && !intro()){
        const t = ny(navn, 'tspan', { class: 'g-geno', dx: 6 });
        genoSVG(t, geno, x(), 15);
      }
    }
    if (fokusId){
      const igen = svg.querySelector(`[data-id="${fokusId}"][role="radio"]`);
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
      const p = nu.person.get(s.valgt);
      const seg = boks.appendChild(document.createElement('div'));
      seg.className = 'seg t-styring';
      seg.setAttribute('role', 'group');
      seg.setAttribute('aria-label', `Vælg genotype for ${p.id}`);
      const hvem = seg.appendChild(document.createElement('span'));
      hvem.className = 't-hvem';
      hvem.textContent = p.id;
      for (const g of genotypeValg(nu.arv, p)){
        rammeKnap(seg, genoHTML(g, x()), { klasse: 'btn-mini stor geno', label: `${p.id} er ${genoOrd(g, x())}`,
          nej: s.forsoeg[p.id] && s.forsoeg[p.id].has(g), klik: () => gaetGeno(g) });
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
      Object.assign(s, { trin: 'geno', vis: nu.ja.vis, tekst: nu.ja.tekst, valgt: aabne()[0], ok: true });
    } else {
      s.afvist.add(a);
      Object.assign(s, { vis: nu.forkert[a].vis, tekst: nu.forkert[a].tekst, ok: false });
    }
    opdater();
  }

  /* hvorfor genotypen ikke kan passe til personens egenskab, hvis det er grunden */
  function grundTilEgenskab(p, g){
    const id = `<strong>${p.id}</strong>`;
    if (tilladt(nu.arv, p, false).includes(g)) return null;
    if (nu.arv === 'dominant'){
      return p.syg ? `${id} har egenskaben, og den er dominant. Så der er mindst ét A.`
        : `${id} har ikke egenskaben. Ved dominant arv ville ét A give den, så der er ikke noget A.`;
    }
    if (nu.arv === 'recessiv'){
      return p.syg ? `${id} har egenskaben, og den er recessiv. Der skal to a til.`
        : `${id} har ikke egenskaben, så der er mindst ét A. Med to a ville ${p.id} have den.`;
    }
    const Xa = 'X<sup>a</sup>';
    if (p.mand){
      return p.syg ? `${id} er en mand med egenskaben. Han har kun ét X, og det har a.`
        : `${id} er en mand uden egenskaben. Han har kun ét X, og det har A.`;
    }
    return p.syg ? `${id} er en kvinde med egenskaben, så begge hendes X har a: ${Xa} på begge.`
      : `${id} er en kvinde uden egenskaben, så mindst ét af hendes X har A.`;
  }

  function gaetGeno(g){
    const s = st(), id = s.valgt, p = nu.person.get(id);
    s.vis = [];
    if (g === nu.svar[id]){
      s.geno[id] = g;
      const mangler = aabne();
      if (mangler.length){
        // videre til den næste person til højre, ellers den første, der mangler
        const alle = Object.keys(nu.spoerg), fra = alle.indexOf(id);
        s.valgt = mangler.find(m => alle.indexOf(m) > fra) || mangler[0];
        s.tekst = nu.spoerg[id];
        s.ok = true;
      } else {
        s.trin = 'faerdig';
        s.valgt = null;
        s.ok = true;
        const rest = tavler.filter(t => tilstande.get(t.id).trin !== 'faerdig').length;
        s.tekst = `${nu.spoerg[id]} <strong>Familien er løst.</strong>` + (rest ? '' : ' Alle seks familier er løst.');
        ramme.loes();
      }
    } else {
      (s.forsoeg[id] = s.forsoeg[id] || new Set()).add(g);
      s.ok = false;
      s.tekst = `<strong>${id}</strong> er ikke ${genoHTML(g, x())}. ${grundTilEgenskab(p, g) || nu.spoerg[id]} Prøv igen.`;
    }
    opdater();
  }

  function vaelgPerson(id){
    const s = st();
    if (s.trin !== 'geno' || !aabne().includes(id)) return;
    s.valgt = id;
    s.vis = [];
    s.ok = undefined;
    s.tekst = `Hvilken genotype har ${id}?`;
    opdater();
  }

  svg.addEventListener('click', e => {
    const r = e.target.closest('[role="radio"]');
    if (!r) return;
    vaelgPerson(r.dataset.id);
    const igen = svg.querySelector(`[data-id="${r.dataset.id}"][role="radio"]`);
    if (igen) igen.focus({ focusVisible: false });
  });
  // piletaster skifter person, som i en gruppe radioknapper; Tab går videre til genotyperne
  svg.addEventListener('keydown', e => {
    const r = e.target.closest && e.target.closest('[role="radio"]');
    if (!r) return;
    const liste = aabne(), i = liste.indexOf(r.dataset.id);
    let til = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') til = liste[(i + 1) % liste.length];
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') til = liste[(i - 1 + liste.length) % liste.length];
    else if (e.key === ' ' || e.key === 'Enter') til = r.dataset.id;
    if (til === null) return;
    e.preventDefault();
    vaelgPerson(til);
    const igen = svg.querySelector(`[data-id="${til}"][role="radio"]`);
    if (igen) igen.focus();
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
    p.textContent = ex.tekst;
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
