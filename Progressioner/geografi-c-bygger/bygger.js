// Brugerfladen til Geografi C-byggeren.
import { KERNESTOF, FYSIK, EMNER, UNDEREMNER, OMRAADER, SKABELONER, RAMMER } from './data.js';
import { beregn, minimum, fmt, UE, bogSider, bogAfsnit, bogFejl, BEGREB } from './model.js';

const $ = (id) => document.getElementById(id);
const el = (tag, attr = {}, ...born) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (v === false || v == null) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const b of born.flat()) if (b != null) e.append(b);
  return e;
};

const ANTAL_TEMAER = 5;
const skabeloner = [
  ...SKABELONER,
  {
    id: 'minimum', navn: 'Det mindste, der opfylder læreplanen',
    beskr: 'Beregnet: færrest moduler, der dækker alt kernestof som hovedfokus og har feltarbejde og et løsningsorienteret forløb.',
    temaer: ['Jorden og landskabet', 'Klima og vand', 'Ressourcer og bæredygtighed', '', ''],
    valg: minimum(),
  },
];

const tilstand = { valg: {}, temaer: Array(ANTAL_TEMAER).fill(''), visning: 'kernestof', aaben: new Set() };

// ── Adresse: tilstanden kan deles som link ──────────────────────
function tilAdresse() {
  const v = Object.entries(tilstand.valg).filter(([, t]) => t > 0).map(([id, t]) => `${id}:${t}`).join(',');
  const p = new URLSearchParams();
  if (v) p.set('v', v);
  if (tilstand.temaer.some(Boolean)) p.set('t', tilstand.temaer.join('|'));
  if (tilstand.visning !== 'kernestof') p.set('vis', tilstand.visning);
  history.replaceState(null, '', p.toString() ? `#${p}` : location.pathname);
}
function fraAdresse() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (!p.has('v') && !p.has('t')) return false;
  tilstand.valg = {};
  for (const par of (p.get('v') ?? '').split(',').filter(Boolean)) {
    const [id, t] = par.split(':');
    if (UE[id] && +t >= 1 && +t <= ANTAL_TEMAER) tilstand.valg[id] = +t;
  }
  const t = (p.get('t') ?? '').split('|');
  tilstand.temaer = Array.from({ length: ANTAL_TEMAER }, (_, i) => t[i] ?? '');
  if (p.get('vis') === 'fysik') tilstand.visning = 'fysik';
  return true;
}

function brugSkabelon(id) {
  const s = skabeloner.find((x) => x.id === id);
  tilstand.valg = { ...s.valg };
  tilstand.temaer = [...s.temaer];
  tegnTemanavne();
  opdater();
}

const temaNavn = (t) => tilstand.temaer[t - 1] || `Tema ${t}`;

// ── Styring ─────────────────────────────────────────────────────
function tegnStyring() {
  const sel = $('skabelon');
  sel.append(el('option', { value: '', text: 'Eget forløb', disabled: true }));
  for (const s of skabeloner) sel.append(el('option', { value: s.id, text: s.navn, title: s.beskr }));
  $('brug-skabelon').addEventListener('click', () => { if (sel.value) brugSkabelon(sel.value); });
  for (const r of document.querySelectorAll('input[name=visning]')) {
    r.addEventListener('change', () => { tilstand.visning = r.value; tegnHoved(); opdater(); });
  }
  $('kopier').addEventListener('click', kopier);
}

function tegnTemanavne() {
  const vaert = $('temanavne');
  vaert.replaceChildren(...Array.from({ length: ANTAL_TEMAER }, (_, i) => {
    const input = el('input', {
      type: 'text', id: `tema-${i + 1}`, value: tilstand.temaer[i], placeholder: `Tema ${i + 1}`,
      oninput: (e) => { tilstand.temaer[i] = e.target.value; opdaterTemaValg(); tilAdresse(); },
    });
    return el('label', { class: `temanavn t${i + 1}` }, el('span', { class: 'nr', text: `${i + 1}` }), input);
  }));
}

// ── Matrix ──────────────────────────────────────────────────────
function kolonner() {
  return tilstand.visning === 'fysik'
    ? FYSIK.map((f) => ({ id: f.id, kort: f.navn, titel: `${f.navn}: ${f.forkl}` }))
    : KERNESTOF.map((k) => ({ id: k.id, kort: k.id, titel: `${k.id} ${k.tekst}` }));
}

function tegnHoved() {
  const fysik = tilstand.visning === 'fysik';
  const tr = el('tr', {},
    el('th', { scope: 'col', class: 'c-tema', text: 'Tema' }),
    el('th', { scope: 'col', class: 'c-nr', title: 'Plads i undervisningsrækkefølgen', text: 'Nr.' }),
    el('th', { scope: 'col', class: 'c-titel', text: 'Underemne' }),
    kolonner().map((c) => el('th', { scope: 'col', class: fysik ? 'c-f' : 'c-k', title: c.titel },
      fysik ? el('span', { class: 'lodret', text: c.kort }) : c.kort)),
    el('th', { scope: 'col', class: 'c-mod', title: 'Skønnet antal moduler á 95 min', text: 'Mod.' }),
    el('th', { scope: 'col', class: 'c-s', title: 'Sider i Naturgeografi C', text: 'Bog s.' }),
  );
  $('matrix-hoved').replaceChildren(tr);
  $('matrix').classList.toggle('fysikvisning', fysik);
}

function sidetal(intervaller) {
  return intervaller.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(', ');
}

function temaValg(u) {
  const sel = el('select', {
    class: 'tema-valg', 'aria-label': `Tema for ${u.titel}`, 'data-id': u.id,
    onchange: (e) => { tilstand.valg[u.id] = +e.target.value; if (!+e.target.value) delete tilstand.valg[u.id]; opdater(); },
  }, el('option', { value: '0', text: '–' }),
  Array.from({ length: ANTAL_TEMAER }, (_, i) => el('option', { value: `${i + 1}`, text: `${i + 1}` })));
  return sel;
}

function opdaterTemaValg() {
  for (const sel of document.querySelectorAll('.tema-valg')) {
    [...sel.options].slice(1).forEach((o, i) => { o.label = `${i + 1}`; o.title = temaNavn(i + 1); });
    const t = +sel.value;
    sel.title = t ? `Tema ${t}: ${temaNavn(t)}` : 'Ikke valgt';
  }
}

function detaljer(u, b) {
  const navn = (id) => {
    const valgt = b.pos[id] !== undefined;
    return el('span', { class: valgt ? 'ref valgt' : 'ref', text: `${UE[id].titel}${valgt ? '' : ' (ikke valgt)'}` });
  };
  const liste = (ids) => ids.length ? ids.flatMap((id, i) => (i ? [', ', navn(id)] : [navn(id)])) : '–';
  const kTekst = (ids) => ids.map((id) => KERNESTOF.find((k) => k.id === id).kort).join('; ') || '–';
  const fys = u.fysik.map((f) => {
    const ff = FYSIK.find((x) => x.id === f);
    const ind = b.fysikInd[f];
    const her = ind === u.id;
    return `${ff.navn}${her ? ' (indføres her)' : ind ? ` (fra ${UE[ind].titel})` : ''}`;
  }).join(', ') || '–';
  const typeNavn = { lab: 'forsøg', felt: 'feltarbejde', data: 'data og kort', akt: 'aktivitet' };
  return el('div', { class: 'detalje' },
    el('p', { class: 'kort', text: u.kort }),
    el('dl', {},
      el('dt', { text: 'Hovedfokus' }), el('dd', { text: kTekst(u.k) }),
      el('dt', { text: 'Berører' }), el('dd', { text: kTekst(u.ks) }),
      el('dt', { text: 'Kræver' }), el('dd', {}, liste(u.kraever)),
      el('dt', { text: 'Godt at have' }), el('dd', {}, liste(u.godt)),
      el('dt', { text: 'Fysik' }), el('dd', { text: fys }),
      el('dt', { text: 'Bøger' }), el('dd', {}, boeger(u)),
      el('dt', { text: 'Begreber' }), el('dd', {}, begreber(u, false)),
      u.b.some((id) => BEGREB[id].kat === 'case') ? [el('dt', { text: 'Cases' }), el('dd', {}, begreber(u, true))] : null,
      el('dt', { text: 'Empiri' }), el('dd', {},
        u.empiri.length ? el('ul', {}, u.empiri.map(([t, type, url]) => el('li', {},
          url ? el('a', { href: url, text: t }) : t, ` (${typeNavn[type]})`))) : '–'),
      u.smbi.length ? [el('dt', { text: 'På smbi.dk' }), el('dd', {},
        u.smbi.flatMap(([t, url], i) => [i ? ' · ' : null, el('a', { href: url, text: t })]))] : null,
    ));
}

// Bøgerne: sider i de to trykte bøger, afsnit i iBogen og de fejl og
// forældede tal, stofkortet har fundet i afsnittene.
function boeger(u) {
  const ngc = bogSider(u, 'ngc'), vv = bogSider(u, 'vv'), ib = bogAfsnit(u, 'ibog');
  const linje = [ngc.length ? `Naturgeografi C s. ${sidetal(ngc)}` : 'Naturgeografi C: intet afsnit',
    vv.length ? `Vores verden s. ${sidetal(vv)}` : null,
    ib.length ? `iBogen afsn. ${ib.map((a) => a.nr).join(', ')}` : null].filter(Boolean).join(' · ');
  const fejl = bogFejl(u);
  if (!fejl.length) return linje;
  const forael = fejl.filter((f) => f.forældet).length;
  return [linje, el('details', { class: 'bogfejl' },
    el('summary', { text: `${fejl.length} ${fejl.length === 1 ? 'rettelse' : 'rettelser'} i bøgerne${forael ? ` (${forael} ${forael === 1 ? 'forældet tal' : 'forældede tal'})` : ''}` }),
    el('ul', {}, fejl.map((f) => el('li', {},
      el('b', { text: `${f.bog.kort} ${f.s ? `s. ${f.s}` : f.afsnit.nr ? `afsn. ${f.afsnit.nr}` : ''}: ` }),
      f.tekst, f.forældet ? el('span', { class: 'forael', text: ' forældet' }) : null))))];
}

// Stofkortets begreber eller cases, med link til begrebet i stofkortet.
function begreber(u, cases) {
  const ids = u.b.filter((id) => (BEGREB[id].kat === 'case') === cases);
  if (!ids.length) return '–';
  return ids.flatMap((id, i) => [i ? ', ' : null,
    el('a', { href: `../stofkort/#b=${encodeURIComponent(id)}`, title: BEGREB[id].kort, text: BEGREB[id].navn })]);
}

function tegnKrop(b) {
  const kol = kolonner();
  const fysik = tilstand.visning === 'fysik';
  const rows = [];
  let omr = null;
  for (const emne of EMNER) {
    if (emne.omr !== omr) {
      omr = emne.omr;
      rows.push(el('tr', { class: `omraade o-${omr}` },
        el('th', { scope: 'rowgroup', colspan: kol.length + 5, text: OMRAADER[omr] })));
    }
    if (emne.titel !== OMRAADER[omr]) {
      rows.push(el('tr', { class: 'emne' }, el('th', { scope: 'rowgroup', colspan: kol.length + 5, text: emne.titel })));
    }
    for (const u of UNDEREMNER.filter((x) => x.emne === emne.id)) {
      const tema = tilstand.valg[u.id] ?? 0;
      const valgt = tema > 0;
      const aaben = tilstand.aaben.has(u.id);
      const sel = temaValg(u);
      sel.value = `${tema}`;
      const fejl = valgt && u.kraever.some((r) => b.pos[r] === undefined || b.pos[r] > b.pos[u.id]);
      const celler = kol.map((c) => {
        if (fysik) {
          if (!u.fysik.includes(c.id)) return el('td', { class: 'c-f' });
          const her = valgt && b.fysikInd[c.id] === u.id;
          const tegn = !valgt ? '·' : her ? '★' : '•';
          const navn = FYSIK.find((f) => f.id === c.id).navn;
          return el('td', { class: `c-f ${her ? 'ind' : valgt ? 'igen' : 'mulig'}`, title: `${navn}: ${her ? 'indføres her' : valgt ? 'genbruges' : 'bruges, hvis underemnet vælges'}`, text: tegn });
        }
        const hoved = u.k.includes(c.id), bi = u.ks.includes(c.id);
        if (!hoved && !bi) return el('td', { class: 'c-k' });
        return el('td', { class: `c-k ${hoved ? 'hoved' : 'bi'}`, title: `${c.titel}: ${hoved ? 'hovedfokus' : 'berøres'}`, text: hoved ? '●' : '○' });
      });
      rows.push(el('tr', { class: `ue${valgt ? ` valgt t${tema}` : ''}${fejl ? ' fejl' : ''}`, 'data-id': u.id },
        el('td', { class: 'c-tema' }, sel),
        el('td', { class: 'c-nr', text: valgt ? `${b.pos[u.id] + 1}` : '' }),
        el('th', { scope: 'row', class: 'c-titel' },
          el('button', {
            type: 'button', class: 'aabn', 'aria-expanded': aaben ? 'true' : 'false',
            onclick: () => { aaben ? tilstand.aaben.delete(u.id) : tilstand.aaben.add(u.id); opdater(); },
          }, u.titel),
          fejl ? el('span', { class: 'mangler', title: 'Bygger på et underemne, der ikke er med eller først kommer senere', text: ' ⚠' }) : null),
        celler,
        el('td', { class: 'c-mod', text: fmt(u.mod) }),
        el('td', { class: 'c-s', text: bogSider(u, 'ngc').length ? sidetal(bogSider(u, 'ngc')) : '–' }),
      ));
      if (aaben) rows.push(el('tr', { class: 'detaljer' }, el('td', { colspan: kol.length + 5 }, detaljer(u, b))));
    }
  }
  $('matrix-krop').replaceChildren(...rows);
  opdaterTemaValg();
}

// ── Status ──────────────────────────────────────────────────────
function tegnStatus(b) {
  const tegn = { daekket: '✓', beroert: '~', mangler: '✗' };
  const ord = { daekket: 'dækket', beroert: 'kun berørt', mangler: 'mangler' };
  $('k-liste').replaceChildren(...KERNESTOF.map((k) => el('li', {
    class: `k ${b.kStatus[k.id]}`, title: `${k.id} ${k.tekst}: ${ord[b.kStatus[k.id]]}`,
  }, el('span', { class: 'id', text: k.id }), el('span', { class: 'tegn', text: tegn[b.kStatus[k.id]] }),
  el('span', { class: 'sr', text: ` ${ord[b.kStatus[k.id]]}` }))));

  const over = (x, max) => (x > max ? 'over' : '');
  const empiriTekst = `${b.empiri.lab} forsøg · ${b.empiri.felt} felt · ${b.empiri.data} data`;
  $('tal').replaceChildren(
    el('li', { class: b.temaer.size && (b.temaer.size < RAMMER.temaerMin || b.temaer.size > RAMMER.temaerMax) ? 'over' : '' },
      el('b', { text: `${b.temaer.size}` }), ` temaer (${RAMMER.temaerMin}–${RAMMER.temaerMax})`),
    el('li', { class: over(b.moduler, RAMMER.moduler) },
      el('b', { text: fmt(b.moduler) }), ` af ca. ${RAMMER.moduler} moduler`,
      el('span', { class: 'maaler', 'aria-hidden': 'true' },
        el('span', { style: `width:${Math.min(100, (b.moduler / RAMMER.moduler) * 100)}%` }))),
    el('li', { class: over(b.antalSider, RAMMER.siderMax) }, el('b', { text: `${b.antalSider}` }), ' sider i grundbogen'),
    el('li', {}, empiriTekst),
    el('li', { class: b.loesning.length ? '' : 'over' }, b.loesning.length ? 'løsningsorienteret: ja' : 'løsningsorienteret: nej'),
  );

  const fejl = b.adv.filter(([t]) => t === 'fejl').length;
  $('advarsler-titel').textContent = b.adv.length
    ? `${fejl ? `${fejl} af læreplanens krav er ikke opfyldt` : 'Læreplanens krav er opfyldt'}${b.adv.length - fejl ? ` · ${b.adv.length - fejl} ${b.adv.length - fejl === 1 ? 'bemærkning' : 'bemærkninger'}` : ''}`
    : b.liste.length ? 'Læreplanens krav er opfyldt' : 'Vælg underemner for at komme i gang';
  $('advarsler').classList.toggle('ok', !b.adv.length && b.liste.length > 0);
  $('advarsler-liste').replaceChildren(...b.adv.map(([type, tekst]) => el('li', { class: type, text: tekst })));
}

// ── Kopiér som tekst ────────────────────────────────────────────
function somTekst(b) {
  const linjer = ['# Naturgeografi C – forløbsplan', ''];
  for (const t of [...b.temaer].sort()) {
    const i = b.raek.filter((r) => r.tema === t);
    const mod = i.reduce((s, r) => s + r.u.mod, 0);
    linjer.push(`## Tema ${t}: ${temaNavn(t)} (ca. ${fmt(mod)} moduler)`, '');
    for (const { u } of i) {
      const ind = Object.entries(b.fysikInd).filter(([, id]) => id === u.id)
        .map(([f]) => FYSIK.find((x) => x.id === f).navn.toLowerCase());
      const emp = u.empiri.filter(([, ty]) => ty !== 'akt').map(([n]) => n);
      linjer.push(`- **${u.titel}**${u.k.length ? ` (${u.k.join(', ')})` : ''}`
        + (bogSider(u, 'ngc').length ? ` · Naturgeografi C s. ${sidetal(bogSider(u, 'ngc'))}` : '')
        + (ind.length ? ` · fysik: ${ind.join(', ')}` : '')
        + (emp.length ? ` · empiri: ${emp.join('; ')}` : ''));
    }
    linjer.push('');
  }
  linjer.push(`I alt ca. ${fmt(b.moduler)} moduler og ${b.antalSider} sider i grundbogen.`, '');
  linjer.push('Kernestof: ' + KERNESTOF.map((k) => `${k.id} ${b.kStatus[k.id] === 'daekket' ? '✓' : b.kStatus[k.id] === 'beroert' ? '~' : '✗'}`).join(' · '));
  if (b.adv.length) { linjer.push('', 'Krav og bemærkninger:'); for (const [, a] of b.adv) linjer.push(`- ${a}`); }
  return linjer.join('\n');
}

async function kopier() {
  const tekst = somTekst(beregn(tilstand.valg));
  try {
    await navigator.clipboard.writeText(tekst);
    $('kopieret').textContent = 'Kopieret';
  } catch {
    $('kopieret').textContent = 'Kunne ikke kopiere';
  }
  setTimeout(() => { $('kopieret').textContent = ''; }, 2500);
}

// ── Forklaring ──────────────────────────────────────────────────
function tegnForklaring() {
  $('k-tekst').replaceChildren(...KERNESTOF.map((k) => el('li', {}, el('b', { text: `${k.id} ` }), k.tekst)));
  $('f-tekst').replaceChildren(...FYSIK.flatMap((f) => [el('dt', { text: f.navn }), el('dd', { text: f.forkl })]));
}

function opdater() {
  // Fokus på et temavalg overlever, at tabellen tegnes igen.
  const fokusId = document.activeElement?.closest?.('[data-id]')?.dataset.id;
  const fokusKlasse = document.activeElement?.classList?.contains('aabn') ? '.aabn' : '.tema-valg';
  const b = beregn(tilstand.valg);
  tegnStatus(b);
  tegnKrop(b);
  if (fokusId) document.querySelector(`tr[data-id="${fokusId}"] ${fokusKlasse}`)?.focus();
  tilAdresse();
}

tegnStyring();
if (fraAdresse()) {
  $('skabelon').value = '';
} else {
  const s = skabeloner.find((x) => x.id === '2b-2025');
  tilstand.valg = { ...s.valg };
  tilstand.temaer = [...s.temaer];
  $('skabelon').value = s.id;
}
document.querySelector(`input[name=visning][value=${tilstand.visning}]`).checked = true;
tegnTemanavne();
tegnHoved();
tegnForklaring();
opdater();
