// Niveauvalg og adresse. Niveau, del og valg står efter # i adressen, så en
// lærer kan linke direkte til fx #niveau=c&r=op, #niveau=c&del=ph
// eller #niveau=c&del=brug&o=maelk.
import { startForloeb } from './reaktion.js';
import { startForhold } from './forhold.js';
import { startAnvendelse } from './anvendelse.js';
import { startQuiz } from './quiz.js';

const el = id => document.getElementById(id);

// vist indlejret: uden sidens top og bund
if (window.top !== window.self){
  el('site-top').hidden = true;
  document.querySelector('.foot').hidden = true;
  document.body.dataset.indlejret = '1';
}

const laes = () => new URLSearchParams(location.hash.slice(1));

function husk(navn, vaerdi){
  const p = laes();
  if (vaerdi) p.set(navn, vaerdi); else p.delete(navn);
  history.replaceState(null, '', '#' + p);
}

const forloeb = startForloeb(reaktion => husk('r', reaktion === 'op' ? 'op' : null));
const forhold = startForhold();
const brug = startAnvendelse(opgave => husk('o', opgave === 'broed' ? null : opgave));
startQuiz();

function visNiveau(){
  const p = laes();
  const c = p.get('niveau') === 'c';       // B og A er ikke bygget endnu
  let valgt = p.get('del');
  // ældre links havde temperatur og pH i samme fane: del=forhold&f=ph
  if (valgt === 'forhold') valgt = p.get('f') === 'ph' ? 'ph' : 'temp';
  const del = !c ? null : ['temp', 'ph', 'brug', 'quiz'].includes(valgt) ? valgt : 'reaktion';
  const faktor = del === 'temp' || del === 'ph';
  el('vaelg').hidden = c;
  el('c-niveau').hidden = del !== 'reaktion';
  el('c-forhold').hidden = !faktor;
  el('c-brug').hidden = del !== 'brug';
  el('c-quiz').hidden = del !== 'quiz';
  el('btn-niveau').hidden = !c;
  el('delvalg').hidden = !c;
  el('reaktionsvalg').hidden = del !== 'reaktion';
  document.querySelectorAll('[data-del]').forEach(b =>
    b.setAttribute('aria-pressed', b.dataset.del === del ? 'true' : 'false'));
  if (del === 'reaktion') forloeb.saetReaktion(p.get('r') === 'op' ? 'op' : 'ned');
  else forloeb.stop();
  if (faktor) forhold.vis(del);
  else forhold.skjul();
  if (del === 'brug') brug.vis(p.get('o'));
  else brug.skjul();
}

document.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
  const p = laes();
  if (b.dataset.del !== 'reaktion') p.set('del', b.dataset.del); else p.delete('del');
  location.hash = p;
}));

document.querySelector('[data-niveau="c"]').addEventListener('click', () => {
  location.hash = 'niveau=c';
});
el('btn-niveau').addEventListener('click', () => { location.hash = ''; });
window.addEventListener('hashchange', visNiveau);
visNiveau();
