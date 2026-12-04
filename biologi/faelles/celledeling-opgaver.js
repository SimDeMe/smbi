/* ═══════════════════════════════════════════════════════════════
   celledeling-opgaver.js — opgaver til celledelingsfiguren

   Undervejs: ét opgavekort i panelet ad gangen for den viste fase, enten
   «klik på strukturen i figuren» eller et valg mellem svar. Mens fasens
   opgaver er uløste, er tællingen skjult; under klikopgaver også
   etiketterne. Efter sidste fase: slutopgaver i en dialogboks.
   Intet gemmes — genindlæsning starter forfra.
   ═══════════════════════════════════════════════════════════════ */
import {geometri, spindelLinjer} from './celledeling.js';

const NAVNE = {kromosom: 'et kromosom', centromer: 'en centromer', centrosom: 'et centrosom',
  spindel: 'en spindeltråd', kerne: 'kernemembranen'};

/* ── Hvad ligger hvor i figuren? ─────────────────────────────── */
const tilStykke = (x, y, p, q) => {
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy);
};

/* Alle synlige strukturer: type, afstand fra et punkt (0 = ramt) og et
   punkt til markering og tastaturbetjening. */
function strukturer(model, T){
  const former = geometri(model, T), ud = [];
  const nyt = (type, punkt, d) => ud.push({type, punkt, d: (x, y) => Math.max(0, d(x, y))});
  const rund = (type, [px, py], r) => nyt(type, [px, py], (x, y) => Math.hypot(x - px, y - py) - r);
  for (const c of Object.values(T.centrosomer)) if (c.synlig > .5) rund('centrosom', [c.x, c.y], 8);
  for (const kr of model.kromosomer){
    const K = T.kromosomer[kr.id], A = K.kromatider.a, B = K.kromatider.b;
    if (K.samlet >= .999 && B.synlig > .001)
      rund('centromer', [(A.x + B.x) / 2, (A.y + B.y) / 2], Math.hypot(A.x - B.x, A.y - B.y) / 2 + 1.5);
    else for (const C of [A, B]) if (C.synlig > .001) rund('centromer', [C.x, C.y], 3);
    for (const s of ['a', 'b']){
      const f = former[kr.id + '.' + s];
      if (!f) continue;
      const pts = [...f.arme[0]].reverse().concat(f.arme[1].slice(1));
      nyt('kromosom', f.arme[1][Math.round((f.arme[1].length - 1) * .7)],
        (x, y) => Math.min(...pts.slice(1).map((q, i) => tilStykke(x, y, pts[i], q))) - f.bredde / 2 - 1);
    }
  }
  for (const k of Object.values(T.kerner)) if (k.synlig > .2)
    nyt('kerne', [k.x, k.y + k.r], (x, y) => Math.abs(Math.hypot(x - k.x, y - k.y) - k.r) - 2);
  for (const l of spindelLinjer(model, T, former)) if (l.o > .08)
    nyt('spindel', [(l.p[0] + l.q[0]) / 2, (l.p[1] + l.q[1]) / 2], (x, y) => tilStykke(x, y, l.p, l.q) - l.w / 2);
  return ud;
}

/* Hvad ramte eleven? {ok, type} — type er null, hvis der ikke er noget. */
function ramt(liste, x, y, rigtige, tol){
  const naer = liste.map(s => ({s, d: s.d(x, y)})).filter(o => o.d <= tol).sort((a, b) => a.d - b.d);
  const rigtig = naer.find(o => rigtige.includes(o.s.type));
  // centromeren er lille: den må gerne rammes lidt ved siden af
  if (rigtig?.s.type === 'centromer' && rigtig.d <= tol * .8) return {ok: true, type: 'centromer'};
  // det, der ligger øverst under markøren, vinder over tynde streger nedenunder
  const oeverst = ['centrosom', 'centromer', 'kromosom'].find(t => naer.some(o => o.d === 0 && o.s.type === t));
  if (oeverst) return {ok: rigtige.includes(oeverst), type: oeverst};
  if (rigtig) return {ok: true, type: rigtig.s.type};
  return {ok: false, type: naer.find(o => o.d <= tol / 2)?.s.type ?? null};
}

/* ── Opgaverne ───────────────────────────────────────────────── */
export function startOpgaver(visning, rod, {undervejs, slut}){
  const {motor, animator} = visning;
  const {model} = motor;
  const $ = r => rod.querySelector(`[data-rolle="${r}"]`);
  const svg = $('figur'), lag = $('markering'), boks = $('opgave'), knapTil = $('opgaver');
  const dialog = document.getElementById('slut');
  const loest = model.faser.map(f => (undervejs[f.id] || []).map(() => false));
  let til = true, fase = 0, nr = 0;

  const liste = i => undervejs[model.faser[i]?.id] || [];
  const aktiv = () => til ? liste(fase)[nr] : null;
  const klikAktiv = () => aktiv()?.type === 'klik' && !loest[fase][nr];

  const el = (tag, egenskaber = {}, ...boern) => {
    const e = Object.assign(document.createElement(tag), egenskaber);
    e.append(...boern);
    return e;
  };
  const knap = (tekst, klik, klasse = 'svarknap') => el('button', {type: 'button', className: klasse, textContent: tekst, onclick: klik});
  const meld = (felt, ok, tekst) => {
    felt.className = 'svar-melding ' + (ok ? 'rigtigt' : 'forkert');
    felt.textContent = (ok ? '✓ ' : '✗ ') + tekst;
  };

  /* ── Markeringer og tastaturpunkter i figuren ─────────────── */
  const ring = ([x, y], klasse) => `<circle class="${klasse}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10"/>`;
  const rydFigur = () => { lag.innerHTML = ''; svg.classList.remove('klikbar'); svg.setAttribute('role', 'img'); };
  const klargoerFigur = () => {
    rydFigur();
    if (!klikAktiv()) return;
    svg.classList.add('klikbar');
    svg.setAttribute('role', 'group');
    // usynlige, indtil de får tastaturfokus
    const alle = strukturer(model, motor.tilstand(fase));
    // spindeltrådene er mange — tre punkter, spredt ud, er nok
    const spindel = alle.filter(s => s.type === 'spindel');
    const udvalgte = [0, .4, .7].map(f => spindel[Math.floor(f * spindel.length)]).filter(Boolean);
    const punkter = alle.filter(s => s.type !== 'spindel').concat(udvalgte)
      .sort((a, b) => a.punkt[0] - b.punkt[0] || a.punkt[1] - b.punkt[1]);
    lag.innerHTML = punkter.map((s, i) =>
      `<circle class="tastpunkt" tabindex="0" role="button" aria-label="Punkt ${i + 1} af ${punkter.length} i figuren" data-type="${s.type}" cx="${s.punkt[0].toFixed(1)}" cy="${s.punkt[1].toFixed(1)}" r="9"/>`).join('');
  };

  const svarKlik = (resultat, punkt) => {
    const o = aktiv(), felt = boks.querySelector('.svar-melding');
    if (resultat.ok){
      faerdig(felt, o);
      lag.innerHTML = ring(punkt, 'fundet');
    } else {
      meld(felt, false, resultat.type ? `Det er ${NAVNE[resultat.type]}. Prøv igen.` : 'Der er ikke noget lige dér. Prøv igen.');
    }
  };

  const vaelgPunkt = c =>
    svarKlik({ok: aktiv().rigtige.includes(c.dataset.type), type: c.dataset.type}, [+c.getAttribute('cx'), +c.getAttribute('cy')]);
  svg.addEventListener('click', e => {
    if (!klikAktiv() || animator.position !== animator.maal) return;
    // skærmlæsere «klikker» på et punkt uden musekoordinater
    if (e.detail === 0 && e.target.classList.contains('tastpunkt')) return vaelgPunkt(e.target);
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const skala = svg.getScreenCTM().a || 1;
    const tol = Math.max(5, Math.min(13, 11 / skala));
    svarKlik(ramt(strukturer(model, motor.tilstand(fase)), p.x, p.y, aktiv().rigtige, tol), [p.x, p.y]);
  });
  lag.addEventListener('keydown', e => {
    if ((e.key !== 'Enter' && e.key !== ' ') || !klikAktiv()) return;
    e.preventDefault(); e.stopPropagation();
    vaelgPunkt(e.target);
  });

  /* ── Opgavekortet ─────────────────────────────────────────── */
  const faerdig = (felt, o) => {
    loest[fase][nr] = true;
    meld(felt, true, o.forklaring);
    svg.classList.remove('klikbar');
    boks.querySelectorAll('.svarknap').forEach(b => { b.disabled = true; });
    boks.querySelector('.klik-hjaelp')?.remove();
    const videre = boks.querySelector('.videre');
    if (nr < liste(fase).length - 1){
      videre.append(knap('Næste opgave', () => { nr++; tegnKort(); boks.querySelector('h3').focus(); }, 'btn-mini'));
    } else slutAfFase(videre);
    videre.querySelector('button')?.focus({preventScroll: true});
    // tællingen må vises, når alle fasens opgaver er løst (etiketterne straks)
    visning.opdater();
  };

  const slutAfFase = videre => {
    if (fase === model.faser.length - 1)
      videre.append(knap('Til slutopgaverne', startSlut, 'btn-mini'));
    else videre.append(el('span', {textContent: 'Tryk «Næste trin», når du er klar.'}));
  };

  const tegnKort = () => {
    rydFigur();
    const o = aktiv();
    boks.hidden = !o;
    if (!o) return;
    const erLoest = loest[fase][nr];
    const felt = el('p', {className: 'svar-melding'});
    felt.setAttribute('role', 'status');
    const videre = el('div', {className: 'videre'});
    boks.replaceChildren(
      el('h3', {tabIndex: -1, textContent: `Opgave ${nr + 1} af ${liste(fase).length}`}),
      el('p', {className: 'spm', textContent: o.spm}));
    if (o.type === 'valg'){
      boks.append(el('div', {className: 'svarvalg'}, ...o.svar.map((s, i) => {
        const b = knap(s, () => {
          if (i === o.rigtigt){ b.classList.add('valgt'); faerdig(felt, o); }
          else { b.disabled = true; meld(felt, false, o.hint); }
        });
        if (erLoest){ b.disabled = true; if (i === o.rigtigt) b.classList.add('valgt'); }
        return b;
      })));
    } else if (!erLoest){
      boks.append(el('p', {className: 'klik-hjaelp'}, 'Etiketterne er skjult, mens du leder. ', knap('Vis svaret', () => {
        const alle = strukturer(model, motor.tilstand(fase)).filter(s => s.type === o.rigtige[0]);
        faerdig(felt, o);
        lag.innerHTML = alle.slice(0, 8).map(s => ring(s.punkt, 'fundet')).join('');
      }, 'vis-svar')));
    }
    boks.append(felt, videre);
    if (erLoest){
      meld(felt, true, o.forklaring);
      if (nr < liste(fase).length - 1) videre.append(knap('Næste opgave', () => { nr++; tegnKort(); }, 'btn-mini'));
      else slutAfFase(videre);
    }
    klargoerFigur();
  };

  /* ── Slutopgaver ──────────────────────────────────────────── */
  let sNr = 0, foerste = 0;
  const indhold = dialog.querySelector('.slut-indhold');
  const startSlut = () => { sNr = 0; foerste = 0; tegnSlut(); dialog.showModal(); };

  const tegnSlut = () => {
    const o = slut[sNr];
    let fejlet = false;
    const felt = el('p', {className: 'svar-melding'});
    felt.setAttribute('role', 'status');
    const videre = el('div', {className: 'videre'});
    const klaret = () => {
      if (!fejlet) foerste++;
      meld(felt, true, o.forklaring);
      indhold.querySelectorAll('.svarknap').forEach(b => { b.disabled = true; });
      const b = knap(sNr < slut.length - 1 ? 'Næste spørgsmål' : 'Se resultatet', () => {
        sNr++;
        if (sNr < slut.length) tegnSlut(); else tegnResultat();
      }, 'knap hoved');
      videre.append(b);
      b.focus();
    };
    indhold.replaceChildren(
      el('p', {className: 'slut-nr mono', textContent: `Spørgsmål ${sNr + 1} af ${slut.length}`}),
      el('h3', {tabIndex: -1, textContent: o.spm}));
    if (o.billede){
      const i = model.faser.findIndex(f => f.id === o.billede);
      const fig = el('div', {className: 'slut-billede'});
      fig.innerHTML = `<svg viewBox="0 0 ${model.bredde} ${model.hoejde}" role="img" aria-label="${o.alt}">${motor.scene(i, false)}</svg>`;
      indhold.append(fig);
    }
    const valg = el('div', {className: 'svarvalg'});
    if (o.type === 'raekkefoelge'){
      let n = 0;
      valg.append(...o.vist.map(s => {
        const b = knap(s, () => {
          if (s === o.rigtig[n]){
            b.textContent = `${n + 1}. ${s}`; b.disabled = true; b.classList.add('valgt');
            felt.textContent = ''; felt.className = 'svar-melding';
            if (++n === o.rigtig.length) klaret();
          } else {
            fejlet = true;
            meld(felt, false, `${s} kommer ikke ${n ? 'som den næste' : 'først'}.`);
          }
        });
        return b;
      }));
    } else {
      valg.append(...o.svar.map((s, i) => {
        const b = knap(s, () => {
          if (i === o.rigtigt){ b.classList.add('valgt'); klaret(); }
          else { fejlet = true; b.disabled = true; meld(felt, false, o.hint); }
        });
        return b;
      }));
    }
    indhold.append(valg, felt, videre);
    if (dialog.open) indhold.querySelector('h3').focus();
  };

  const tegnResultat = () => {
    const h = el('h3', {tabIndex: -1, textContent: 'Færdig!'});
    indhold.replaceChildren(h,
      el('p', {textContent: `Du svarede rigtigt i første forsøg på ${foerste} af ${slut.length} spørgsmål.`}),
      el('div', {className: 'videre'},
        knap('Prøv igen', () => { sNr = 0; foerste = 0; tegnSlut(); }, 'btn-mini'),
        knap('Luk', () => dialog.close(), 'btn-mini')));
    h.focus();
  };
  dialog.querySelector('.luk').addEventListener('click', () => dialog.close());

  /* ── Kobling til figuren ──────────────────────────────────── */
  knapTil.hidden = false;
  knapTil.addEventListener('click', () => {
    til = !til;
    knapTil.setAttribute('aria-pressed', til ? 'true' : 'false');
    knapTil.querySelector('.tekst').textContent = til ? 'Opgaver til' : 'Opgaver fra';
    tegnKort();
    visning.opdater();
  });

  visning.kobl({
    skjulTal: i => til && loest[i].some(v => !v),
    skjulEtiketter: i => i === fase && klikAktiv(),
    vedFase: i => {
      fase = i;
      nr = Math.max(0, loest[i].indexOf(false));
      tegnKort();
    }
  });
}
