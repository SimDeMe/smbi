// Stofkort: visningen.
import {
  BEGREBER, KATEGORIER, KLYNGER, EMNER, BOEGER, B, ANALYSER, KERNESTOF, OMRAADER, K,
  bygger, forfaedre, efterkommere, iBoegerne, alleFejl, sted, kernestofKaede,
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
  for (const b of born.flat(Infinity)) if (b != null && b !== false && b !== '') e.append(b);
  return e;
}

const KAT = Object.fromEntries(KATEGORIER.map((k) => [k.id, k]));
const EMNE = Object.fromEntries(EMNER.map((e) => [e.id, e]));
const tilstand = { valgt: null, vis: 'kort', bog: '', emne: EMNER[0].id, k: '' };

const iEmnet = (id) => B[id].emne === tilstand.emne;
const emnetsBegreber = () => BEGREBER.filter((b) => b.emne === tilstand.emne);
const emnetsAfsnit = (bog) => bog.afsnit.filter((a) => a.emne === tilstand.emne);

// ---------- adresse ----------
function fraAdresse() {
  const p = new URLSearchParams(location.hash.slice(1));
  const b = p.get('b');
  tilstand.valgt = b && B[b] ? b : null;
  tilstand.vis = ['kort', 'kerne', 'boeger', 'fejl'].includes(p.get('vis')) ? p.get('vis') : 'kort';
  tilstand.k = K[p.get('k')] ? p.get('k') : '';
  tilstand.bog = ['ngc', 'vv', 'ibog'].includes(p.get('bog')) ? p.get('bog') : '';
  const e = p.get('emne');
  tilstand.emne = EMNE[e] ? e : tilstand.valgt ? B[tilstand.valgt].emne : EMNER[0].id;
}
function tilAdresse() {
  const p = new URLSearchParams();
  if (tilstand.emne !== EMNER[0].id) p.set('emne', tilstand.emne);
  if (tilstand.vis !== 'kort') p.set('vis', tilstand.vis);
  if (tilstand.valgt) p.set('b', tilstand.valgt);
  if (tilstand.bog) p.set('bog', tilstand.bog);
  if (tilstand.k) p.set('k', tilstand.k);
  const h = p.toString();
  history.replaceState(null, '', h ? `#${h}` : location.pathname);
}

// ---------- gitteret ----------
let chips = {};

// Begreber i andre emner, som emnets begreber bygger direkte på.
function fraAndre() {
  const ids = new Set();
  for (const b of emnetsBegreber()) for (const r of [...b.kraever, ...b.godt]) if (!iEmnet(r)) ids.add(r);
  return BEGREBER.filter((b) => ids.has(b.id));
}

function tegnGitter() {
  const g = $('gitter');
  g.replaceChildren();
  chips = {};
  g.append(el('div', { class: 'kh tom', text: '' }));
  KATEGORIER.forEach((k) => g.append(el('div', { class: 'kh', 'data-kat': k.id, title: k.kort, text: k.navn })));
  const andre = fraAndre();
  const raekker = KLYNGER.filter((kl) => kl.emne === tilstand.emne)
    .map((kl) => ({ navn: kl.navn, begreber: BEGREBER.filter((x) => x.klynge === kl.id) }));
  if (andre.length) {
    const hvorfra = [...new Set(andre.map((b) => EMNE[b.emne].navn.toLowerCase()))].join(' og ');
    raekker.push({ navn: `Fra ${hvorfra}`, begreber: andre, andet: true });
  }
  for (const r of raekker) {
    g.append(el('div', { class: 'rh' + (r.andet ? ' andet' : ''), text: r.navn,
      title: r.andet ? 'Forudsætninger fra et andet emne, som dette emne bygger på' : null }));
    KATEGORIER.forEach((k) => {
      const celle = el('div', { class: 'celle' + (r.andet ? ' andet' : '') });
      for (const b of r.begreber.filter((x) => x.kat === k.id)) {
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
  const kk = tilstand.k ? kernestofKaede(tilstand.k) : null;
  $('gitter').classList.toggle('har-valg', !!v);
  $('gitter').classList.toggle('har-k', !!kk);
  for (const [id, c] of Object.entries(chips)) {
    c.classList.toggle('valgt', id === v);
    c.classList.toggle('for', forS.has(id));
    c.classList.toggle('efter', efterS.has(id));
    c.classList.toggle('direkte', dirFor.has(id) || dirEfter.has(id));
    c.classList.toggle('kerne', !!kk && kk.egne.has(id));
    c.classList.toggle('kerne-for', !!kk && kk.udenfor.has(id));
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
  // Begreber fra andre emner står kun i gitteret, hvis dette emne bygger på dem.
  for (const id of B[v].kraever) if (chips[id]) streg(id, 'l-for');
  for (const id of bygger(v).kraever) if (chips[id]) streg(id, 'l-efter');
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
    el('p', { class: 'kat', text: KAT[b.kat].navn + (iEmnet(v) ? '' : ` · ${EMNE[b.emne].navn}`) }),
    el('h2', { text: b.navn }),
    el('p', { text: b.kort }),
    el('p', { class: 'kerne-mrk' }, b.k.length
      ? ['Kernestof: ', b.k.flatMap((kid, i) => [i ? ', ' : null, el('button', {
        type: 'button', class: 'klink', title: K[kid].tekst, onclick: () => vaelgK(kid), text: `${kid} ${K[kid].kort}`,
      })])]
      : b.kat === 'fysik' ? 'Ikke kernestof: fysik, som kernestoffet bygger på' : 'Ikke kernestof på C: supplerende stof'),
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
  const egne = emnetsBegreber();
  const hubs = egne.map((b) => [b.id, efterkommere(b.id).size]).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const nKl = KLYNGER.filter((k) => k.emne === tilstand.emne).length;
  const andre = fraAndre().length;
  d.append(
    el('h2', { text: 'Klik på et begreb' }),
    el('p', { text: `${egne.length} begreber i ${nKl} delemner. Rækkerne er delemner, kolonnerne slags viden, ordnet som en forklaringskæde: fysik → proces → system → mønster → fænomen → mennesket.` + (andre ? ` Nederst ${andre} ${andre === 1 ? 'forudsætning' : 'forudsætninger'} fra andre emner.` : '') }),
    el('h3', { text: 'Flest bygger på' }),
    el('ul', { class: 'bogliste stat' }, hubs.map(([id, n]) => el('li', {}, el('button', {
      type: 'button', class: 'mini', 'data-kat': B[id].kat, onclick: () => vaelg(id, true),
    }, navn(id)), ` ${n}`))),
    el('h3', { text: 'Forklares ikke i bøgerne' }),
  );
  const ul = el('ul', { class: 'bogliste' });
  for (const bog of BOEGER.filter((x) => !x.ulaest)) {
    const her = new Set(emnetsAfsnit(bog));
    const aldrig = [...new Set(ANALYSER[bog.id].huller.filter((h) => h.type === 'aldrig' && her.has(h.afsnit)).map((h) => h.mangler))];
    ul.append(el('li', {}, el('b', { text: bog.kort + ' ' }), aldrig.map(navn).join(', ') || 'intet'));
  }
  d.append(ul);
}

// ---------- kernestoffet ----------
const kKnap = (kid, tekst = kid) => el('button', {
  type: 'button', class: 'klink', title: K[kid].tekst, onclick: () => { vaelgK(kid); skiftVis('kort'); }, text: tekst,
});

function tegnKerneTabel() {
  const rows = KERNESTOF.map((k) => {
    const kk = kernestofKaede(k.id);
    const egne = [...kk.egne];
    const pr = EMNER.map((e) => [e, egne.filter((id) => B[id].emne === e.id).length]).filter(([, n]) => n);
    const andre = Object.entries(kk.andre).filter(([kid]) => kid !== k.id)
      .sort((a, b) => b[1].length - a[1].length);
    const udenfor = [...kk.udenfor].filter((id) => !B[id].k.length);
    const fys = udenfor.filter((id) => B[id].kat === 'fysik');
    const supl = udenfor.filter((id) => B[id].kat !== 'fysik');
    const cases = egne.filter((id) => B[id].kat === 'case');
    return el('tr', {},
      el('th', { scope: 'row' }, kKnap(k.id, k.id), el('span', { class: 'ktekst', text: k.tekst })),
      el('td', { 'data-kol': 'Begreber' }, el('b', { text: `${egne.length}` }), el('span', { class: 'lille', text: ' ' + pr.map(([e, n]) => `${e.navn.toLowerCase()} ${n}`).join(' · ') })),
      el('td', { 'data-kol': 'Bygger på andre punkter' }, andre.length ? andre.flatMap(([kid, ids], i) => [i ? ', ' : null,
        el('span', { title: ids.map((id) => B[id].navn).join(', ') }, kKnap(kid), ` (${ids.length})`)]) : '–'),
      el('td', { 'data-kol': 'Uden for kernestoffet', title: [...fys, ...supl].map((id) => B[id].navn).join(', ') },
        fys.length ? `${fys.length} fysik` : '', fys.length && supl.length ? ' · ' : '', supl.length ? `${supl.length} supplerende` : '', !udenfor.length ? '–' : ''),
      el('td', { class: 'lille', 'data-kol': 'Cases' }, cases.map((id) => B[id].navn).join(', ') || '–'));
  });
  const ikke = BEGREBER.filter((b) => !b.k.length);
  const fys = ikke.filter((b) => b.kat === 'fysik');
  const supl = ikke.filter((b) => b.kat !== 'fysik');
  $('kerne-tabel').replaceChildren(
    el('div', { class: 'tabel-ramme' }, el('table', { class: 'kernetabel' },
      el('thead', {}, el('tr', {}, ['Kernestofpunkt', 'Begreber', 'Bygger på andre punkter', 'Bygger på stof uden for kernestoffet', 'Cases']
        .map((t) => el('th', { scope: 'col', text: t })))),
      el('tbody', {}, rows))),
    el('h3', { text: `Ikke kernestof (${ikke.length})` }),
    el('p', {}, el('b', { text: 'Fysik, som kernestoffet bygger på: ' }), fys.map((b) => b.navn).join(', ')),
    el('p', {}, el('b', { text: 'Supplerende stof: ' }), supl.map((b) => b.navn).join(', ')));
}

function opdaterKerne() {
  for (const b of document.querySelectorAll('.kernevalg button')) {
    b.setAttribute('aria-pressed', (b.dataset.k ?? '') === tilstand.k ? 'true' : 'false');
  }
  const info = $('kerne-info');
  for (const b of document.querySelectorAll('.emnevalg button')) {
    b.querySelector('.n')?.remove();
    if (!tilstand.k) continue;
    const n = BEGREBER.filter((x) => x.emne === b.dataset.emne && x.k.includes(tilstand.k)).length;
    if (n) b.append(el('span', { class: 'n', text: ` ${n}` }));
  }
  if (!tilstand.k) { info.hidden = true; return; }
  const k = K[tilstand.k];
  const kk = kernestofKaede(k.id);
  const andre = Object.keys(kk.andre).filter((x) => x !== k.id);
  const ikkeK = [...kk.udenfor].filter((id) => !B[id].k.length).length;
  info.hidden = false;
  info.replaceChildren(el('span', {},
    el('b', { text: `${k.id} ` }), k.tekst, '. ',
    `${kk.egne.size} begreber`,
    kk.udenfor.size ? `, som bygger på ${kk.udenfor.size} begreber uden for punktet` : '',
    andre.length ? [' (fra ', andre.flatMap((x, i) => [i ? ', ' : null, kKnap(x)]), ikkeK ? ` og ${ikkeK} uden for kernestoffet` : '', ')'] : ikkeK ? ` (${ikkeK} uden for kernestoffet)` : '',
    '. ', el('span', { class: 'tegn-k' }, el('span', { class: 't-kerne' }), ' i punktet ', el('span', { class: 't-kerne-for' }), ' forudsætning'),
  ));
}

function vaelgK(kid) {
  tilstand.k = kid;
  opdaterKerne();
  opdaterGitter();
  tilAdresse();
}

// ---------- bøgerne ----------
function tegnBoeger() {
  const ud = $('boeger');
  ud.replaceChildren();
  for (const bog of BOEGER) {
    const a = ANALYSER[bog.id];
    const afsnit = emnetsAfsnit(bog);
    if (!afsnit.length) continue;
    const her = new Set(afsnit);
    const info = bog.emner?.[tilstand.emne] ?? {};
    const hoved = el('header', {},
      el('h2', { text: bog.titel }),
      el('p', { class: 'udg', text: `${bog.udgave} · ${info.omfang ?? ''}` }),
      el('p', { class: 'bnote', text: info.note ?? '' }));
    if (a) {
      const huller = a.huller.filter((h) => her.has(h.afsnit));
      const n = (t) => huller.filter((h) => h.type === t).length;
      const aldrig = new Set(huller.filter((h) => h.type === 'aldrig').map((h) => h.mangler)).size;
      const daekket = emnetsBegreber().filter((b) => a.foerst[b.id]).length;
      const fejl = afsnit.reduce((s, x) => s + (x.fejl?.length ?? 0), 0);
      hoved.append(el('p', { class: 'tal', text: `${daekket} af ${emnetsBegreber().length} begreber · ↷ ${n('senere')} · ↪ ${n('opslag')} · ⚠ ${aldrig} forklares ikke · ✎ ${fejl} fejl` }));
    }
    const ol = el('ol');
    for (const x of afsnit) {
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
  const rows = alleFejl().filter((f) => f.afsnit.emne === tilstand.emne).map((f) => el('tr', {},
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
  if (id && !chips[id]) { skiftEmne(B[id].emne, false); rul = true; }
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
  $('vis-kerne').hidden = vis !== 'kerne';
  $('vis-boeger').hidden = vis !== 'boeger';
  $('vis-fejl').hidden = vis !== 'fejl';
  tilAdresse();
  requestAnimationFrame(tegnLinjer);
}

function skiftEmne(emne, nulstil = true) {
  tilstand.emne = emne;
  if (nulstil) tilstand.valgt = null;
  const navn = EMNE[emne].navn;
  $('titel').textContent = `Stofkort: ${navn.toLowerCase()}`;
  document.title = `Stofkort: ${navn.toLowerCase()} — smbi.dk`;
  for (const b of document.querySelectorAll('.emnevalg button')) b.setAttribute('aria-pressed', b.dataset.emne === emne ? 'true' : 'false');
  tegnGitter();
  opdaterKerne();
  tegnBoeger();
  tegnFejl();
  if (nulstil) { opdaterGitter(); tegnDetalje(); tilAdresse(); }
}

function opsaet() {
  const valg = document.querySelector('.emnevalg');
  for (const e of EMNER) {
    valg.append(el('button', { type: 'button', 'data-emne': e.id, 'aria-pressed': 'false',
      onclick: () => { if (tilstand.emne !== e.id) skiftEmne(e.id); } }, e.navn));
  }
  const kv = document.querySelector('.kernevalg');
  kv.append(el('button', { type: 'button', 'data-k': '', title: 'Vis alt stof', onclick: () => vaelgK('') }, 'Alt'));
  for (const k of KERNESTOF) {
    kv.append(el('button', { type: 'button', 'data-k': k.id, title: `${k.id} ${k.tekst} (${OMRAADER[k.omr]})`,
      onclick: () => vaelgK(tilstand.k === k.id ? '' : k.id) }, k.id));
  }
  tegnKerneTabel();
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
opsaet();
skiftEmne(tilstand.emne, false);
skiftVis(tilstand.vis);
opdaterGitter();
tegnDetalje();
document.fonts?.ready.then(tegnLinjer);
