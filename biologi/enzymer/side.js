// Niveauvalg og adresse. Niveauet og reaktionstypen står efter # i adressen,
// så en lærer kan linke direkte til fx #niveau=c&r=op.
import { startForloeb } from './reaktion.js';

const el = id => document.getElementById(id);

// vist indlejret: uden sidens top og bund
if (window.top !== window.self){
  el('site-top').hidden = true;
  document.querySelector('.foot').hidden = true;
  document.body.dataset.indlejret = '1';
}

const laes = () => new URLSearchParams(location.hash.slice(1));

const forloeb = startForloeb(reaktion => {
  const p = laes();
  if (reaktion === 'op') p.set('r', 'op'); else p.delete('r');
  history.replaceState(null, '', '#' + p);
});

function visNiveau(){
  const p = laes();
  const c = p.get('niveau') === 'c';       // B og A er ikke bygget endnu
  el('vaelg').hidden = c;
  el('c-niveau').hidden = !c;
  el('btn-niveau').hidden = !c;
  el('reaktionsvalg').hidden = !c;
  if (c) forloeb.saetReaktion(p.get('r') === 'op' ? 'op' : 'ned');
  else forloeb.stop();
}

document.querySelector('[data-niveau="c"]').addEventListener('click', () => {
  location.hash = 'niveau=c';
});
el('btn-niveau').addEventListener('click', () => { location.hash = ''; });
window.addEventListener('hashchange', visNiveau);
visNiveau();
