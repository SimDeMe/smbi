// Niveauvalg og adresse. Niveau, del og valg står efter # i adressen, så en
// lærer kan linke direkte til fx #niveau=c&r=op, #niveau=c&del=ph
// #niveau=c&del=brug&o=maelk eller #niveau=b&del=konc, #niveau=b&del=virk
// eller #niveau=b&del=forsoeg&ovelse=bromelin.
import { startForloeb } from './reaktion.js';
import { startForhold } from './forhold.js';
import { startForholdB } from './forhold-b.js';
import { startKoncentration } from './koncentration.js';
import { startHaemning } from './haemning.js';
import { startVirkemaade } from './virkemaade.js';
import { startForsoeg } from './forsoeg.js';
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
const forholdB = startForholdB();
const koncentration = startKoncentration();
const haemning = startHaemning();
const virkemaade = startVirkemaade();
const forsoeg = startForsoeg(ovelse => husk('ovelse', ovelse === 'amylase' ? null : ovelse));
const brug = startAnvendelse(opgave => husk('o', opgave === 'broed' ? null : opgave));
const quiz = startQuiz();

// de faner, hvert niveau har. A er ikke bygget endnu.
const DELE = {
  c: ['reaktion', 'temp', 'ph', 'brug', 'quiz'],
  b: ['temp', 'ph', 'konc', 'haem', 'virk', 'forsoeg', 'quiz']
};

function visNiveau(){
  const p = laes();
  const niveau = Object.hasOwn(DELE, p.get('niveau')) ? p.get('niveau') : null;
  let valgt = p.get('del');
  // ældre links havde temperatur og pH i samme fane: del=forhold&f=ph
  if (valgt === 'forhold') valgt = p.get('f') === 'ph' ? 'ph' : 'temp';
  const del = !niveau ? null : DELE[niveau].includes(valgt) ? valgt : DELE[niveau][0];
  const faktor = del === 'temp' || del === 'ph';
  const c = niveau === 'c';
  el('vaelg').hidden = niveau !== null;
  el('c-niveau').hidden = del !== 'reaktion';
  el('c-forhold').hidden = !(c && faktor);
  el('b-forhold').hidden = !(niveau === 'b' && faktor);
  el('b-konc').hidden = del !== 'konc';
  el('b-haem').hidden = del !== 'haem';
  el('b-virk').hidden = del !== 'virk';
  el('b-forsoeg').hidden = del !== 'forsoeg';
  el('c-brug').hidden = del !== 'brug';
  el('quiz').hidden = del !== 'quiz';
  el('btn-niveau').hidden = !niveau;
  if (niveau) el('btn-niveau').textContent = niveau.toUpperCase() + '-niveau · skift';
  el('delvalg').hidden = !niveau;
  el('reaktionsvalg').hidden = del !== 'reaktion';
  document.querySelectorAll('[data-del]').forEach(b => {
    b.hidden = !!niveau && !DELE[niveau].includes(b.dataset.del);
    b.setAttribute('aria-pressed', b.dataset.del === del ? 'true' : 'false');
  });
  if (del === 'reaktion') forloeb.saetReaktion(p.get('r') === 'op' ? 'op' : 'ned');
  else forloeb.stop();
  if (c && faktor) forhold.vis(del);
  else forhold.skjul();
  if (niveau === 'b' && faktor) forholdB.vis(del);
  else forholdB.skjul();
  if (del === 'konc') koncentration.vis();
  else koncentration.skjul();
  if (del === 'haem') haemning.vis();
  else haemning.skjul();
  if (del === 'virk') virkemaade.vis();
  else virkemaade.skjul();
  if (del === 'forsoeg') forsoeg.vis(p.get('ovelse'));
  else forsoeg.skjul();
  if (del === 'quiz') quiz.vis(niveau);
  if (del === 'brug') brug.vis(p.get('o'));
  else brug.skjul();
}

document.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
  const p = laes();
  // den første fane på niveauet behøver ikke stå i adressen
  const foerste = (DELE[p.get('niveau')] || DELE.c)[0];
  if (b.dataset.del !== foerste) p.set('del', b.dataset.del); else p.delete('del');
  location.hash = p;
}));

document.querySelectorAll('[data-niveau]').forEach(b => b.addEventListener('click', () => {
  location.hash = 'niveau=' + b.dataset.niveau;
}));
el('btn-niveau').addEventListener('click', () => { location.hash = ''; });
window.addEventListener('hashchange', visNiveau);
visNiveau();
