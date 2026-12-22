/* side.js — betjening, aflæsninger og graf. */
import { CELLER, NORMAL, UDE_MAKS, nyCelle, indeni, turgor, skridt, tonicitet, iRo, drivkraft, procentNaCl } from './model.js';
import { Skaal } from './skaal.js';

const $ = id => document.getElementById(id);
const rolig = matchMedia('(prefers-reduced-motion:reduce)').matches;
const laerred = $('laerred'), ctx = laerred.getContext('2d');
const FARVE = { blod: '#C42B3A', plante: '#3F7A1D' };
const VINDUE = 24;                                  // sekunder i grafen
const komma = (t, d = 0) => t.toFixed(d).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, d ? '' : '.');

let valg = 'blod', skaale = [], tid = 0, pause = false, historie = [], sidsteMaal = -1;
const ude = () => +$('ude').value;
const start = () => +$('inde').value;

/* ── Celler og lærred ────────────────────────────────── */
function nyeCeller() {
  skaale = (valg === 'begge' ? ['blod', 'plante'] : [valg]).map(t => new Skaal(nyCelle(t, start()), rolig));
  tid = 0; historie = []; sidsteMaal = -1;
  byggAflaesning(); tilpas();
  if (rolig) regnFaerdig();
  vis();
}
function tilpas() {
  const b = laerred.clientWidth, h = laerred.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
  if (!b || !h) return;
  laerred.width = Math.round(b * d); laerred.height = Math.round(h * d);
  ctx.setTransform(d, 0, 0, d, 0, 0);
  const n = skaale.length, stablet = n > 1 && b < h * 1.35;
  skaale.forEach((s, i) => s.placer(stablet ? { x: 0, y: i * h / n, b, h: h / n } : { x: i * b / n, y: 0, b: b / n, h }, ude()));
  tegn();
}
function tegn() {
  const b = laerred.clientWidth, h = laerred.clientHeight;
  ctx.clearRect(0, 0, b, h);
  for (const s of skaale) s.tegn(ctx, tid, ude());
  if (skaale.length > 1) {
    const f = skaale[1].felt;
    ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x ? f.x : b, f.x ? h : f.y);
    ctx.lineWidth = 2; ctx.strokeStyle = '#17211F'; ctx.stroke();
  }
}

/* ── Tiden ───────────────────────────────────────────── */
function gaa(dt) {
  tid += dt;
  for (const s of skaale) skridt(s.celle, ude(), dt);
  if (tid - sidsteMaal >= 0.1) {
    sidsteMaal = tid;
    historie.push({ t: tid, ude: ude(), inde: skaale.map(s => s.celle.sprunget ? null : indeni(s.celle)) });
    while (historie[0].t < tid - VINDUE) historie.shift();
  }
}
/* Reduceret bevægelse: hele forløbet regnes på én gang, og resultatet vises. */
function regnFaerdig() {
  for (let i = 0; i < 200; i++) gaa(0.1);
  for (const s of skaale) s.opdater(0, ude());
}
let forrige = performance.now(), sidstVist = 0;
function billede(nu) {
  const dt = Math.min(0.05, Math.max(0, (nu - forrige) / 1000)); forrige = nu;
  if (!pause) {
    gaa(dt);
    for (const s of skaale) s.opdater(dt, ude());
    tegn();
    if (nu - sidstVist > 100) { sidstVist = nu; vis(); }
  }
  requestAnimationFrame(billede);
}

/* ── Aflæsninger ─────────────────────────────────────── */
function byggAflaesning() {
  $('tal').innerHTML = skaale.map((s, i) => `<tr><th scope="row"><i style="background:${FARVE[s.celle.type]}"></i>${CELLER[s.celle.type].navn}</th>` +
    `<td id="t-inde${i}"></td><td id="t-vol${i}"></td><td id="t-tryk${i}"></td></tr>`).join('');
}
const saet = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };

function forklar(c) {
  const u = ude(), d = drivkraft(c, u), to = tonicitet(u, c.start), blod = c.type === 'blod';
  if (c.sprunget) return u < c.start - 15
    ? 'Der strømmede vand ind, til membranen var spændt helt ud. Den kan ikke strækkes, så blodlegemet sprang.'
    : 'Blodlegemet er sprængt og kan ikke samles igen. Tryk Ny celle.';
  if (!iRo(c, u)) {
    if (d > 0) return to === 'hyper' || c.V < 0.98 ? 'Nu er der flest opløste partikler indeni, så vandet strømmer ind igen.'
      : blod ? 'Vandet strømmer ind. Blodlegemet bliver rundere, og partiklerne indeni fortyndes.'
             : 'Vandet strømmer ind og presser cellen ud mod cellevæggen.';
    return blod ? (c.V > 1.02 ? 'Nu er der flest opløste partikler udenfor, så vandet strømmer ud igen.' : 'Vandet strømmer ud. Blodlegemet skrumper, og membranen folder sig i takker.')
                : c.V > 1.01 ? 'Vandet strømmer ud, og trykket mod cellevæggen falder.' : 'Vandet strømmer ud. Cellen skrumper og slipper cellevæggen (plasmolyse).';
  }
  if (turgor(c) > 0.8) return `Cellen er spændt (turgor). Der er stadig flest opløste partikler indeni, men cellevæggen presser igen, så der ikke kommer mere vand ind.`;
  if (Math.abs(c.V - 1) < 0.04) return blod ? 'Samme koncentration ude og inde. Der går lige meget vand hver vej.' : 'Samme koncentration ude og inde. Cellen er slap: den presser ikke på væggen.';
  return blod ? 'Ligevægt igen: der går lige meget vand hver vej, men cellen har fået en ny størrelse.'
              : 'Ligevægt igen: der går lige meget vand hver vej, men cellen har sluppet væggen, og planten hænger.';
}

const TONI = { iso: 'Isotonisk', hypo: 'Hypotonisk', hyper: 'Hypertonisk' };
const TONI_FORKL = { iso: 'samme koncentration som i en normal celle', hypo: 'færre opløste partikler end i en normal celle', hyper: 'flere opløste partikler end i en normal celle' };
let sagt = '', sagtTid = 0;
function vis() {
  const u = ude(), to = tonicitet(u, start());
  saet('ude-tal', komma(u) + ' mmol/L'); saet('inde-tal', komma(start()) + ' mmol/L');
  saet('nacl', `svarer til ${komma(procentNaCl(u), 1)} % NaCl`);
  saet('toni', TONI[to]); saet('toni-forkl', TONI_FORKL[to]);
  document.querySelectorAll('[data-ude]').forEach(k => k.setAttribute('aria-pressed', +k.dataset.ude === u));
  const linjer = skaale.map((s, i) => {
    const c = s.celle, plante = c.type === 'plante';
    saet('t-inde' + i, c.sprunget ? '–' : komma(indeni(c)));
    saet('t-vol' + i, c.sprunget ? 'sprængt' : komma(c.V * 100) + ' %');
    saet('t-tryk' + i, plante ? komma(turgor(c), 1) + ' bar' : 'ingen væg');
    return forklar(c);
  });
  const id = ['forklaring', 'forklaring2'];
  id.forEach((x, i) => { $(x).hidden = !linjer[i]; saet(x, linjer[i] ? (linjer.length > 1 ? CELLER[skaale[i].celle.type].navn + ': ' : '') + linjer[i] : ''); });
  tegnGraf();
  const nu = performance.now(), sr = `${TONI[to]} væske. ${linjer.join(' ')}`;
  if (sr !== sagt && (nu - sagtTid > 1500 || !sagt)) { sagt = sr; sagtTid = nu; $('sr').textContent = sr; }
}

/* ── Grafen: koncentrationen ude og inde over tid ────── */
function tegnGraf() {
  const svg = $('graf'), B = svg.clientWidth, H = svg.clientHeight;
  if (B < 50 || H < 40 || !historie.length) return;
  const v = 42, o = 10, n = 22, h = 74, t0 = Math.max(0, tid - VINDUE);
  const top = [400, 800, 1200, 1600].find(m => m >= Math.max(ude(), start(), ...historie.flatMap(p => [p.ude, ...p.inde.map(x => x || 0)]))) || 2000;
  const X = t => v + (t - t0) / VINDUE * (B - v - h), Y = c => H - n - c / top * (H - n - o);
  const linje = f => { let d = '', ny = true; for (const p of historie) { const c = f(p); if (c == null) { ny = true; continue; } d += (ny ? 'M' : 'L') + X(p.t).toFixed(1) + ' ' + Y(c).toFixed(1); ny = false; } return d; };
  let ud = [0, top / 2, top].map(c => `<path d="M${v} ${Y(c)}H${B - h}" stroke="#17211F" stroke-opacity="${c ? .14 : .8}"/><text x="${v - 5}" y="${Y(c) + 4}" text-anchor="end">${komma(c)}</text>`).join('');
  ud += `<text x="${v}" y="${H - 5}">tid (ikke målfast) →</text>`;
  const p = historie.at(-1), navne = [{ y: Y(p.ude), t: 'udenfor', f: '#0A6699' }];
  skaale.forEach((s, i) => {
    ud += `<path d="${linje(q => q.inde[i])}" fill="none" stroke="${FARVE[s.celle.type]}" stroke-width="2.5"/>`;
    if (p.inde[i] != null) navne.push({ y: Y(p.inde[i]), t: skaale.length > 1 ? (i ? 'i plante' : 'i blodleg.') : 'indeni', f: FARVE[s.celle.type] });
  });
  ud += `<path d="${linje(q => q.ude)}" fill="none" stroke="#0E86C8" stroke-width="2.5" stroke-dasharray="6 4"/>`;
  /* Navnene skubbes fra hinanden, når linjerne mødes. */
  navne.sort((a, b) => a.y - b.y);
  for (let i = 1; i < navne.length; i++) navne[i].y = Math.max(navne[i].y, navne[i - 1].y + 14);
  let over = navne.at(-1).y - (H - n - 9);
  for (let i = navne.length - 1; i >= 0 && over > 0; i--) { navne[i].y -= over; over = i ? navne[i - 1].y + 14 - navne[i].y : 0; }
  ud += navne.map(m => `<text x="${Math.min(X(p.t) + 6, B - h + 6)}" y="${m.y + 4}" fill="${m.f}" class="navn">${m.t}</text>`).join('');
  svg.setAttribute('viewBox', `0 0 ${B} ${H}`); svg.innerHTML = ud;
}

/* ── Betjening og deling ─────────────────────────────── */
let gemUr = 0;
function gem() {
  clearTimeout(gemUr);
  gemUr = setTimeout(() => history.replaceState(null, '', `#ude=${ude()}&inde=${start()}&celle=${valg}`), 400);
}
function vaelg(v) {
  valg = v; $('felt').dataset.valg = v;
  document.querySelectorAll('[data-celle]').forEach(k => k.setAttribute('aria-pressed', k.dataset.celle === v));
}
function saetPause(p) { pause = p; $('pause').setAttribute('aria-pressed', p); $('pause').textContent = p ? 'Fortsæt' : 'Pause'; }
function nyVaeske() { saetPause(false); if (rolig) { regnFaerdig(); tegn(); } vis(); gem(); }

$('ude').addEventListener('input', nyVaeske);
document.querySelectorAll('[data-ude]').forEach(k => k.addEventListener('click', () => { $('ude').value = k.dataset.ude; nyVaeske(); }));
document.querySelectorAll('[data-celle]').forEach(k => k.addEventListener('click', () => { vaelg(k.dataset.celle); saetPause(false); nyeCeller(); gem(); }));
$('inde').addEventListener('input', () => { saetPause(false); nyeCeller(); gem(); });
$('ny').addEventListener('click', () => { saetPause(false); nyeCeller(); });
$('nulstil').addEventListener('click', () => { $('ude').value = $('inde').value = NORMAL; saetPause(false); nyeCeller(); gem(); });
$('pause').addEventListener('click', () => saetPause(!pause));
$('pause').hidden = rolig;
function fokus(til) { document.body.classList.toggle('fokus', til); $('fokus').setAttribute('aria-pressed', til); }
$('fokus').addEventListener('click', () => fokus(!document.body.classList.contains('fokus')));
if (/mode=teach|projektor=1/.test(location.search)) fokus(true);
try { if (window.top !== window.self) document.body.classList.add('fokus', 'indlejret'); } catch { document.body.classList.add('fokus', 'indlejret'); }

function laesAdresse() {
  const p = new URLSearchParams(location.search);
  new URLSearchParams(location.hash.slice(1)).forEach((v, k) => p.set(k, v));
  for (const id of ['ude', 'inde']) { const v = parseFloat(p.get(id)); if (Number.isFinite(v)) $(id).value = v; }
  vaelg(p.get('celle') === 'begge' || Object.hasOwn(CELLER, p.get('celle')) ? p.get('celle') : 'blod');
}
addEventListener('hashchange', () => { laesAdresse(); nyeCeller(); });

$('ude').max = UDE_MAKS;
laesAdresse();
nyeCeller();
new ResizeObserver(() => { tilpas(); vis(); }).observe(laerred);
document.fonts?.ready.then(tegn);
if (!rolig) requestAnimationFrame(billede);
