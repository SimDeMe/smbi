// Niveauvalg, faner og valg af egenskab og forældre. Det hele står efter # i
// adressen, så en lærer kan linke direkte til fx #niveau=c&s=4 (fjerde trin
// af begreberne), #niveau=c&del=skema&e=farvesyn&m=Aa&f=aY eller
// #niveau=c&del=stamtavler&o=cf
import { EGENSKABER, genoHTML } from './model.js';
import { startForloeb } from './forloeb.js';
import { startSkema } from './skema.js';
import { startStamtavler } from './stamtavler.js';
import { startBegreber } from './begreber.js';

const el = id => document.getElementById(id);

// vist indlejret: uden sidens top og bund
if (window.top !== window.self){
  el('site-top').hidden = true;
  document.querySelector('.foot').hidden = true;
  document.body.dataset.indlejret = '1';
}

const laes = () => new URLSearchParams(location.hash.slice(1));

const kryds = { egenskab: 'blomst', mor: 'Aa', far: 'Aa' };
const forloeb = startForloeb(() => ({ ...kryds }));
const skema = startSkema(() => ({ ...kryds }));
// fanen med stamtavler: hvilken familie, der er valgt, står som o= i adressen
const stamtavler = startStamtavler(id => {
  const p = laes();
  if (id === TAVLE_START) p.delete('o'); else p.set('o', id);
  history.replaceState(null, '', '#' + p);
});
const TAVLE_START = stamtavler.hent();
// begreberne: trinnet står som s= (1-9) i adressen
const begreber = startBegreber({
  naarTrin(i){
    const p = laes();
    if (i === 0) p.delete('s'); else p.set('s', i + 1);
    history.replaceState(null, '', '#' + p);
  },
  // videre til nedarvningen med samme eksempel: albinisme
  videre(){ location.hash = 'niveau=c&del=forloeb&e=albinisme'; }
});
const DELE = ['begreber', 'forloeb', 'skema', 'stamtavler'];

/* Fanen: begreberne er den første. Ældre links til nedarvningen havde ingen
   del=, men en egenskab eller forældre (e=, m=, f=). */
function laesDel(p){
  if (DELE.includes(p.get('del'))) return p.get('del');
  return ['e', 'm', 'f'].some(n => p.has(n)) ? 'forloeb' : 'begreber';
}

function laesKryds(p){
  const egenskab = Object.hasOwn(EGENSKABER, p.get('e') || '') ? p.get('e') : 'blomst';
  const e = EGENSKABER[egenskab];
  const vaelg = (liste, v, start) => liste.includes(v) ? v : start;
  return { egenskab, mor: vaelg(e.mor, p.get('m'), e.start[0]), far: vaelg(e.far, p.get('f'), e.start[1]) };
}

function husk(){
  const p = laes(), e = EGENSKABER[kryds.egenskab];
  const saet = (navn, v, start) => v === start ? p.delete(navn) : p.set(navn, v);
  saet('e', kryds.egenskab, 'blomst');
  saet('m', kryds.mor, e.start[0]);
  saet('f', kryds.far, e.start[1]);
  history.replaceState(null, '', '#' + p);
}

/* knapperne for forældrenes genotyper og teksten om egenskaben */
function visKryds(){
  const e = EGENSKABER[kryds.egenskab];
  for (const p of ['mor', 'far']){
    const boks = el('valg-' + p);
    boks.querySelector('.hvem').textContent = p === 'mor' ? e.morNavn : e.farNavn;
    const seg = boks.querySelector('.seg');
    // knapperne genbruges, så tastaturets fokus bliver siddende
    if (seg.dataset.egenskab !== kryds.egenskab){
      seg.dataset.egenskab = kryds.egenskab;
      seg.textContent = '';
      e[p].forEach(g => {
        const b = seg.appendChild(document.createElement('button'));
        b.type = 'button';
        b.className = 'btn-mini geno';
        b.dataset.g = g;
        b.innerHTML = genoHTML(g, e.x);
        b.addEventListener('click', () => {
          if (kryds[p] === g) return;
          kryds[p] = g;
          husk();
          opdater();
        });
      });
    }
    seg.querySelectorAll('button').forEach(b =>
      b.setAttribute('aria-pressed', b.dataset.g === kryds[p] ? 'true' : 'false'));
  }
  el('om').innerHTML = e.om;
  document.querySelectorAll('[data-egenskab]').forEach(b => {
    if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', b.dataset.egenskab === kryds.egenskab ? 'true' : 'false');
  });
}

function opdater(){
  visKryds();
  forloeb.nulstil();
  skema.nulstil();
}

let vist = '';
function visNiveau(){
  const p = laes();
  const c = p.get('niveau') === 'c';       // B og A er ikke bygget endnu
  const del = c ? laesDel(p) : null;
  // stamtavlerne har egne familier: ingen forældre- og egenskabsvalg, og egen ordliste
  const stam = del === 'stamtavler';
  // begreberne fylder hele bredden: ingen forældrevalg eller ordliste
  const fuld = del === 'begreber';
  el('c-niveau').classList.toggle('fuld', fuld);
  el('del-begreber').hidden = !fuld;
  el('vaelg').hidden = c;
  el('c-niveau').hidden = !c;
  el('del-forloeb').hidden = del !== 'forloeb';
  el('del-skema').hidden = del !== 'skema';
  el('del-stamtavler').hidden = !stam;
  el('valg-foraeldre').hidden = stam || fuld;
  el('ord-kryds').hidden = stam || fuld;
  el('ord-stam').hidden = !stam;
  el('btn-niveau').hidden = !c;
  el('delvalg').hidden = !c;
  el('egenskabsvalg').hidden = !c || stam || fuld;
  document.querySelectorAll('[data-del]').forEach(b =>
    b.setAttribute('aria-pressed', b.dataset.del === del ? 'true' : 'false'));
  if (del !== 'forloeb') forloeb.stop();
  if (stam) stamtavler.vis(p.get('o'));
  if (fuld) begreber.vis(parseInt(p.get('s'), 10) - 1);

  const nyt = laesKryds(p), noegle = JSON.stringify(nyt);
  if (noegle !== vist){
    vist = noegle;
    Object.assign(kryds, nyt);
    opdater();
  }
}

document.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
  const p = laes();
  // del= skrives kun, når adressen ellers ville pege et andet sted hen: med
  // e=, m= eller f= og uden del= læses den som et ældre link til nedarvningen
  p.delete('del');
  if (laesDel(p) !== b.dataset.del) p.set('del', b.dataset.del);
  p.delete('o');
  p.delete('s');
  location.hash = p;
}));
document.querySelectorAll('button[data-egenskab]').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.egenskab === kryds.egenskab) return;
  const [mor, far] = EGENSKABER[b.dataset.egenskab].start;
  Object.assign(kryds, { egenskab: b.dataset.egenskab, mor, far });
  husk();
  opdater();
}));

document.querySelector('[data-niveau="c"]').addEventListener('click', () => {
  location.hash = 'niveau=c';
});
el('btn-niveau').addEventListener('click', () => { location.hash = ''; });
window.addEventListener('hashchange', () => { vist = JSON.stringify(kryds); visNiveau(); });
visNiveau();
