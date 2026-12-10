// Niveauvalg og faner. De fem første faner er trin for trin, og den sjette er en
// quiz over dem alle (#niveau=c&del=quiz). Trinnet står efter # i adressen, så
// en lærer kan linke direkte til fx #niveau=c&s=4 (fjerde trin af begreberne)
// eller #niveau=c&del=stamtavler&s=3. «Prøv selv» i nedarvningen og
// krydsningsskemaet husker egenskab og forældre (e=, m=, f=),
// fx #niveau=c&del=skema&s=8&e=farvesyn&m=Aa&f=aY. Ældre links uden s= virker
// stadig: e=, m= og f= åbner «Prøv selv», o= en familie i stamtavlerne. I
// blodtyperne er m= og f= forældrenes genotyper i «Prøv selv», fx
// #niveau=c&del=blodtyper&s=10&m=AB&f=ii.
import { EGENSKABER } from './model.js';
import { startForloeb } from './forloeb.js';
import { startSkema } from './skema.js';
import { startStamtavler } from './stamtavler.js';
import { startBegreber } from './begreber.js';
import { startBlodtyper } from './blodtyper.js';
import { startQuiz } from './quiz.js';

const el = id => document.getElementById(id);

// vist indlejret: uden sidens top og bund
if (window.top !== window.self){
  el('site-top').hidden = true;
  document.querySelector('.foot').hidden = true;
  document.body.dataset.indlejret = '1';
}

const laes = () => new URLSearchParams(location.hash.slice(1));
const skriv = p => history.replaceState(null, '', '#' + p);
const DELE = ['begreber', 'forloeb', 'skema', 'stamtavler', 'blodtyper', 'quiz'];

/* trinnet står som s= (1, 2, ...); det første trin skrives ikke */
function skrivTrin(i){
  const p = laes();
  if (i === 0) p.delete('s'); else p.set('s', i + 1);
  // egenskab og forældre hører kun til «Prøv selv»
  for (const n of ['e', 'm', 'f', 'o']) p.delete(n);
  skriv(p);
}
/* «Prøv selv»: egenskab og forældre; startværdierne skrives ikke */
function skrivKryds({ egenskab, mor, far }){
  const p = laes(), e = EGENSKABER[egenskab];
  const saet = (navn, v, start) => v === start ? p.delete(navn) : p.set(navn, v);
  saet('e', egenskab, 'blomst');
  saet('m', mor, e.start[0]);
  saet('f', far, e.start[1]);
  skriv(p);
}
/* blodtypernes «Prøv selv»: forældrenes genotyper; startværdierne skrives ikke */
function skrivForaeldre({ mor, far }){
  const p = laes();
  if (mor === 'Ai') p.delete('m'); else p.set('m', mor);
  if (far === 'Bi') p.delete('f'); else p.set('f', far);
  skriv(p);
}
const tilFane = del => () => { location.hash = `niveau=c&del=${del}`; };

const begreber = startBegreber({ naarTrin: skrivTrin, videre: tilFane('forloeb') });
const forloeb = startForloeb({ skrivTrin, skrivKryds, videre: tilFane('skema') });
const skema = startSkema({ skrivTrin, skrivKryds, videre: tilFane('stamtavler') });
const stamtavler = startStamtavler({ skrivTrin, videre: tilFane('blodtyper') });
const blodtyper = startBlodtyper({ skrivTrin, skrivForaeldre, videre: { tekst: 'Quiz ›', gaa: tilFane('quiz') } });
const quiz = startQuiz();

/* Fanen: begreberne er den første. Ældre links til nedarvningen havde ingen
   del=, men en egenskab eller forældre (e=, m=, f=). */
function laesDel(p){
  if (DELE.includes(p.get('del'))) return p.get('del');
  return ['e', 'm', 'f'].some(n => p.has(n)) ? 'forloeb' : 'begreber';
}

function visNiveau(){
  const p = laes();
  const c = p.get('niveau') === 'c';       // B og A er ikke bygget endnu
  const del = c ? laesDel(p) : null;
  el('vaelg').hidden = c;
  el('c-niveau').hidden = !c;
  el('btn-niveau').hidden = !c;
  el('delvalg').hidden = !c;
  for (const d of DELE) el('del-' + d).hidden = del !== d;
  document.querySelectorAll('[data-del]').forEach(b =>
    b.setAttribute('aria-pressed', b.dataset.del === del ? 'true' : 'false'));
  if (del === 'begreber') begreber.vis(parseInt(p.get('s'), 10) - 1);
  if (del === 'forloeb') forloeb.vis(p);
  if (del === 'skema') skema.vis(p);
  if (del === 'stamtavler') stamtavler.vis(p);
  if (del === 'blodtyper') blodtyper.vis(p);
  if (del === 'quiz') quiz.vis('c');
}

// en fane starter ved det første trin; del= skrives kun, når det er nødvendigt
document.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
  if (b.getAttribute('aria-pressed') === 'true') return;
  location.hash = b.dataset.del === 'begreber' ? 'niveau=c' : `niveau=c&del=${b.dataset.del}`;
}));

document.querySelector('[data-niveau="c"]').addEventListener('click', () => {
  location.hash = 'niveau=c';
});
el('btn-niveau').addEventListener('click', () => { location.hash = ''; });
window.addEventListener('hashchange', visNiveau);
visNiveau();
