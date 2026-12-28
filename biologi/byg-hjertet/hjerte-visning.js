// Kobler 3D-hjertet (hjerte-3d.js) på Byg-motorens hjertefigur uden at ændre motoren.
//
// 3D-billedet ligger på et lærred bag figurens SVG. Fagordene, pladserne og blodlegemet er
// stadig motorens; her flyttes kun det, de peger på: hvert punkt i fig-hjertet.js, der har
// `rum: [x, y, z]`, projiceres til figuren i den aktuelle vinkel. Delene er blege, til ordet
// sidder, og får så blodets farve. På rejsen åbner og lukker klapperne, som hjertet slår.
//
// Uden WebGL, eller hvis modellen ikke kan hentes, bliver SVG-tegningen stående som reserve.
import { stroemPil, F } from './tegning.js';

const NS = 'http://www.w3.org/2000/svg';
const START = { drej: .17, vip: .06 }, MAKS = { drej: .75, op: .45, ned: -.2 };
const roligt = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const mellem = (a, b, v) => Math.max(a, Math.min(b, v));
const roed = new Set(['aorta', 'lungevener', 'venstreForkammer', 'venstreKammer']);

function kanWebGL() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (e) { return false; }
}

/** Punkter med fast antal langs en blød kurve gennem `rum` (Catmull-Rom), ca. 3 figurenheder imellem. */
function kurve(rum) {
  const n = rum.length, ud = [];
  const at = (i) => rum[mellem(0, n - 1, i)];
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const m = Math.max(1, Math.ceil(Math.hypot(...b.map((v, k) => c[k] - v)) / 3));
    for (let j = 0; j < m; j++) {
      const t = j / m;
      ud.push(b.map((v, k) => .5 * (2 * v + (c[k] - a[k]) * t + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * t * t + (3 * v - a[k] - 3 * c[k] + d[k]) * t ** 3)));
    }
  }
  ud.push(rum[n - 1]);
  return ud;
}

export async function tilfoejHjerte3D() {
  const svg = document.getElementById('figur'), ramme = svg.parentElement;
  const motor = () => window.bygFiguren.aktiv();
  const fig = window.bygFiguren.FIGURER.find((f) => f.id === 'hjerte');
  const paaHjertet = () => motor()?.fig === fig;
  if (!kanWebGL()) return;

  const venter = document.createElement('p');
  venter.className = 'hjerte-venter'; venter.setAttribute('role', 'status'); venter.textContent = 'Henter hjertet i 3D …';
  ramme.append(venter);
  const visVenter = () => { const v = paaHjertet(); venter.hidden = !v; svg.classList.toggle('hjerte-venter-svg', v); };
  const foreloebig = new MutationObserver(visVenter);
  foreloebig.observe(svg, { childList: true });
  visVenter();

  let h;
  try { h = await (await import('./hjerte-3d.js')).skabHjerte(); }
  catch (e) { console.warn('3D er ikke tilgængelig; hjertet vises som tegning.', e); }
  foreloebig.disconnect(); venter.remove(); svg.classList.remove('hjerte-venter-svg');
  if (!h) return;

  // ── Lærred og knapper ──
  const laerred = h.laerred;
  laerred.className = 'hjerte-laerred'; laerred.setAttribute('aria-hidden', 'true');
  ramme.prepend(laerred);
  const knapper = document.createElement('div');
  knapper.className = 'hjerte-vinkler'; knapper.setAttribute('role', 'group'); knapper.setAttribute('aria-label', 'Drej hjertet');
  knapper.innerHTML = '<span>Træk for at dreje</span><button type="button" data-drej="-.2" aria-label="Drej hjertet mod venstre">←</button>'
    + '<button type="button" data-drej=".2" aria-label="Drej hjertet mod højre">→</button><button type="button" data-drej="0">Nulstil</button>';
  ramme.append(knapper);

  // ── Figurens punkter: gem tegningens egne, og regn 3D-punkterne ud for hver vinkel ──
  const rejseD = fig.lag.find((l) => l.rejse).rejse;
  const org = {
    maal: fig.pladser.map((p) => p.maal), knuder: Object.fromEntries(Object.entries(rejseD.knuder).map(([k, v]) => [k, [v.x, v.y]])),
    klap: rejseD.veje.map((v) => v.klap),
  };
  const kurver = rejseD.veje.map((v) => (v.rum ? kurve(v.rum) : null));
  function projicer() {
    for (const p of fig.pladser) p.maal = h.projicer(p.rum);
    for (const k of Object.values(rejseD.knuder)) [k.x, k.y] = h.projicer(k.rum);
    rejseD.veje.forEach((v, i) => {
      if (kurver[i]) v.pkt = kurver[i].map(h.projicer);
      if (v.klapRum) v.klap = h.projicer(v.klapRum);
    });
    samordn();
  }
  /** Rejser, der allerede er lavet, har deres egne kopier af vejene. */
  function samordn() {
    const m = window.bygFiguren.motorer()[fig.id];
    for (const r of m.rejser.values()) for (const v of r.veje) {
      if (v.omvendt) { v.pkt = null; v.klap = v.omvendt.klap; continue; }
      const d = rejseD.veje.find((q) => q.fra === v.fra && q.valg === v.valg && q.til === v.til);
      v.pkt = d.pkt; v.klap = d.klap;
    }
  }
  function tilTegning() {                        // WebGL gik tabt: tilbage til SVG
    aktivt = false;
    fig.pladser.forEach((p, i) => { p.maal = org.maal[i]; });
    for (const [k, [x, y]] of Object.entries(org.knuder)) Object.assign(rejseD.knuder[k], { x, y });
    rejseD.veje.forEach((v, i) => { delete v.pkt; v.klap = org.klap[i]; });
    samordn();
    observatoer.disconnect(); laerred.remove(); knapper.remove(); svg.classList.remove('hjerte-i-3d');
    delete svg.dataset.hjerte3d;
    motor().tegnFigur();
  }

  // ── Pile og små tekster (følger med rundt) ──
  function overlaeg(m) {
    let g = svg.querySelector('.hjerte-pile');
    if (!g) {
      g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'hjerte-pile'); g.setAttribute('pointer-events', 'none');
      const dele = svg.querySelector('.dele');
      if (dele) dele.after(g); else svg.prepend(g);
    }
    let ud = '';
    for (const { ord, fra, til, fraVinkel = -9 } of fig.rum.pile) {
      if (!m.synlig(m.ordLag[ord]) || h.tilstand.drej < fraVinkel) continue;
      const a = h.projicer(fra), b = h.projicer(til);
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 9) continue;           // peger næsten mod beskueren
      ud += stroemPil(b[0], b[1], (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI);
    }
    for (const { ord, ved, linjer, anker = 'start' } of fig.rum.tekster) {
      if (!m.synlig(m.ordLag[ord])) continue;
      const [x, y] = h.projicer(ved), farve = m.loest.has(ord) ? (roed.has(ord) ? F.iltrigMoerk : F.iltfattigMoerk) : '#5F574F';
      ud += `<text class="hjerte-tekst" text-anchor="${anker}" fill="${farve}">${linjer.map((l, i) => `<tspan x="${x.toFixed(1)}" y="${(y + i * 16).toFixed(1)}">${l}</tspan>`).join('')}</text>`;
    }
    g.innerHTML = ud;
  }

  // ── Tegning ──
  let aktivt = true, ventende = 0, over = null;
  const vist = {}, fase = { nu: 0, maal: 0 };    // vist: ord → farvegrad; fase: 0 fyldning, 1 pumpeslag
  const tegnSnart = () => { if (!ventende && aktivt) ventende = requestAnimationFrame(trin); };
  let sidst = 0;
  function trin(t) {
    ventende = 0;
    if (!aktivt || !paaHjertet()) { sidst = 0; return; }
    const dt = sidst ? Math.min(60, t - sidst) : 16; sidst = t;
    const m = motor(), brat = roligt();
    let mere = false;
    for (const ord of Object.keys(m.ordLag)) {
      const maal = m.loest.has(ord) ? 1 : 0, f = vist[ord] ?? 0;
      vist[ord] = brat || maal < f ? maal : Math.min(maal, f + dt / 600);
      if (vist[ord] !== maal) mere = true;
      h.saetLoest(ord, vist[ord]);
    }
    if (fase.nu !== fase.maal) {
      const d = dt / 260;
      fase.nu = brat ? fase.maal : fase.nu < fase.maal ? Math.min(fase.maal, fase.nu + d) : Math.max(fase.maal, fase.nu - d);
      const e = fase.nu * fase.nu * (3 - 2 * fase.nu);
      h.saetKlap('tri', 1 - e); h.saetKlap('mit', 1 - e); h.saetKlap('pul', e); h.saetKlap('aor', e);
      if (fase.nu !== fase.maal) mere = true;
    }
    if (sving) mere = sving(t) || mere;
    const hint = m.hintPlads == null ? null : fig.pladser[m.hintPlads].ord;
    h.fremhaev(over, hint);
    h.tegn();
    if (mere) tegnSnart(); else sidst = 0;
  }

  /** Klapperne følger blodlegemet: ud gennem en lommeklap er pumpeslaget, ellers fyldes kamrene. */
  function saetFase(m) {
    const r = m.rejseNu(), v = r && r.vej;
    let maal = 0;
    if (v && r.pos > 3) maal = v.omvendt ? (v.omvendt.pumpeslag ? 0 : v.klap ? 1 : 0) : v.pumpeslag ? 1 : 0;
    if (maal !== fase.maal) { fase.maal = maal; tegnSnart(); }
  }

  function placer() {
    if (!aktivt || !paaHjertet()) return;
    const M = svg.getScreenCTM(), r = ramme.getBoundingClientRect();
    if (!M || !M.a) return;
    const b = 1000 * M.a, hoej = 680 * M.d;
    Object.assign(laerred.style, { left: `${M.e - r.left + ramme.scrollLeft}px`, top: `${M.f - r.top}px`, width: `${b}px`, height: `${hoej}px` });
    h.saetStoerrelse(Math.round(b), Math.round(hoej), Math.min(2, devicePixelRatio || 1));
    tegnSnart();
  }

  /** Vinklen er ændret: flyt prikker, pile og blodlegemets vej uden at bygge pladserne om. */
  function flytPunkter() {
    projicer();
    const m = motor();
    if (!paaHjertet()) return;
    fig.pladser.forEach((p, i) => {
      const g = m.pladsEl[i]; if (!g) return;
      const s = g.querySelector('.streg'), c = g.querySelector('.prik');
      s.setAttribute('x2', p.maal[0]); s.setAttribute('y2', p.maal[1]); c.setAttribute('cx', p.maal[0]); c.setAttribute('cy', p.maal[1]);
    });
    overlaeg(m);
    const r = m.rejseNu();
    if (r && r.g) { r.g.remove(); r.tegn(svg); }
    tegnSnart();
  }
  function drejTil(drej, vip) {
    h.tilstand.drej = mellem(-MAKS.drej, MAKS.drej, drej); h.tilstand.vip = mellem(MAKS.ned, MAKS.op, vip);
    flytPunkter();
  }

  // motoren har tegnet figuren om (nyt ord, nyt lag, ny fane)
  function opdater() {
    const her = paaHjertet();
    laerred.hidden = knapper.hidden = !her;
    svg.classList.toggle('hjerte-i-3d', her);
    if (!her) return;
    const m = motor();
    samordn(); overlaeg(m); saetFase(m); findOver(); placer();
    svg.dataset.hjerte3d = 'klar';
  }
  function findOver() {
    const p = svg.querySelector('.plads.over') || svg.querySelector('.plads:hover') || svg.querySelector('.plads:focus-visible');
    const ord = p ? fig.pladser[+p.dataset.i].ord : null;
    if (ord !== over) { over = ord; tegnSnart(); }
  }
  const observatoer = new MutationObserver((liste) => {
    if (liste.some((x) => x.type === 'childList' && x.target === svg && [...x.addedNodes].some((n) => n.classList?.contains('dele')))) { opdater(); return; }
    if (!paaHjertet()) return;
    findOver(); saetFase(motor());
  });

  // ── Drejning ──
  let sving = null;
  svg.addEventListener('pointerdown', (e) => {
    if (!aktivt || !paaHjertet() || e.button || e.target.closest?.('.plads, .celle')) return;
    sving = null;
    const s = { x: e.clientX, y: e.clientY, ...h.tilstand }, id = e.pointerId, finger = e.pointerType === 'touch';
    svg.classList.add('drejes');
    let billede = 0, ev = e;
    const flyt = (x) => {
      if (x.pointerId !== id) return;
      ev = x;
      billede ||= requestAnimationFrame(() => { billede = 0; drejTil(s.drej + (ev.clientX - s.x) * .006, finger ? s.vip : s.vip + (ev.clientY - s.y) * .005); });
    };
    const slip = (x) => {
      if (x.pointerId !== id) return;
      window.removeEventListener('pointermove', flyt); window.removeEventListener('pointerup', slip); window.removeEventListener('pointercancel', slip);
      svg.classList.remove('drejes');
    };
    window.addEventListener('pointermove', flyt); window.addEventListener('pointerup', slip); window.addEventListener('pointercancel', slip);
  });
  /** Glid roligt til en vinkel. */
  function glid(til, ms) {
    const fra = { ...h.tilstand };
    if (roligt()) { drejTil(til.drej, til.vip); return; }
    let t0 = null;
    sving = (t) => {
      t0 ??= t;
      const f = Math.min(1, (t - t0) / ms), e = 1 - (1 - f) ** 3;
      if (f >= 1) sving = null;
      drejTil(fra.drej + (til.drej - fra.drej) * e, fra.vip + (til.vip - fra.vip) * e);
      return f < 1;
    };
    tegnSnart();
  }
  let maalDrej = START.drej;
  knapper.addEventListener('click', (e) => {
    const b = e.target.closest('[data-drej]'); if (!b) return;
    if (b.dataset.drej === '0') { maalDrej = START.drej; glid(START, 350); return; }
    maalDrej = mellem(-MAKS.drej, MAKS.drej, (sving ? maalDrej : h.tilstand.drej) + Number(b.dataset.drej));
    glid({ drej: maalDrej, vip: h.tilstand.vip }, 220);
  });

  // ── Start ──
  laerred.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (aktivt) tilTegning(); });
  new ResizeObserver(placer).observe(svg);
  h.tilstand.drej = START.drej; h.tilstand.vip = START.vip;
  projicer();
  for (const m of [window.bygFiguren.motorer()[fig.id]]) for (const o of m.loest) vist[o] = 1;
  observatoer.observe(svg, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'transform'] });
  if (paaHjertet()) motor().tegnFigur();
  opdater();
  // et lille sving, så man ser, at hjertet er rumligt
  if (paaHjertet() && !roligt()) { h.tilstand.drej = -.35; flytPunkter(); glid(START, 1100); }
  window.hjerte3D = { model: h, drejTil, fase };  // til test
}
