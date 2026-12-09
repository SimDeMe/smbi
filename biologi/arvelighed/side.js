// Niveauvalg, faner og valg af egenskab og forældre. Det hele står efter # i
// adressen, så en lærer kan linke direkte til fx
// #niveau=c&del=skema&e=farvesyn&m=Aa&f=aY eller #niveau=c&del=stamtavler&o=cf
import { EGENSKABER, genoHTML } from './model.js';
import { startForloeb } from './forloeb.js';
import { startSkema } from './skema.js';
import { startStamtavler } from './stamtavler.js';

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
const DELE = ['forloeb', 'skema', 'stamtavler'];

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
  const del = !c ? null : DELE.includes(p.get('del')) ? p.get('del') : 'forloeb';
  // stamtavlerne har egne familier: ingen forældre- og egenskabsvalg, og egen ordliste
  const stam = del === 'stamtavler';
  el('vaelg').hidden = c;
  el('c-niveau').hidden = !c;
  el('del-forloeb').hidden = del !== 'forloeb';
  el('del-skema').hidden = del !== 'skema';
  el('del-stamtavler').hidden = !stam;
  el('valg-foraeldre').hidden = stam;
  el('ord-kryds').hidden = stam;
  el('ord-stam').hidden = !stam;
  el('btn-niveau').hidden = !c;
  el('delvalg').hidden = !c;
  el('egenskabsvalg').hidden = !c || stam;
  document.querySelectorAll('[data-del]').forEach(b =>
    b.setAttribute('aria-pressed', b.dataset.del === del ? 'true' : 'false'));
  if (del !== 'forloeb') forloeb.stop();
  if (stam) stamtavler.vis(p.get('o'));

  const nyt = laesKryds(p), noegle = JSON.stringify(nyt);
  if (noegle !== vist){
    vist = noegle;
    Object.assign(kryds, nyt);
    opdater();
  }
}

document.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
  const p = laes();
  if (b.dataset.del === 'forloeb') p.delete('del'); else p.set('del', b.dataset.del);
  p.delete('o');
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
