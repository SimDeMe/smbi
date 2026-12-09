// Fanen «Nedarvningen»: forældre → kønsceller → befrugtning → afkom.
// Hvilken ægcelle og sædcelle der mødes, trækkes der lod om, når man når til
// befrugtningen. Nyt afkom giver en ny lodtrækning.
import { figur, ny } from './figur.js';
import { EGENSKABER, faenotype, samlet, genoHTML } from './model.js';

const el = id => document.getElementById(id);
const NAVNE = ['Forældre', 'Kønsceller', 'Befrugtning', 'Afkom'];

function omAfkommet(egenskab, barn){
  const f = faenotype(egenskab, barn);
  if (egenskab === 'blomst'){
    return f.rec ? 'Uden et A bliver blomsterne hvide.'
      : f.baerer ? 'Blomsterne bliver lilla, for A er dominant. Planten kan give a videre.'
      : 'Blomsterne bliver lilla.';
  }
  if (egenskab === 'albinisme'){
    return f.rec ? 'Uden et A dannes der intet melanin: albinisme.'
      : f.baerer ? 'Barnet danner pigment, men er <strong>bærer</strong> af a.'
      : 'Barnet danner pigment.';
  }
  if (f.koen === 'dreng'){
    return f.rec ? 'Y giver en dreng. Hans eneste X har a, så han er rødgrøn farveblind.'
      : 'Y giver en dreng. Hans X har A, så han har normalt farvesyn.';
  }
  return f.rec ? 'En pige med a på begge X: rødgrøn farveblind.'
    : f.baerer ? 'En pige med normalt farvesyn, der er <strong>bærer</strong>.'
    : 'En pige med normalt farvesyn.';
}

function tekst(trin, s){
  const e = EGENSKABER[s.egenskab];
  const G = g => `<strong>${genoHTML(g, e.x)}</strong>`;
  if (trin === 0){
    return e.x
      ? 'Mor har to X-kromosomer, far har et X og et Y. Y har ikke genet for farvesyn.'
      : `${e.morNavn} er ${G(s.mor)}, og ${e.farNavn.toLowerCase()} er ${G(s.far)}: to alleler hver, én på hvert kromosom i parret.`;
  }
  if (trin === 1){
    // en sædcelle med Y får ingen allel af genet
    if (e.x) return 'Hver kønscelle får kun ét kromosom fra parret (Mendels 1. lov). Halvdelen af sædcellerne får X med en allel, resten Y uden.';
    const halvt = s.mor === 'Aa' || s.far === 'Aa' ? ' Fra en Aa får halvdelen A og halvdelen a.' : '';
    return `Hver kønscelle får kun det ene kromosom i parret, altså én allel (Mendels 1. lov).${halvt}`;
  }
  if (trin === 2){
    return s.egenskab === 'blomst'
      ? 'Et pollenkorn befrugter en ægcelle. Hvilke to det bliver, er rent held.'
      : 'En sædcelle befrugter en ægcelle. Hvilke to det bliver, er rent held.';
  }
  const aeg = s.mor[s.valg.mor], saed = s.far[s.valg.far], barn = samlet(aeg, saed);
  const paa = a => a === 'Y' ? 'Y' : genoHTML(a, e.x);
  return `${e.afkom} fik <strong>${paa(aeg)}</strong> fra mor og <strong>${paa(saed)}</strong> fra far. ${omAfkommet(s.egenskab, barn)}`;
}

export function startForloeb(kryds){
  const roligt = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const stor = figur(el('scene'), true);

  let valg = null, t = 0, maal = 0;
  let afspiller = false, ventetid = 0, sidste = null, billede = null;
  const tilstand = () => ({ ...kryds(), valg });
  let vistTekst = '';

  // de fire små trin, som også er knapper
  const smaa = NAVNE.map((navn, i) => {
    const li = el('trin').appendChild(document.createElement('li'));
    const knap = li.appendChild(document.createElement('button'));
    knap.type = 'button';
    const svg = ny(knap, 'svg', { viewBox: '10 30 630 268', 'aria-hidden': 'true' });
    knap.appendChild(document.createTextNode(navn));
    knap.addEventListener('click', () => { saetAfspil(false); gaaTil(i); });
    return { knap, tegn: figur(svg, false) };
  });

  function vis(){
    stor(t, tilstand());
    smaa.forEach((s, i) => {
      s.tegn(i, tilstand());
      if (i === maal) s.knap.setAttribute('aria-current', 'step');
      else s.knap.removeAttribute('aria-current');
    });
    const html = tekst(maal, tilstand());
    if (html !== vistTekst){ vistTekst = html; el('tekst').innerHTML = `<span>${html}</span>`; }
    el('btn-forrige').disabled = maal === 0;
    el('btn-naeste').textContent = maal === 3 ? EGENSKABER[kryds().egenskab].ny : 'Næste ›';
  }

  function gaaTil(i){
    if (i >= 2 && !valg){
      valg = { mor: Math.random() < 0.5 ? 0 : 1, far: Math.random() < 0.5 ? 0 : 1 };
    }
    maal = i;
    if (roligt) t = i;
    koer();
  }
  function forfra(){
    valg = null;
    t = maal = 0;
    koer();
  }
  const naeste = () => maal >= 3 ? forfra() : gaaTil(maal + 1);

  function saetAfspil(til){
    afspiller = til;
    ventetid = 0.6;
    el('btn-afspil').setAttribute('aria-pressed', til ? 'true' : 'false');
    el('btn-afspil').textContent = til ? 'Pause' : 'Afspil';
    if (til) koer();
  }

  function koer(){
    vis();
    if (billede === null){ sidste = null; billede = requestAnimationFrame(loekke); }
  }
  function loekke(nu){
    const dt = sidste === null ? 0 : Math.min(0.05, (nu - sidste) / 1000);
    sidste = nu;
    if (t !== maal){
      const skridt = dt / 1.1;                       // 1,1 s pr. trin
      t = Math.abs(maal - t) <= skridt ? maal : t + Math.sign(maal - t) * skridt;
      if (t === maal) ventetid = 2.4;
    } else if (afspiller){
      ventetid -= dt;
      if (ventetid <= 0){ ventetid = 2.4; naeste(); }
    }
    stor(t, tilstand());
    billede = (t !== maal || afspiller) ? requestAnimationFrame(loekke) : null;
  }

  el('btn-forrige').addEventListener('click', () => { saetAfspil(false); gaaTil(maal - 1); });
  el('btn-naeste').addEventListener('click', () => { saetAfspil(false); naeste(); });
  el('btn-afspil').addEventListener('click', () => saetAfspil(!afspiller));

  return {
    nulstil(){ saetAfspil(false); forfra(); },
    stop: () => saetAfspil(false)
  };
}
