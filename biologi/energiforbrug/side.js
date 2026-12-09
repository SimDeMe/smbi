/* ═══════════════════════════════════════════════════════════
   Energiforbrug i døgnet — siden: indtastning, visning, tabel.
   Beregningerne ligger i model.js; her er kun DOM og formatering.
   ═══════════════════════════════════════════════════════════ */
import {
  KCAL_TIL_KJ, REST_ID, REST_MET, TRIN, KATEGORIER, AKTIVITETER, AKT, DAGE, FORMLER,
  bmrKcal, beregn, palTekst, bmi, bmiTekst,
} from './model.js';
import { lavBalance } from './balance.js';

const el = (id) => document.getElementById(id);

/* ── Tilstand ── */
const tilstand = {
  koen: 'k', alder: 17, hoejde: 168, vaegt: 60,
  formel: 'mifflin', egenKcal: 1500,
  enhed: 'kJ', dit: false,
  tider: { ...DAGE.skoledag.tider },
  sidst: null,           // sidst ændrede aktivitet (til figurteksten)
};

/* ── Formatering (dansk) ── */
const punktum = (n) => String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const tal = (kcal) => {
  const v = Math.round(tilstand.enhed === 'kJ' ? kcal * KCAL_TIL_KJ : kcal);
  return (v < 0 ? '−' : '') + punktum(v);
};
const kommatal = (x, d = 1) => x.toFixed(d).replace('.', ',');
const tid = (t) => {
  const min = Math.round(t * 60), h = Math.floor(min / 60), m = min % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} t` : `${h} t ${m} min`;
};
const tidLang = (t) => {
  const min = Math.round(t * 60), h = Math.floor(min / 60), m = min % 60;
  const ht = h === 1 ? '1 time' : `${h} timer`;
  if (h === 0) return `${m} minutter`;
  return m === 0 ? ht : `${ht} og ${m} minutter`;
};
const enh = () => tilstand.enhed;
const farve = (kat) => KATEGORIER[kat];

/* ── Udlæs felter ── */
const felter = {
  alder:  { inp: el('inp-alder'),  min: 10,  max: 100, tekst: 'alder (10–100 år)' },
  hoejde: { inp: el('inp-hoejde'), min: 100, max: 220, tekst: 'højde (100–220 cm)' },
  vaegt:  { inp: el('inp-vaegt'),  min: 25,  max: 200, tekst: 'vægt (25–200 kg)' },
};
const fejl = new Set();

function laesFelt(navn) {
  const f = felter[navn];
  const v = parseFloat(String(f.inp.value).replace(',', '.'));
  const ok = Number.isFinite(v) && v >= f.min && v <= f.max;
  f.inp.setAttribute('aria-invalid', ok ? 'false' : 'true');
  if (ok) { tilstand[navn] = v; fejl.delete(navn); } else fejl.add(navn);
  return ok;
}
function laesEgen() {
  const inp = el('inp-egen');
  const v = parseFloat(String(inp.value).replace(',', '.'));
  const ok = Number.isFinite(v) && v >= 300;
  inp.setAttribute('aria-invalid', ok ? 'false' : 'true');
  if (ok) { tilstand.egenKcal = tilstand.enhed === 'kJ' ? v / KCAL_TIL_KJ : v; fejl.delete('egen'); } else fejl.add('egen');
  return ok;
}
function visFejl() {
  const t = [...fejl].map(n => n === 'egen' ? 'basalstofskiftet (mindst 300 pr. døgn)' : felter[n].tekst);
  el('advarsel').textContent = t.length ? `Ret ${t.join(' og ')} — der regnes indtil videre med den sidste gyldige værdi.` : '';
}
function skrivFelter() {
  for (const n of Object.keys(felter)) { felter[n].inp.value = tilstand[n]; felter[n].inp.setAttribute('aria-invalid', 'false'); }
  const egen = el('inp-egen');
  egen.value = Math.round(tilstand.enhed === 'kJ' ? tilstand.egenKcal * KCAL_TIL_KJ : tilstand.egenKcal);
  egen.setAttribute('aria-invalid', 'false');
  fejl.clear(); visFejl();
}

/* ── Døgnets fordeling ── */
const fordelt = (udenId) => Object.entries(tilstand.tider).reduce((s, [id, t]) => id === udenId ? s : s + t, 0);
const afrund = (t) => Math.round(t / TRIN) * TRIN;

function saetTid(id, ny) {
  const maks = 24 - fordelt(id);
  let t = Math.max(0, Math.min(afrund(ny), maks));
  const klemt = afrund(ny) > maks + 1e-9;
  tilstand.tider[id] = t;
  tilstand.sidst = id;
  return klemt;
}

/* ── Rækker (opbygges, når listen af aktiviteter ændres) ── */
const liste = el('akt-liste');
const selTilfoej = el('sel-tilfoej');

function byggRaekker() {
  const aktive = AKTIVITETER.filter(a => tilstand.tider[a.id] !== undefined);
  liste.innerHTML = '';
  for (const a of aktive) {
    const li = document.createElement('li');
    li.className = 'akt';
    li.dataset.id = a.id;
    li.style.setProperty('--c', farve(a.kat).farve);
    li.innerHTML = `
      <label class="akt-navn" for="sl-${a.id}">${a.navn}<small>MET ${kommatal(a.met)}</small></label>
      <span class="akt-tid" id="tid-${a.id}"></span>
      <span class="akt-knap">
        <button type="button" data-hand="ned" aria-label="15 minutter mindre ${a.kort}">−</button>
        <button type="button" data-hand="op" aria-label="15 minutter mere ${a.kort}">+</button>
        <button type="button" class="fjern" data-hand="fjern" aria-label="Fjern ${a.navn}" title="Fjern fra døgnet">×</button>
      </span>
      <input type="range" id="sl-${a.id}" min="0" max="${a.max}" step="${TRIN}" aria-describedby="tid-${a.id}">
      <span class="akt-ext" id="ext-${a.id}"></span>`;
    liste.appendChild(li);
  }
  const rest = document.createElement('li');
  rest.className = 'akt rest';
  rest.dataset.id = REST_ID;
  rest.style.setProperty('--c', farve('hvile').farve);
  rest.innerHTML = `
    <span class="akt-navn">Stillesiddende — resten af døgnet<small>MET ${kommatal(REST_MET)}</small></span>
    <span class="akt-tid" id="tid-${REST_ID}"></span>
    <span class="akt-ext" id="ext-${REST_ID}"></span>`;
  liste.appendChild(rest);

  /* tilføj-listen: aktiviteter, der endnu ikke er med, grupperet efter slags */
  selTilfoej.innerHTML = '<option value="">＋ Tilføj en aktivitet …</option>';
  for (const [kat, k] of Object.entries(KATEGORIER)) {
    const ledige = AKTIVITETER.filter(a => a.kat === kat && tilstand.tider[a.id] === undefined);
    if (!ledige.length) continue;
    const g = document.createElement('optgroup');
    g.label = k.navn;
    for (const a of ledige) g.insertAdjacentHTML('beforeend', `<option value="${a.id}">${a.navn} (MET ${kommatal(a.met)})</option>`);
    selTilfoej.appendChild(g);
  }
}

const balance = lavBalance({ tilstand, tal, kommatal, punktum });

/* ── Tegn alt ud fra tilstanden ── */
let srTimer = 0;
let seneste = null;

function opdater() {
  const bmr = bmrKcal({
    formel: tilstand.formel, koen: tilstand.koen, alder: tilstand.alder,
    hoejde: tilstand.hoejde, vaegt: tilstand.vaegt, egenKcal: tilstand.egenKcal,
  });
  const r = beregn({ bmr, tider: tilstand.tider, dit: tilstand.dit });
  seneste = r;
  const E = enh();
  document.querySelectorAll('.e-enh').forEach(n => { n.textContent = E; });
  el('enh-egen').textContent = `${E}/døgn`;

  /* BMI */
  const b = bmi(tilstand);
  el('v-bmi').textContent = kommatal(b);
  el('s-bmi').textContent = bmiTekst(b, tilstand.alder);

  /* tal */
  el('v-bmr').textContent = tal(r.bmr);
  el('v-extra').textContent = tal(r.extra);
  el('v-dit').textContent = tal(r.ditKcal);
  el('v-total').textContent = tal(r.total);
  el('s-bmr').textContent = tilstand.formel === 'egen' ? 'indtastet af dig' : `${FORMLER[tilstand.formel].navn}`;
  el('s-extra').textContent = `${tid(r.fordelt)} fordelt på aktiviteter`;
  el('s-total').textContent = `PAL ${kommatal(r.pal)} · ${palTekst(r.pal)}`;
  for (const id of ['fl-dit', 'op-dit']) el(id).hidden = !tilstand.dit;
  el('b-energi-enh').textContent = `i ${E} · basalstofskifte og aktivitet udover`;

  /* tid-bjælken */
  const dele = r.poster.filter(p => p.timer > 0);
  const antalKat = {};
  el('b-tid').innerHTML = dele.map(p => {
    const lys = (antalKat[p.kat] = (antalKat[p.kat] ?? -1) + 1) % 2 ? ' lysere' : '';
    const k = farve(p.kat), kort = p.id === REST_ID ? 'Stillesiddende' : AKT[p.id].kort;
    const bredde = p.timer / 24 * 100;
    const tekst = bredde >= 15 ? `${kort} · ${tid(p.timer)}` : bredde >= 7 ? kort : '';
    return `<span class="sb${lys}" data-id="${p.id}" style="flex:${p.timer} 1 0;background:${k.farve};color:${k.tekst}" title="${p.navn}: ${tid(p.timer)}">${tekst}</span>`;
  }).join('');
  el('b-tid').setAttribute('aria-label', 'Døgnet fordelt: ' + dele.map(p => `${p.navn} ${tidLang(p.timer)}`).join(', '));

  /* energi-bjælken: basalstofskifte først, så det, hver aktivitet lægger udover */
  const saml = r.bmr + r.extra + r.ditKcal;
  const eKat = {};
  const eDele = [{ cls: 'bmr', id: 'bmr', navn: 'Basalstofskifte', kort: 'Basalstofskifte', v: r.bmr, bg: '', fg: '' }];
  for (const p of r.poster) if (p.extra > 0.0001) {
    const k = farve(p.kat);
    eDele.push({ cls: (eKat[p.kat] = (eKat[p.kat] ?? -1) + 1) % 2 ? 'lysere' : '', id: p.id, navn: p.navn, kort: p.id === REST_ID ? 'Stillesiddende' : AKT[p.id].kort, v: p.extra, bg: k.farve, fg: k.tekst });
  }
  if (r.ditKcal > 0) eDele.push({ cls: 'dit', id: 'dit', navn: 'Kostens varmeudvikling', kort: 'Varmeudv.', v: r.ditKcal, bg: '', fg: '' });
  el('b-energi').innerHTML = eDele.map(d => {
    const bredde = d.v / saml * 100;
    const tekst = bredde >= 22 ? `${d.kort} · ${tal(d.v)}` : bredde >= 9 ? d.kort : '';
    const stil = `flex:${d.v} 1 0;` + (d.bg ? `background:${d.bg};color:${d.fg}` : '');
    return `<span class="sb ${d.cls}" data-id="${d.id}" style="${stil}" title="${d.navn}: ${tal(d.v)} ${E}">${tekst}</span>`;
  }).join('');
  el('b-energi').setAttribute('aria-label', `Energiforbrug ${tal(saml)} ${E}: ` + eDele.map(d => `${d.navn} ${tal(d.v)}`).join(', '));
  el('akse-total').textContent = `${tal(saml)} ${E}`;

  /* rækkerne */
  for (const p of r.poster) {
    const t = el(`tid-${p.id}`);
    if (!t) continue;
    t.textContent = tid(p.timer);
    const e = el(`ext-${p.id}`);
    e.textContent = p.id === REST_ID && p.timer === 0 ? 'ingen timer tilbage' : `+ ${tal(p.extra)} ${E}`;
    if (p.id !== REST_ID) {
      const sl = el(`sl-${p.id}`);
      if (sl && Math.abs(Number(sl.value) - p.timer) > 1e-9) sl.value = p.timer;
      sl.setAttribute('aria-valuetext', tidLang(p.timer));
    }
  }
  const brugt = r.fordelt;
  const sumEl = el('dag-sum');
  sumEl.textContent = r.rest > 0 ? `${tid(brugt)} fordelt · ${tid(r.rest)} tilbage` : `hele døgnet er fordelt`;

  /* tabel */
  tegnTabel(r);

  /* figurtekst: forbinder sidste handling med virkningen */
  if (tilstand.sidst && tilstand.sidst !== 'ny') {
    const p = r.poster.find(x => x.id === tilstand.sidst);
    if (p) {
      el('figurtekst').innerHTML = p.timer === 0
        ? `<b>${p.navn}:</b> ingen tid — den koster ingenting ekstra.`
        : `<b>${AKT[p.id].kort}</b> i ${tid(p.timer)} bruger ${tal(p.samlet)} ${E}, heraf ${tal(p.extra)} ${E} udover basalstofskiftet. Resten af døgnet er stillesiddende: ${tid(r.rest)}.`;
    }
  }

  balance.opdater(r);

  /* skærmlæser */
  clearTimeout(srTimer);
  srTimer = setTimeout(() => {
    el('sr-status').textContent =
      `Basalstofskifte ${tal(r.bmr)} ${E}. Aktivitet udover ${tal(r.extra)} ${E}. Energiforbrug i alt ${tal(r.total)} ${E}. PAL ${kommatal(r.pal)}.`;
  }, 700);
}

function tegnTabel(r) {
  const E = enh();
  const rk = r.poster.filter(p => p.timer > 0);
  el('tabel-krop').innerHTML = rk.map(p => {
    const k = farve(p.kat);
    return `<tr data-id="${p.id}"><td><span class="sv" style="background:${k.farve}"></span>${p.navn}</td><td>${kommatal(p.timer, 2).replace(/,?0+$/, '') || '0'}</td><td>${kommatal(p.met)}</td><td>${tal(p.samlet)}</td><td>${tal(p.extra)}</td></tr>`;
  }).join('');
  const sumTid = rk.reduce((s, p) => s + p.timer, 0);
  const sumSamlet = rk.reduce((s, p) => s + p.samlet, 0);
  el('tabel-fod').innerHTML =
    `<tr><td>Sum</td><td>${kommatal(sumTid, 0)}</td><td></td><td>${tal(sumSamlet)}</td><td>${tal(r.extra)}</td></tr>` +
    (r.ditKcal > 0 ? `<tr><td>Kostens varmeudvikling (10 %)</td><td></td><td></td><td></td><td>${tal(r.ditKcal)}</td></tr>` : '') +
    `<tr><td>Energiforbrug i alt</td><td></td><td></td><td colspan="2">${tal(r.total)} ${E}</td></tr>`;
  const perTime = r.bmr / 24;
  el('regn-tekst').innerHTML =
    `Basalstofskifte <b>${tal(r.bmr)} ${E}</b> pr. døgn, altså <b>${tal(perTime)} ${E}</b> pr. time. ` +
    `Energi til en aktivitet = MET · ${tal(perTime)} ${E}/t · timer. ` +
    `Udover basalstofskiftet: (MET − 1) · ${tal(perTime)} ${E}/t · timer. ` +
    `Basalstofskifte + aktivitet udover = ${tal(r.bmr)} + ${tal(r.extra)} = <b>${tal(r.bmr + r.extra)} ${E}</b>` +
    (r.ditKcal > 0 ? `, plus varmeudvikling ${tal(r.ditKcal)} = <b>${tal(r.total)} ${E}</b>.` : '.');
}

/* ── Hændelser ── */
const klemMeddelelse = () => {
  el('figurtekst').innerHTML = '<b>Døgnet er fuldt.</b> Der er ingen timer tilbage — mind en anden aktivitet først.';
};

liste.addEventListener('input', (e) => {
  const li = e.target.closest('.akt'); if (!li || e.target.type !== 'range') return;
  const id = li.dataset.id;
  const klemt = saetTid(id, parseFloat(e.target.value));
  opdater();
  if (klemt) klemMeddelelse();
});
liste.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-hand]'); if (!b) return;
  const id = b.closest('.akt').dataset.id, hand = b.dataset.hand;
  if (hand === 'fjern') {
    delete tilstand.tider[id]; tilstand.sidst = null; byggRaekker(); opdater();
    el('figurtekst').innerHTML = `<b>${AKT[id].kort}</b> er fjernet — tiden lægges til »stillesiddende«.`;
    return;
  }
  const klemt = saetTid(id, tilstand.tider[id] + (hand === 'op' ? TRIN : -TRIN));
  opdater();
  if (klemt) klemMeddelelse();
});
selTilfoej.addEventListener('change', () => {
  const id = selTilfoej.value; if (!id) return;
  const maks = 24 - fordelt();
  tilstand.tider[id] = Math.min(AKT[id].max, Math.min(1, afrund(maks)));
  tilstand.sidst = id;
  byggRaekker(); opdater();
  const sl = el(`sl-${id}`); if (sl) sl.focus();
  if (maks <= 0) klemMeddelelse();
});

/* fremhæv den samme aktivitet i bjælker, rækker og tabel */
const hoved = document.querySelector('.rig');
function fremhaev(id) {
  hoved.classList.toggle('har-fokus', !!id);
  hoved.querySelectorAll('.fremhaev').forEach(n => n.classList.remove('fremhaev'));
  if (!id) return;
  hoved.querySelectorAll(`[data-id="${id}"]`).forEach(n => n.classList.add('fremhaev'));
}
hoved.addEventListener('mouseover', (e) => { const n = e.target.closest('[data-id]'); fremhaev(n ? n.dataset.id : null); });
hoved.addEventListener('mouseleave', () => fremhaev(null));
hoved.addEventListener('focusin', (e) => { const n = e.target.closest('.akt'); fremhaev(n ? n.dataset.id : null); });
hoved.addEventListener('focusout', () => fremhaev(null));

/* person */
for (const n of Object.keys(felter)) {
  felter[n].inp.addEventListener('input', () => { laesFelt(n); visFejl(); opdater(); });
  felter[n].inp.addEventListener('change', () => { if (!laesFelt(n)) { felter[n].inp.value = tilstand[n]; felter[n].inp.setAttribute('aria-invalid', 'false'); fejl.delete(n); visFejl(); } });
}
el('inp-egen').addEventListener('input', () => { laesEgen(); visFejl(); opdater(); });
el('inp-egen').addEventListener('change', () => skrivFelter());
function saetKoen(k) {
  tilstand.koen = k;
  el('koen-k').setAttribute('aria-pressed', String(k === 'k'));
  el('koen-m').setAttribute('aria-pressed', String(k === 'm'));
  opdater();
}
el('koen-k').addEventListener('click', () => saetKoen('k'));
el('koen-m').addEventListener('click', () => saetKoen('m'));

el('sel-formel').addEventListener('change', (e) => {
  /* vælger man »indtast selv«, starter feltet med det aktuelle beregnede tal */
  if (e.target.value === 'egen' && tilstand.formel !== 'egen') {
    tilstand.egenKcal = bmrKcal({ ...tilstand, formel: tilstand.formel });
  }
  tilstand.formel = e.target.value;
  el('felt-egen').hidden = tilstand.formel !== 'egen';
  skrivFelter(); opdater();
  if (tilstand.formel === 'egen') el('inp-egen').focus();
});

/* enhed */
function saetEnhed(e) {
  tilstand.enhed = e;
  el('enh-kj').setAttribute('aria-pressed', String(e === 'kJ'));
  el('enh-kcal').setAttribute('aria-pressed', String(e === 'kcal'));
  skrivFelter(); opdater();
}
el('enh-kj').addEventListener('click', () => saetEnhed('kJ'));
el('enh-kcal').addEventListener('click', () => saetEnhed('kcal'));

el('chk-dit').addEventListener('change', (e) => { tilstand.dit = e.target.checked; opdater(); });

/* eksempeldøgn */
const selDag = el('sel-dag');
selDag.innerHTML = Object.entries(DAGE).map(([id, d]) => `<option value="${id}">${d.navn}</option>`).join('');
selDag.addEventListener('change', () => {
  tilstand.tider = { ...DAGE[selDag.value].tider };
  tilstand.sidst = null;
  byggRaekker(); opdater();
  el('figurtekst').innerHTML = `<b>${DAGE[selDag.value].navn}:</b> ret tiderne, så de passer til dit eget døgn.`;
});

/* tabel kopieres som tekst, der kan sættes ind i regneark og journal */
el('btn-kopier').addEventListener('click', async () => {
  const r = seneste, E = enh();
  const raekker = [['Aktivitet', 'Tid (t)', 'MET', `Energi i alt (${E})`, `Heraf udover basal (${E})`]];
  for (const p of r.poster.filter(p => p.timer > 0)) raekker.push([p.navn, kommatal(p.timer, 2), kommatal(p.met), tal(p.samlet), tal(p.extra)]);
  raekker.push(['Basalstofskifte', '', '', tal(r.bmr), '']);
  raekker.push(['Energiforbrug i alt', '', '', tal(r.total), '']);
  const tekst = raekker.map(x => x.join('\t')).join('\n');
  try { await navigator.clipboard.writeText(tekst); el('kopi-status').textContent = 'Kopieret.'; }
  catch { el('kopi-status').textContent = 'Kunne ikke kopiere — markér tabellen og kopiér selv.'; }
  setTimeout(() => { el('kopi-status').textContent = ''; }, 3000);
});

/* fokus */
const btnFokus = el('btn-fokus');
function saetFokus(til) {
  document.body.classList.toggle('fokus', til);
  btnFokus.setAttribute('aria-pressed', String(til));
}
btnFokus.addEventListener('click', () => saetFokus(!document.body.classList.contains('fokus')));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('fokus')) saetFokus(false); });
if (/projektor=1|fokus=1/.test(location.search)) saetFokus(true);

/* start */
skrivFelter();
byggRaekker();
opdater();
