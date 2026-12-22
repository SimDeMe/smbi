// Forbinder kontroller, figur, tal og graf. Al beregning ligger i model.js.
import * as M from './model.js';
import { Beholder } from './beholder.js';
import { tegn, ikon } from './tegning.js';
import { tegnGraf } from './graf.js';

const el = id => document.getElementById(id);
const roligt = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NAVNE = ['t', 'e', 's'];
const laerred = el('laerred'), ctx = laerred.getContext('2d');

/* ── Start: indstillinger fra adressen ─────────────────── */
const p = new URLSearchParams(location.search);
new URLSearchParams(location.hash.replace(/^#/, '')).forEach((v, k) => p.set(k, v));
const heltal = (navn, [min, max], ellers) => {
  const v = parseInt(p.get(navn), 10);
  return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : ellers;
};
const b = new Beholder({
  t: heltal('t', M.GRAENSER.t, 37), e: heltal('e', M.GRAENSER.e, 10), s: heltal('s', M.GRAENSER.s, 30),
  reaktion: Object.hasOwn(M.REAKTIONER, p.get('modus')) ? p.get('modus') : 'breakdown'
});
// d: så mange af enzymerne er varigt denatureret
b.skad(heltal('d', [0, b.e], 0));

let graf = 't', sidstRoert = 't', koerer = !roligt, optaget = null;

/* ── Deling: indstillingerne ligger i adressen ─────────── */
const streng = () => `#modus=${b.reaktion}&t=${b.t}&e=${b.e}&s=${b.s}` + (b.varigt() ? `&d=${b.varigt()}` : '');
let gemt = streng(), gemUr = 0;
function gem(){
  const h = streng();
  if (h === gemt) return;
  gemt = h;
  clearTimeout(gemUr);
  gemUr = setTimeout(() => history.replaceState(null, '', gemt), 400);
}

/* ── Tekst om det, der sker lige nu ────────────────────── */
const tabt = () => M.tabtForAltid(b.denaturerede(), b.e, b.t);
function forklaring(){
  const t = b.t, procent = M.procentAfHoejeste(t);
  if (tabt()) return `Enzymerne har været for varme. ${b.varigt()} af ${b.e} er denatureret og får ikke formen tilbage, selv om du køler ned. Hent friske enzymer, og prøv igen.`;
  if (M.andelUdfoldet(t) > 0.5) return 'De fleste enzymer bliver denatureret: formen ændres, så substratet ikke passer i det aktive sted.';
  if (sidstRoert !== 't' && b.virker()){
    const nu = M.hastighed(t, b.virker(), b.s, b.reaktion);
    if (sidstRoert === 's') return M.hastighed(t, b.virker(), 2 * b.s, b.reaktion) / nu < 1.45
      ? 'Mange af enzymerne er allerede i gang. Derfor hjælper ekstra substrat mindre og mindre.'
      : 'Mange enzymer venter på substrat. Med mere substrat støder de oftere sammen, og hastigheden stiger.';
    return M.hastighed(t, 2 * b.virker(), b.s, b.reaktion) / nu < 1.65
      ? 'Enzymerne må dele substratet. Dobbelt så mange enzymer giver derfor ikke dobbelt så mange reaktioner.'
      : 'Flere enzymer giver flere reaktioner på samme tid. Hastigheden stiger næsten i takt med antallet.';
  }
  if (procent >= 90) return 'Tæt på optimum: her går reaktionen hurtigst.';
  if (t > M.OPTIMUM) return 'Over optimum: flere og flere enzymer mister formen, og reaktionen går langsommere.';
  if (t < 25) return 'Koldt: molekylerne støder sjældent sammen, og reaktionen går langsomt. Enzymet tager ikke skade.';
  return 'Når det bliver varmere, støder molekylerne oftere og hårdere sammen. Reaktionen går hurtigere.';
}

/* ── Tal og graf ───────────────────────────────────────── */
const saet = (id, tekst) => { if (el(id).textContent !== tekst) el(id).textContent = tekst; };
const paent = v => v < 10 ? (Math.round(v * 10) / 10).toString().replace('.', ',') : String(Math.round(v));
function visTal(){
  const model = M.hastighed(b.t, b.virker(), b.s, b.reaktion), m = b.maaling();
  const enheder = { t: b.t + ' °C', e: String(b.e), s: String(b.s) };
  for (const n of NAVNE){
    el('skyder-' + n).value = b[n];
    el('skyder-' + n).setAttribute('aria-valuetext', enheder[n] + `, ${paent(model)} reaktioner i minuttet`);
    saet('tal-' + n, enheder[n]);
  }
  saet('maalt', m.klar ? paent(m.prMin) : koerer ? 'tæller …' : '–');
  saet('model', paent(model));
  saet('virker', `${b.virker()} af ${b.e}`);
  saet('optaget', b.virker() && optaget !== null ? Math.round(100 * optaget) + ' %' : '–');
  saet('forklaring', forklaring());
  el('friske').classList.toggle('vigtig', tabt() > 0);
  tegnGraf(el('graf'), graf, { t: b.t, e: b.e, s: b.s, reaktion: b.reaktion, model,
    maalt: m.klar ? m.prMin : null, tabt: tabt() > 0 });
  gem();
}
// skærmlæseren får ét samlet resultat, når der har været ro et øjeblik
let srUr = 0;
function sig(){
  clearTimeout(srUr);
  srUr = setTimeout(() => {
    el('sr').textContent = `${M.REAKTIONER[b.reaktion].navn} ved ${b.t} grader. ${b.virker()} af ${b.e} enzymer virker. ` +
      `Cirka ${paent(M.hastighed(b.t, b.virker(), b.s, b.reaktion))} reaktioner i minuttet. ${forklaring()}`;
  }, 2600);
}

/* ── Figur ─────────────────────────────────────────────── */
let skala = 1;
function tilpas(){
  const B = laerred.clientWidth, H = laerred.clientHeight;
  if (!B || !H) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  laerred.width = Math.round(B * dpr); laerred.height = Math.round(H * dpr);
  b.form(B / H);
  skala = laerred.width / b.b;
  tegn(ctx, b, skala);
}
function noegle(){
  const ned = b.reaktion === 'breakdown';
  const dele = [['enzym-ledig', 'ledigt enzym'], ['enzym-igang', 'enzym i gang'], ['enzym-udfoldet', 'uden form lige nu'], ['enzym-varig', 'ødelagt for altid'],
    [ned ? 'substrat-par' : 'substrat', 'substrat'], [ned ? 'produkt' : 'produkt-par', 'produkt']];
  el('noegle').replaceChildren(...dele.map(([hvad, navn]) => {
    const s = document.createElement('span'), c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true'); ikon(c, hvad);
    s.append(c, navn);
    return s;
  }));
  saet('reaktion-tekst', ned ? 'Et substrat deles i to produkter.' : 'To substrater samles til ét produkt.');
}

/* ── Tidens gang: faste skridt, uanset skærmens frekvens ── */
const TRIN = 1 / 60;
let sidste = null, rest = 0, sidstVist = 0;
function loekke(nu){
  if (!koerer){ sidste = null; return; }
  if (sidste !== null){
    rest = Math.min(0.25, rest + (nu - sidste) / 1000);
    while (rest >= TRIN){
      b.skridt(TRIN); rest -= TRIN;
      const v = b.virker(), andel = v ? b.iGang() / v : 0;
      optaget = optaget === null ? andel : optaget + (andel - optaget) * TRIN / 2;
    }
  }
  sidste = nu;
  tegn(ctx, b, skala);
  if (nu - sidstVist > 250){ sidstVist = nu; visTal(); }
  requestAnimationFrame(loekke);
}
function koer(til){
  koerer = til;
  saet('pause', til ? 'Pause' : 'Start');
  if (til){ sidste = null; requestAnimationFrame(loekke); }
  visTal();
}
function aendret(){
  // står figuren stille, sker varmens virkning med det samme
  if (!koerer) b.varme(Infinity);
  tegn(ctx, b, skala);
  visTal();
  sig();
}

/* ── Betjening ─────────────────────────────────────────── */
function visGraf(n){
  graf = n;
  document.querySelectorAll('[data-graf]').forEach(k => k.setAttribute('aria-pressed', String(k.dataset.graf === n)));
}
const saetVaerdi = { t: v => b.saetTemp(v), e: v => b.saetEnzymer(v), s: v => b.saetSubstrat(v) };
for (const n of NAVNE) el('skyder-' + n).addEventListener('input', e => {
  saetVaerdi[n](Number(e.target.value));
  sidstRoert = n;
  visGraf(n);          // grafen følger den skyder, eleven bruger
  aendret();
});
document.querySelectorAll('[data-graf]').forEach(k => k.addEventListener('click', () => { visGraf(k.dataset.graf); visTal(); }));
function visModus(){
  document.querySelectorAll('[data-modus]').forEach(k => k.setAttribute('aria-pressed', String(k.dataset.modus === b.reaktion)));
  noegle();
}
document.querySelectorAll('[data-modus]').forEach(k => k.addEventListener('click', () => {
  if (k.dataset.modus === b.reaktion) return;
  b.saetReaktion(k.dataset.modus);
  optaget = null;
  visModus(); aendret();
}));
el('friske').addEventListener('click', () => { b.nyeEnzymer(); optaget = null; sidstRoert = 't'; aendret(); });
el('pause').addEventListener('click', () => koer(!koerer));
el('nulstil').addEventListener('click', () => {
  Object.assign(b, { t: 37, e: 10, s: 30, reaktion: 'breakdown' });
  b.nyeEnzymer();
  optaget = null; sidstRoert = 't';
  visGraf('t'); visModus(); aendret();
});

/* ── Projektor og indlejring ───────────────────────────── */
function projektor(til){
  document.body.classList.toggle('fokus', til);
  el('projektor').setAttribute('aria-pressed', String(til));
}
el('projektor').addEventListener('click', () => projektor(!document.body.classList.contains('fokus')));
let indlejret = true;
try { indlejret = window.top !== window.self; } catch { /* fremmed side omkring os */ }
if (indlejret) document.body.classList.add('indlejret');
if (indlejret || /mode=teach|projektor=1/.test(location.search)) projektor(true);

visModus();
new ResizeObserver(tilpas).observe(laerred);
new ResizeObserver(visTal).observe(el('graf'));
tilpas();
b.varme(Infinity);     // siden åbner med enzymer, der allerede har den rigtige temperatur
koer(koerer);
