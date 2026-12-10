// Stofkort: visningen.
import {
  BEGREBER, KATEGORIER, KLYNGER, BOEGER, B, ANALYSER,
  bygger, forfaedre, efterkommere, iBoegerne, alleFejl, sted,
} from './model.js';

const $ = (id) => document.getElementById(id);
function el(tag, attr = {}, ...born) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'text') e.textContent = v;
    else if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const b of born.flat()) if (b != null && b !== false) e.append(b);
  return e;
}

const KAT = Object.fromEntries(KATEGORIER.map((k) => [k.id, k]));
const tilstand = { valgt: null, vis: 'kort', bog: '' };

// ---------- adresse ----------
function fraAdresse() {
  const p = new URLSearchParams(location.hash.slice(1));
  const b = p.get('b');
  tilstand.valgt = b && B[b] ? b : null;
  tilstand.vis = ['kort', 'boeger', 'fejl'].includes(p.get('vis')) ? p.get('vis') : 'kort';
  tilstand.bog = ['ngc', 'vv', 'ibog'].includes(p.get('bog')) ? p.get('bog') : '';
}
function tilAdresse() {
  const p = new URLSearchParams();
  if (tilstand.vis !== 'kort') p.set('vis', tilstand.vis);
  if (tilstand.valgt) p.set('b', tilstand.valgt);
  if (tilstand.bog) p.set('bog', tilstand.bog);
  const h = p.toString();
  history.replaceState(null, '', h ? `#${h}` : location.pathname);
}

// ---------- gitteret ----------
const chips = {};
function tegnGitter() {
  const g = $('gitter');
  g.replaceChildren();
  g.append(el('div', { class: 'kh tom', text: '' }));
  KATEGORIER.forEach((k, i) => g.append(el('div', { class: 'kh' + (i ? ' skille' : ''), 'data-kat': k.id, title: k.kort, text: k.navn })));
  for (const kl of KLYNGER) {
    g.append(el('div', { class: 'rh', text: kl.navn }));
    KATEGORIER.forEach((k, i) => {
      const celle = el('div', { class: 'celle' + (i ? ' skille' : '') });
      for (const b of BEGREBER.filter((x) => x.klynge === kl.id && x.kat === k.id)) {
        const c = el('button', {
          type: 'button', class: 'chip', 'data-kat': b.kat, 'data-id': b.id,
          onclick: () => vaelg(tilstand.valgt === b.id ? null : b.id),
        }, b.navn);
        chips[b.id] = c;
        celle.append(c);
      }
      g.append(celle);
    });
  }
}

function opdaterGitter() {
  const v = tilstand.valgt;
  const forS = v ? forfaedre(v) : new Set();
  const efterS = v ? efterkommere(v) : new Set();
  const dirFor = new Set(v ? B[v].kraever : []);
  const dirEfter = new Set(v ? bygger(v).kraever : []);
  const analyse = tilstand.bog ? ANALYSER[tilstand.bog] : null;
  $('gitter').classList.toggle('har-valg', !!v);
  for (const [id, c] of Object.entries(chips)) {
    c.classList.toggle('valgt', id === v);
    c.classList.toggle('for', forS.has(id));
    c.classList.toggle('efter', efterS.has(id));
    c.classList.toggle('direkte', dirFor.has(id) || dirEfter.has(id));
    c.setAttribute('aria-pressed', id === v ? 'true' : 'false');
    c.querySelector('.sd')?.remove();
    c.classList.remove('ude');
    if (analyse) {
      const f = analyse.foerst[id];
      if (f) c.append(el('span', { class: 'sd', text: sted(f.afsnit) }));
      else c.classList.add('ude');
    }
  }
  tegnLinjer();
}

function tegnLinjer() {
  const svg = $('linjer');
  svg.replaceChildren();
  const v = tilstand.valgt;
  if (!v || tilstand.vis !== 'kort') return;
  const ramme = $('gitter-ramme').getBoundingClientRect();
  const r = (id) => {
    const b = chips[id].getBoundingClientRect();
    return { x: b.left - ramme.left, y: b.top - ramme.top, w: b.width, h: b.height };
  };
  const a = r(v);
  const streg = (id, klasse) => {
    const b = r(id);
    // fra kanten, der vender mod den anden
    const ax = b.x + b.w / 2 < a.x ? a.x : b.x > a.x + a.w ? a.x + a.w : a.x + a.w / 2;
    const bx = b.x + b.w / 2 < a.x ? b.x + b.w : b.x > a.x + a.w ? b.x : b.x + b.w / 2;
    const ay = a.y + a.h / 2, by = b.y + b.h / 2;
    const dx = Math.max(30, Math.abs(bx - ax) / 2) * (bx < ax ? -1 : 1);
    const d = `M${ax},${ay} C${ax + dx},${ay} ${bx - dx},${by} ${bx},${by}`;
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    p.setAttribute('class', klasse);
    svg.append(p);
  };
  for (const id of B[v].kraever) streg(id, 'l-for');
  for (const id of bygger(v).kraever) streg(id, 'l-efter');
}

// ---------- detaljepanel ----------
const mini = (id, til = 'kort') => el('li', {}, el('button', {
  type: 'button', class: 'mini', 'data-kat': B[id].kat, title: B[id].kort,
  onclick: () => { if (til !== tilstand.vis) skiftVis(til); vaelg(id, true); },
}, B[id].navn));

function hulTekst(h, bog) {
  const navn = B[h.mangler].navn;
  const hvem = h.begreber.length ? ` (${h.begreber.map((x) => B[x].navn).join(', ')})` : '';
  if (h.type === 'aldrig') return `${navn} ${bog.ikke ?? 'forklares ikke'}${hvem}`;
  if (h.type === 'opslag') return `${navn} slås op ${sted(h.hvor)}${hvem}`;
  return `${navn} forklares først ${sted(h.hvor)}${hvem}`;
}

function tegnDetalje() {
  const d = $('detalje');
  d.replaceChildren();
  const v = tilstand.valgt;
  if (!v) { tegnOversigt(d); return; }
  const b = B[v];
  const kaede = [...forfaedre(v)];
  const videre = [...efterkommere(v)];
  d.setAttribute('data-kat', b.kat);
  d.append(
    el('button', { type: 'button', class: 'luk', onclick: () => vaelg(null), text: 'Luk' }),
    el('p', { class: 'kat', text: KAT[b.kat].navn }),
    el('h2', { text: b.navn }),
    el('p', { text: b.kort }),
  );
  if (b.kraever.length) d.append(el('h3', { text: 'Kræver' }), el('ul', {}, b.kraever.map((x) => mini(x))));
  if (b.godt.length) d.append(el('h3', { text: 'Godt at have' }), el('ul', {}, b.godt.map((x) => mini(x))));
  const dv = bygger(v);
  if (dv.kraever.length) d.append(el('h3', { text: 'Bygger videre' }), el('ul', {}, dv.kraever.map((x) => mini(x))));
  if (kaede.length > b.kraever.length) {
    const sort = kaede.sort((x, y) => KATEGORIER.findIndex((k) => k.id === B[x].kat) - KATEGORIER.findIndex((k) => k.id === B[y].kat));
    d.append(el('h3', { text: `Hele forudsætningskæden (${kaede.length})` }), el('ul', {}, sort.map((x) => mini(x))));
  }
  if (videre.length > dv.kraever.length) {
    d.append(el('p', { class: 'lille', text: `I alt ${videre.length} begreber bygger direkte eller indirekte på dette.` }));
  }
  d.append(el('h3', { text: 'I bøgerne' }));
  const ul = el('ul', { class: 'bogliste' });
  for (const { bog, afsnit, brugt, huller } of iBoegerne(v)) {
    const li = el('li', {}, el('b', { text: bog.kort + ' ' }));
    if (afsnit) li.append(`${sted(afsnit)}, «${afsnit.titel}»`);
    else li.append(bog.ikke ?? 'forklares ikke');
    if (brugt.length) li.append(el('span', { class: 'lille', text: ` · bruges uden forklaring ${brugt.map(sted).join(', ')}` }));
    for (const h of huller.filter((x) => x.begreber.includes(v))) {
      li.append(el('span', { class: `hul ${h.type}`, text: hulTekst(h, bog) }));
    }
    ul.append(li);
  }
  d.append(ul);
  if (b.sim.length) {
    d.append(el('h3', { text: 'På smbi.dk' }), el('ul', { class: 'bogliste' },
      b.sim.map(([t, url]) => el('li', {}, el('a', { href: url, text: t })))));
  }
}

function tegnOversigt(d) {
  d.removeAttribute('data-kat');
  const navn = (id) => B[id].navn;
  const hubs = BEGREBER.map((b) => [b.id, efterkommere(b.id).size]).sort((a, b) => b[1] - a[1]).slice(0, 6);
  d.append(
    el('h2', { text: 'Klik på et begreb' }),
    el('p', { text: `${BEGREBER.length} begreber i ${KLYNGER.length} delemner. Rækkerne er delemner, kolonnerne slags viden, ordnet som en forklaringskæde: fysik → proces → system → mønster → fænomen → mennesket.` }),
    el('h3', { text: 'Flest bygger på' }),
    el('ul', { class: 'bogliste stat' }, hubs.map(([id, n]) => el('li', {}, el('button', {
      type: 'button', class: 'mini', 'data-kat': B[id].kat, onclick: () => vaelg(id, true),
    }, navn(id)), ` ${n}`))),
    el('h3', { text: 'Forklares ikke i bøgerne' }),
  );
  const ul = el('ul', { class: 'bogliste' });
  for (const bog of BOEGER.filter((x) => !x.ulaest)) {
    const a = ANALYSER[bog.id];
    ul.append(el('li', {}, el('b', { text: bog.kort + ' ' }), a.aldrig.map(navn).join(', ') || 'intet'));
  }
  d.append(ul);
}

// ---------- bøgerne ----------
function tegnBoeger() {
  const ud = $('boeger');
  ud.replaceChildren();
  for (const bog of BOEGER) {
    const a = ANALYSER[bog.id];
    const hoved = el('header', {},
      el('h2', { text: bog.titel }),
      el('p', { class: 'udg', text: `${bog.udgave} · ${bog.omfang}` }),
      el('p', { class: 'bnote', text: bog.note }));
    if (a) {
      const n = (t) => a.huller.filter((h) => h.type === t).length;
      const fejl = bog.afsnit.reduce((s, x) => s + (x.fejl?.length ?? 0), 0);
      hoved.append(el('p', { class: 'tal', text: `${a.daekket.length} af ${BEGREBER.length} begreber · ↷ ${n('senere')} · ↪ ${n('opslag')} · ⚠ ${a.aldrig.length} forklares ikke · ✎ ${fejl} fejl` }));
    }
    const ol = el('ol');
    for (const x of bog.afsnit) {
      const li = el('li', { class: 'afsnit' },
        el('p', {}, x.s || x.nr ? el('span', { class: 's', text: x.s ? sted(x) : x.nr }) : null,
          el('span', { class: 'at', text: x.titel }),
          x.del ? el('span', { class: 'del', text: x.del }) : null));
      if (!bog.ulaest) {
        const chipsUl = el('ul', { class: 'chips' });
        for (const id of x.indf ?? []) chipsUl.append(mini(id, 'kort'));
        for (const id of x.bruger ?? []) {
          const m = mini(id, 'kort');
          m.firstChild.classList.add('brugt');
          m.firstChild.title = 'Bruges uden at blive forklaret her';
          chipsUl.append(m);
        }
        li.append(chipsUl);
        for (const h of a.huller.filter((h) => h.afsnit === x)) li.append(el('p', { class: `hul ${h.type}`, text: hulTekst(h, bog) }));
        if (x.note) li.append(el('p', { class: 'anote', text: x.note }));
        if (x.fejl?.length) li.append(el('p', { class: 'fejlmrk', text: `✎ ${x.fejl.length} fejl – se fanen «Fejl og forældet»` }));
      }
      ol.append(li);
    }
    ud.append(el('article', { class: 'bog' + (bog.ulaest ? ' ulaest' : '') }, hoved, ol));
  }
}

// ---------- fejl ----------
function tegnFejl() {
  const rows = alleFejl().map((f) => el('tr', {},
    el('td', { text: f.bog.kort }),
    el('td', { class: 's', text: f.s ? `s. ${f.s}` : `afsn. ${f.afsnit.nr}` }),
    el('td', { text: f.afsnit.titel }),
    el('td', {}, el('span', { class: 'type ' + (f.forældet ? 'foraeldet' : 'fejl'), text: f.forældet ? 'forældet' : 'fejl' })),
    el('td', { text: f.tekst })));
  $('fejl').replaceChildren(el('table', { class: 'fejltabel' },
    el('thead', {}, el('tr', {}, ['Bog', 'Side', 'Afsnit', 'Type', 'Hvad'].map((t) => el('th', { scope: 'col', text: t })))),
    el('tbody', {}, rows)));
}

// ---------- styring ----------
function vaelg(id, rul = false) {
  tilstand.valgt = id;
  opdaterGitter();
  tegnDetalje();
  tilAdresse();
  if (id && rul && tilstand.vis === 'kort') {
    chips[id].scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    chips[id].focus({ preventScroll: true });
    requestAnimationFrame(tegnLinjer);
  }
}

function skiftVis(vis) {
  tilstand.vis = vis;
  for (const b of document.querySelectorAll('.faner button')) {
    const til = b.dataset.vis === vis;
    b.setAttribute('aria-selected', til ? 'true' : 'false');
    b.tabIndex = til ? 0 : -1;
  }
  $('vis-kort').hidden = vis !== 'kort';
  $('vis-boeger').hidden = vis !== 'boeger';
  $('vis-fejl').hidden = vis !== 'fejl';
  tilAdresse();
  requestAnimationFrame(tegnLinjer);
}

function opsaet() {
  const faner = [...document.querySelectorAll('.faner button')];
  for (const b of faner) {
    b.addEventListener('click', () => skiftVis(b.dataset.vis));
    b.addEventListener('keydown', (e) => {
      const i = faner.indexOf(b);
      const ny = e.key === 'ArrowRight' ? faner[(i + 1) % faner.length] : e.key === 'ArrowLeft' ? faner[(i + faner.length - 1) % faner.length] : null;
      if (ny) { e.preventDefault(); ny.focus(); skiftVis(ny.dataset.vis); }
    });
  }
  for (const r of document.querySelectorAll('input[name="bog"]')) {
    r.checked = r.value === tilstand.bog;
    r.addEventListener('change', () => { tilstand.bog = r.value; opdaterGitter(); tilAdresse(); });
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && tilstand.valgt) vaelg(null); });
  addEventListener('resize', () => requestAnimationFrame(tegnLinjer));
  const dl = $('kategori-liste');
  for (const k of KATEGORIER) dl.append(el('dt', { 'data-kat': k.id, text: k.navn }), el('dd', { text: k.kort }));
}

fraAdresse();
tegnGitter();
opsaet();
tegnBoeger();
tegnFejl();
skiftVis(tilstand.vis);
opdaterGitter();
tegnDetalje();
document.fonts?.ready.then(tegnLinjer);
