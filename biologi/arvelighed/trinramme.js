// Fælles ramme for fanerne Nedarvningen, Krydsningsskema og Stamtavler, i samme
// form som Begreberne: figuren til venstre, en kort tekst med titel til højre og
// trinlinjen med Forrige og Næste i bunden. Opgaverne står som trin undervejs;
// de har et andet mærke i trinlinjen og får ✓, når de er løst.
//
// Fanen tegner selv figuren og indholdet i sidefeltet: ved hvert trinskift (og
// når eleven gør noget) kalder den tekst(), kontrol() og svar().

const el = id => document.getElementById(id);

export function trinramme(rod, { navn, trin, naarTrin, videre }){
  const SIDST = trin.length - 1;
  const figur = rod.querySelector('.tr-figur');

  // sidefeltet
  const side = document.createElement('div');
  side.className = 'bg-side';
  side.innerHTML = '<p class="bg-nr"></p><h2 class="bg-titel"></h2>' +
    '<div class="bg-tekst" aria-live="polite"></div><div class="tr-kontrol"></div>' +
    '<p class="tr-svar" aria-live="polite"></p><div class="tr-ekstra"></div>';
  const felt = document.createElement('div');
  felt.className = 'bg-felt';
  felt.append(figur, side);

  // trinlinjen
  const nav = document.createElement('nav');
  nav.className = 'bg-nav';
  nav.setAttribute('aria-label', `${navn} trin for trin`);
  nav.innerHTML = '<button type="button" class="btn-mini">‹ Forrige</button><ol class="bg-trin"></ol>' +
    '<button type="button" class="btn-mini stor">Næste ›</button>';
  rod.append(felt, nav);
  const [forrige, naesteKnap] = nav.querySelectorAll(':scope > button');
  const q = s => side.querySelector(s);

  const loest = new Set(), set = new Set();
  const knapper = trin.map((t, i) => {
    const li = nav.querySelector('ol').appendChild(document.createElement('li'));
    const b = li.appendChild(document.createElement('button'));
    b.type = 'button';
    if (t.opgave) b.classList.add('opg');
    b.innerHTML = `<span class="nr">${i + 1}</span><span class="navn">${t.kort}</span>`;
    b.addEventListener('click', () => gaaTil(i));
    return b;
  });

  let nu = -1;

  function maerk(){
    knapper.forEach((b, j) => {
      if (j === nu) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('set', set.has(j));
      b.classList.toggle('loest', loest.has(j));
      const t = trin[j];
      b.setAttribute('aria-label', `${j + 1}. ${t.opgave ? 'Opgave: ' : ''}${t.titel}${loest.has(j) ? ', løst' : ''}`);
    });
    const t = trin[nu];
    q('.bg-nr').textContent = `${nu + 1} af ${trin.length}` + (t.opgave ? ' · opgave' : '');
    q('.bg-nr').classList.toggle('opg', !!t.opgave);
    q('.bg-titel').textContent = t.titel;
    forrige.disabled = nu === 0;
    if (nu === SIDST){
      naesteKnap.textContent = videre ? videre.tekst : 'Næste ›';
      naesteKnap.disabled = !videre;
    } else {
      naesteKnap.textContent = 'Næste ›';
      naesteKnap.disabled = false;
    }
  }

  function skift(i, fraEleven){
    const n = Math.max(0, Math.min(SIDST, i));
    if (n === nu) return false;
    nu = n;
    set.add(n);
    q('.tr-svar').innerHTML = '';
    q('.tr-svar').className = 'tr-svar';
    q('.tr-ekstra').innerHTML = '';
    q('.tr-kontrol').textContent = '';
    maerk();
    rod.dataset.trin = n;
    if (fraEleven) naarTrin(n);
    return true;
  }
  let vedSkift = () => {};
  function gaaTil(i){ if (skift(i, true)) vedSkift(nu); }

  forrige.addEventListener('click', () => gaaTil(nu - 1));
  naesteKnap.addEventListener('click', () => nu === SIDST ? videre && videre.gaa() : gaaTil(nu + 1));
  // piletasterne bladrer, når fokus er i fanen, men ikke i en gruppe, der selv bruger dem
  rod.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    if (e.target.closest('[role="radiogroup"], [role="radio"], input, textarea, select')) return;
    if (e.key === 'ArrowRight' && nu < SIDST){ e.preventDefault(); gaaTil(nu + 1); }
    if (e.key === 'ArrowLeft' && nu > 0){ e.preventDefault(); gaaTil(nu - 1); }
  });

  return {
    get trin(){ return nu; },
    /* fanen fortæller, hvad der skal ske ved et trinskift */
    vedSkift(f){ vedSkift = f; },
    gaaTil,
    /* fra adressen: skift uden at skrive tilbage i den */
    vis(i){ if (skift(i, false)) vedSkift(nu); },
    tekst(html){
      const t = q('.bg-tekst');
      if (t.innerHTML !== html) t.innerHTML = html;
    },
    /* kontrolfeltet tømmes og gives til fanen, der fylder det */
    kontrol(){
      const k = q('.tr-kontrol');
      const fokus = k.contains(document.activeElement) ? [...k.querySelectorAll('button')].indexOf(document.activeElement) : -1;
      k.textContent = '';
      return {
        boks: k,
        /* sæt fokus tilbage på samme plads, når knapperne er tegnet igen */
        faerdig(){
          if (fokus < 0) return;
          const alle = k.querySelectorAll('button:not(:disabled)');
          if (alle.length) alle[Math.min(fokus, alle.length - 1)].focus();
        }
      };
    },
    /* svaret på en opgave: ok = true (rigtigt), false (forkert) eller undefined */
    svar(html, ok){
      const s = q('.tr-svar');
      s.className = 'tr-svar' + (ok === true ? ' ja' : ok === false ? ' nej' : '');
      s.innerHTML = html ? `<span>${html}</span>` : '';
    },
    ekstra: () => q('.tr-ekstra'),
    /* opgaven er løst: knapperne forsvinder ofte, så fokus flyttes til Næste */
    loes(i = nu){
      loest.add(i);
      maerk();
      if (!side.contains(document.activeElement)) return;
      setTimeout(() => {
        if (!document.activeElement || document.activeElement === document.body) naesteKnap.focus();
      });
    },
    erLoest: (i = nu) => loest.has(i)
  };
}

/* små hjælpere til kontrolfeltet */
export function knap(boks, html, { klasse = 'btn-mini', label, presset, nej, klik } = {}){
  const b = boks.appendChild(document.createElement('button'));
  b.type = 'button';
  b.className = klasse;
  b.innerHTML = html;
  if (label) b.setAttribute('aria-label', label);
  if (presset !== undefined) b.setAttribute('aria-pressed', presset ? 'true' : 'false');
  if (nej) b.dataset.nej = '1';
  if (klik) b.addEventListener('click', klik);
  return b;
}

/* en række med en overskrift og knapper (fx «Mor» og genotyperne) */
export function raekke(boks, navn, klasse = ''){
  const r = boks.appendChild(document.createElement('div'));
  r.className = 'tr-raekke ' + klasse;
  if (navn){
    const n = r.appendChild(document.createElement('span'));
    n.className = 'hvem';
    n.textContent = navn;
  }
  const seg = r.appendChild(document.createElement('div'));
  seg.className = 'seg';
  seg.setAttribute('role', 'group');
  if (navn) seg.setAttribute('aria-label', navn);
  return seg;
}

export { el };
