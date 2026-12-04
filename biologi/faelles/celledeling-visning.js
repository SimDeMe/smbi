/* ═══════════════════════════════════════════════════════════════
   celledeling-visning.js — betjening og aflæsning til celledeling.js

   Binder motoren til siden: forrige/næste trin (ingen automatisk
   afspilning), etiketter til/fra, SVG-eksport, fokustilstand, tastatur og
   tællingen (kromosomer, kromatider pr. kromosom, DNA-mængde).
   Elementerne findes via data-rolle="…" inde i roden.
   ═══════════════════════════════════════════════════════════════ */
import {opretAnimator, hentFil} from './celledeling.js';

const tal = v => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? String(r) : String(r).replace('.', ',');
};

/* Aflæsning ud fra en tælling (se celledeling.js → taelling). */
export function aflaes(t){
  const celler = t.celler;
  const krom = celler.map(c => c.kromosomer);
  const kromatider = celler.reduce((s, c) => s + c.kromatider, 0);
  const kromosomer = krom.reduce((s, v) => s + v, 0);
  const ens = krom.every(v => v === krom[0]);
  const flere = celler.length > 1;
  const kernetal = t.kerner.map(k => k.kromosomer);
  return {
    kromosomerTal: flere && ens ? krom[0] : kromosomer,
    kromosomerHvor: flere ? (ens ? 'i hver celle' : krom.join(' + '))
      : (kernetal.length > 1 && kernetal.every(v => v === kernetal[0]) ? `i cellen · ${kernetal[0]} i hver kerne` : 'i cellen'),
    kromatiderPr: kromosomer ? kromatider / kromosomer : 0,
    dna: celler[0].dna,
    dnaHvor: flere ? 'i hver celle' : 'i cellen',
    flere
  };
}

export function startVisning(motor, rod, {filnavn = 'celledeling'} = {}){
  const $ = r => rod.querySelector(`[data-rolle="${r}"]`);
  const {model, N} = motor;
  const svg = $('figur'), scene = $('scene');
  const btnForrige = $('forrige'), btnNaeste = $('naeste'), btnEtiketter = $('etiketter');
  const live = $('live'), beskrivelse = $('beskrivelse');
  let visEtiketter = true;
  // kroge, som opgaverne kobler sig på (se celledeling-opgaver.js)
  let krog = {skjulTal: () => false, skjulEtiketter: () => false, vedFase: () => {}};

  /* Tabellen over hele forløbet: værdier beregnes fra fasernes tilstande */
  const tabel = $('forloeb');
  const aflaesninger = model.faser.map((_, i) => aflaes(motor.taelling(i)));
  if (tabel){
    const hoved = model.faser.map((f, i) =>
      `<th scope="col"><button type="button" data-fase="${i}" aria-label="Gå til ${f.navn}" title="${f.navn}">${f.kort}</button></th>`).join('');
    const raekke = (navn, fn) => `<tr><th scope="row">${navn}</th>${aflaesninger.map((a, i) => `<td data-kol="${i}">${fn(a)}</td>`).join('')}</tr>`;
    tabel.innerHTML = `<thead><tr><th scope="col"><span class="sr">Fase</span></th>${hoved}</tr></thead><tbody>`
      + raekke('Kromosomer <small>pr. celle</small>', a => a.kromosomerTal)
      + raekke('Kromatider <small>pr. kromosom</small>', a => tal(a.kromatiderPr))
      + raekke('DNA <small>pr. celle</small>', a => tal(a.dna) + 'c')
      + `</tbody>`;
    tabel.addEventListener('click', e => {
      const b = e.target.closest('button[data-fase]');
      if (b) gaa(+b.dataset.fase);
    });
  }

  // større etiketter, når figuren vises lille (telefon)
  let etiketStr = 13.5;
  const maalStr = () => {
    const b = svg.getBoundingClientRect().width || model.bredde;
    etiketStr = b < 520 ? Math.min(17, 13.5 * 520 / b * 0.86) : 13.5;
  };
  maalStr();
  new ResizeObserver(() => { const f = etiketStr; maalStr(); if (f !== etiketStr) animator.tegnNu(); }).observe(svg);

  const vis = p => {
    const i = Math.round(p);
    scene.innerHTML = motor.scene(p, visEtiketter && !krog.skjulEtiketter(i), etiketStr);
    const a = aflaes(motor.taelling(p)), skjul = krog.skjulTal(i);
    $('v-krom').textContent = skjul ? '?' : a.kromosomerTal;
    $('h-krom').textContent = skjul ? 'løs opgaven' : a.kromosomerHvor;
    $('v-kromatid').textContent = skjul ? '?' : tal(a.kromatiderPr);
    $('v-dna').textContent = skjul ? '?' : tal(a.dna) + 'c';
    $('h-dna').textContent = skjul ? 'løs opgaven' : a.dnaHvor;
  };

  const udfyldTabel = () => tabel?.querySelectorAll('td[data-kol]').forEach(c => {
    c.dataset.vaerdi ??= c.textContent;
    c.textContent = krog.skjulTal(+c.dataset.kol) ? '?' : c.dataset.vaerdi;
  });

  let visteFase = -1;
  const visFasetekst = i => {
    if (i === visteFase) return;
    visteFase = i;
    const f = model.faser[i];
    $('fase-nr').textContent = `${i + 1} / ${N}`;
    $('fase-navn').textContent = f.navn;
    const kortNavn = $('fase-kort-navn');
    if (kortNavn) kortNavn.textContent = `${i + 1}/${N} · ${f.navn}`;
    $('fase-tekst').innerHTML = f.tekst;
    btnForrige.disabled = i === 0;
    btnNaeste.disabled = i === N - 1;
    beskrivelse.textContent = `${f.navn}. ${f.tekst.replace(/<[^>]+>/g, '')}`;
    if (tabel) tabel.querySelectorAll('[data-kol], [data-fase]').forEach(c => {
      const kol = +(c.dataset.kol ?? c.dataset.fase);
      c.classList.toggle('nu', kol === i);
      if (c.dataset.fase != null) c.setAttribute('aria-current', kol === i ? 'step' : 'false');
    });
    krog.vedFase(i);
  };

  const meld = i => {
    const a = aflaesninger[i];
    live.textContent = `Fase ${i + 1} af ${N}: ${model.faser[i].navn}. `;
    if (krog.skjulTal(i)) return;
    live.textContent += `Kromosomer: ${a.kromosomerTal} ${a.kromosomerHvor}. Kromatider pr. kromosom: ${tal(a.kromatiderPr)}. DNA: ${tal(a.dna)}c ${a.dnaHvor}.`;
  };

  const animator = opretAnimator({
    antal: N,
    tegn: p => { vis(p); visFasetekst(Math.round(animator?.maal ?? p)); },
    faerdig: i => { visFasetekst(i); meld(i); }
  });
  const gaa = i => { animator.gaaTil(i); visFasetekst(animator.maal); };

  btnForrige.addEventListener('click', () => gaa(animator.maal - 1));
  btnNaeste.addEventListener('click', () => gaa(animator.maal + 1));

  btnEtiketter.addEventListener('click', () => {
    visEtiketter = !visEtiketter;
    btnEtiketter.setAttribute('aria-pressed', visEtiketter ? 'true' : 'false');
    btnEtiketter.querySelector('.tekst').textContent = visEtiketter ? 'Etiketter til' : 'Etiketter fra';
    animator.tegnNu();
  });

  const tekstTilArk = i => {
    const a = aflaesninger[i];
    return `Kromosomer: ${a.kromosomerTal} ${a.kromosomerHvor} · Kromatider pr. kromosom: ${tal(a.kromatiderPr)} · DNA: ${tal(a.dna)}c ${a.dnaHvor}`;
  };
  $('eksport-fase')?.addEventListener('click', () => {
    const i = animator.maal;
    hentFil(`${filnavn}-${String(i + 1).padStart(2, '0')}-${model.faser[i].id}.svg`, motor.eksporterFase(i, visEtiketter));
  });
  $('eksport-alle')?.addEventListener('click', () => {
    hentFil(`${filnavn}-alle-faser.svg`, motor.eksporterAlle(visEtiketter, tekstTilArk));
  });

  const btnFokus = $('fokus');
  btnFokus?.addEventListener('click', () => {
    const til = document.body.dataset.fokus !== '1';
    document.body.dataset.fokus = til ? '1' : '0';
    btnFokus.setAttribute('aria-pressed', til ? 'true' : 'false');
  });

  /* Tastatur: pile og Home/End skifter trin, E slår etiketter til/fra.
     Ikke når fokus står i et felt, der selv bruger tasterne. */
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
    const m = e.target;
    const egenTast = m.matches?.('input, select, textarea, [contenteditable]');
    if (egenTast) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown'){ e.preventDefault(); gaa(animator.maal + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp'){ e.preventDefault(); gaa(animator.maal - 1); }
    else if (e.key === 'Home'){ e.preventDefault(); gaa(0); }
    else if (e.key === 'End'){ e.preventDefault(); gaa(N - 1); }
    else if (e.key === 'e' || e.key === 'E'){ btnEtiketter.click(); }
  });

  // start: læs evt. fase fra adressen (#fase=6)
  const start = Math.max(0, Math.min(N - 1, (+(location.hash.match(/fase=(\d+)/)?.[1] ?? 1)) - 1));
  animator.saet(start); visFasetekst(start); meld(start);
  const opdater = () => { udfyldTabel(); animator.tegnNu(); };
  const kobl = nye => { krog = {...krog, ...nye}; krog.vedFase(animator.maal); opdater(); };
  return {animator, motor, gaa, opdater, kobl};
}
