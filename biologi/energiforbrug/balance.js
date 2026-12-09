/* ═══════════════════════════════════════════════════════════
   Energibalance — boksen under beregneren: indtag, nøgletal og
   graf over vægten. Selve modellen er vaegtforloeb() i model.js.
   ═══════════════════════════════════════════════════════════ */
import { KCAL_TIL_KJ, KCAL_PR_KG, BMI_STOP, bmi, bmrPrKg, vaegtforloeb } from './model.js';

const el = (id) => document.getElementById(id);
const MAKS_DAGE = 1095;
const I_BALANCE = 25;   // kcal/døgn — mindre forskel regnes som balance

const OMRAADE = {
  kJ:   { min: 4000, max: 20000, trin: 100, hoejst: 30000 },
  kcal: { min: 1000, max: 4800,  trin: 25,  hoejst: 7000 },
};

export function lavBalance({ tilstand, tal, kommatal, punktum }) {
  const inp = el('inp-indtag'), sl = el('sl-indtag'), plot = el('bal-plot');
  let indtag = null;          // kcal/døgn; null = følger forbruget
  let dage = 365;
  let r = null, data = null, markoer = null, srTimer = 0;

  const iEnhed = (kcal) => tilstand.enhed === 'kJ' ? kcal * KCAL_TIL_KJ : kcal;
  const tilKcal = (v) => tilstand.enhed === 'kJ' ? v / KCAL_TIL_KJ : v;
  const kg = (x) => `${kommatal(x)} kg`;
  const aendring = (x) => {
    const a = Math.round(x * 10) / 10;
    return a === 0 ? '0 kg' : `${a > 0 ? '+' : '−'}${kg(Math.abs(a))}`;
  };
  const varighed = (d) => {
    if (d === 1) return '1 dag';
    if (d < 14) return `${d} dage`;
    if (d < 70) return `${Math.round(d / 7)} uger`;
    if (d < 700) return `${Math.round(d / 30.4)} måneder`;
    return `${kommatal(d / 365)} år`;
  };

  function skrivFelter(medTalfelt) {
    const o = OMRAADE[tilstand.enhed];
    const v = Math.round(iEnhed(indtag ?? r.total));
    sl.min = o.min; sl.max = o.max; sl.step = o.trin;
    sl.value = v;
    sl.setAttribute('aria-valuetext', `${punktum(v)} ${tilstand.enhed} pr. døgn`);
    inp.max = o.hoejst; inp.step = 'any';
    if (medTalfelt) { inp.value = v; inp.setAttribute('aria-invalid', 'false'); }
    el('enh-indtag').textContent = `${tilstand.enhed}/døgn`;
  }

  function regn() {
    const ind = indtag ?? r.total;
    const forbrugPrKg = r.total / r.bmr * bmrPrKg(tilstand);
    const f = vaegtforloeb({
      vaegt: tilstand.vaegt, hoejde: tilstand.hoejde, indtag: ind,
      forbrug: r.total, forbrugPrKg, dage: MAKS_DAGE,
    });
    const forskel = ind - r.total;
    const balance = Math.abs(forskel) < I_BALANCE;
    const simpel = f.punkter.map((_, d) => tilstand.vaegt + (balance ? 0 : forskel * d / KCAL_PR_KG));
    const model = balance ? f.punkter.map(() => tilstand.vaegt) : f.punkter;
    data = { ind, forskel, balance, model, simpel, stop: balance ? null : f.stop, ligevaegt: f.ligevaegt };
  }

  function visTal() {
    const { ind, forskel, balance, model, stop, ligevaegt } = data;
    const E = tilstand.enhed, w0 = tilstand.vaegt;
    el('bal-regn').innerHTML = `Indtag ${tal(ind)} − forbrug ${tal(r.total)} = ` +
      (balance ? '<b>i energibalance</b>'
        : `<b>${forskel > 0 ? '+' : '−'}${tal(Math.abs(forskel))} ${E} pr. døgn</b> (${forskel > 0 ? 'overskud' : 'underskud'})`);

    const d1 = model.findIndex(w => Math.abs(w - w0) >= 1);
    el('v-kg').textContent = d1 > 0 ? varighed(d1) : '–';
    el('s-kg').textContent = d1 > 0 ? (forskel > 0 ? 'taget 1 kg på' : 'tabt 1 kg')
      : balance ? 'vægten holder sig' : stop !== null ? 'uden for modellen' : 'mindre end 1 kg på 3 år';

    for (const [id, d] of [['md', 30], ['aar', 365]]) {
      const w = model[d];
      el(`v-${id}`).textContent = w === undefined ? '–' : aendring(w - w0);
      el(`s-${id}`).textContent = w === undefined ? 'uden for modellen' : `vægt ${kg(w)}`;
    }

    const noter = [];
    if (!balance && ind < r.bmr) noter.push(['vigtig', 'Indtaget er lavere end basalstofskiftet. Så lidt mad dækker ikke kroppens behov for energi og næringsstoffer og er ikke en slankekur at følge.']);
    if (stop !== null) noter.push(['vigtig', `Kurven stopper ved BMI ${BMI_STOP}: her er man alvorligt undervægtig, og modellen gælder ikke længere.`]);
    else if (!balance && forskel < 0 && bmi({ hoejde: tilstand.hoejde, vaegt: model.at(-1) }) < 18.5) noter.push(['vigtig', 'Med dette indtag ender vægten i undervægt (BMI under 18,5).']);
    if (!balance && stop === null && bmi({ hoejde: tilstand.hoejde, vaegt: ligevaegt }) >= BMI_STOP) {
      noter.push(['', `Vægten flader efter nogle år ud omkring <b>${kg(ligevaegt)}</b>: en ${forskel > 0 ? 'tungere' : 'lettere'} krop bruger ${forskel > 0 ? 'mere' : 'mindre'} energi, så der til sidst er balance igen.`]);
    }
    if (balance) noter.push(['', '<b>Prøv:</b> træk i skyderen, så du får mere eller mindre energi, end du bruger.']);
    if (tilstand.alder < 18) noter.push(['', 'Under 18 år vokser kroppen stadig. Det er ikke med i modellen.']);
    el('bal-note').innerHTML = noter.map(([k, t]) => `<span class="${k}">${t}</span>`).join('');

    clearTimeout(srTimer);
    srTimer = setTimeout(() => {
      const w = model[365];
      el('sr-balance').textContent = el('bal-regn').textContent +
        (w === undefined ? '.' : `. Vægt efter et år: ${kg(w)}.`);
    }, 900);
  }

  /* ── Grafen ── */
  let skala = null;

  function tegn() {
    if (!data) return;
    const B = plot.clientWidth, H = plot.clientHeight;
    if (!B || !H) return;
    const v = 46, h = 62, t = 12, bund = 24;
    const sidst = Math.min(dage, data.model.length - 1);
    const m = data.model.slice(0, sidst + 1), s = data.simpel.slice(0, sidst + 1);

    /* y-aksen: mindst 4 kg høj, så små udsving ikke ser store ud */
    let lo = Math.min(...m, ...s), hi = Math.max(...m, ...s);
    if (hi - lo < 4) { const midt = (hi + lo) / 2; lo = midt - 2; hi = midt + 2; }
    const trin = [1, 2, 5, 10, 20, 50, 100, 200].find(x => (hi - lo) / x <= 5) ?? 500;
    lo = Math.floor(lo / trin) * trin; hi = Math.ceil(hi / trin) * trin;

    const x = (d) => v + d / dage * (B - v - h);
    const y = (w) => t + (hi - w) / (hi - lo) * (H - t - bund);
    skala = { x, y, v, h, B, H, t, bund, sidst };

    let g = '';
    for (let w = lo; w <= hi + 1e-9; w += trin) {
      g += `<line x1="${v}" x2="${B - h}" y1="${y(w)}" y2="${y(w)}" stroke="#E2D9C4"/><text x="${v - 6}" y="${y(w) + 4}" text-anchor="end">${w}</text>`;
    }
    g += `<text x="2" y="${t - 2}">kg</text>`;
    const maerker = dage <= 91 ? [[0, '0'], [30, '1 md.'], [61, '2 md.'], [91, '3 md.']]
      : dage <= 365 ? [[0, '0'], [91, '3 md.'], [182, '6 md.'], [274, '9 md.'], [365, '1 år']]
      : [[0, '0'], [365, '1 år'], [730, '2 år'], [1095, '3 år']];
    for (const [d, navn] of maerker) g += `<text x="${x(d)}" y="${H - 7}" text-anchor="middle">${navn}</text>`;
    g += `<line x1="${v}" x2="${B - h}" y1="${H - bund}" y2="${H - bund}" stroke="#17211F" stroke-width="1.5"/>`;
    g += `<line x1="${v}" x2="${B - h}" y1="${y(tilstand.vaegt)}" y2="${y(tilstand.vaegt)}" stroke="#566B68" stroke-width="1" stroke-dasharray="1 4"/>`;

    const sti = (a) => {
      const spring = Math.max(1, Math.floor(a.length / 250));
      let p = '';
      for (let d = 0; d < a.length; d += spring) p += `${p ? 'L' : 'M'}${x(d).toFixed(1)} ${y(a[d]).toFixed(1)}`;
      return p + `L${x(a.length - 1).toFixed(1)} ${y(a.at(-1)).toFixed(1)}`;
    };
    if (!data.balance) g += `<path d="${sti(s)}" fill="none" stroke="#566B68" stroke-width="2" stroke-dasharray="6 5"/>`;
    g += `<path d="${sti(m)}" fill="none" stroke="#E8336D" stroke-width="3" stroke-linecap="round"/>`;

    /* tal for enderne; skubbes fra hinanden, hvis de står oveni */
    const ex = x(sidst) + 8;
    const ym = y(m.at(-1));
    let ys = y(s.at(-1));
    g += `<circle cx="${x(sidst)}" cy="${ym}" r="4.5" fill="#E8336D" stroke="#fff" stroke-width="2"/>`;
    g += `<text class="vaerdi" x="${ex}" y="${ym + 4}">${kommatal(m.at(-1))}</text>`;
    if (!data.balance && Math.abs(s.at(-1) - m.at(-1)) >= 0.1) {
      if (Math.abs(ys - ym) < 15) ys = ym + (data.forskel > 0 ? -15 : 15);
      g += `<text x="${ex}" y="${ys + 4}">${kommatal(s.at(-1))}</text>`;
    }

    if (markoer !== null) {
      const d = Math.min(markoer, sidst);
      g += `<line x1="${x(d)}" x2="${x(d)}" y1="${t}" y2="${H - bund}" stroke="#17211F" stroke-width="1"/>` +
        `<circle cx="${x(d)}" cy="${y(m[d])}" r="5" fill="#E8336D" stroke="#17211F" stroke-width="1.5"/>`;
      if (!data.balance) g += `<circle cx="${x(d)}" cy="${y(s[d])}" r="4" fill="#fff" stroke="#566B68" stroke-width="2"/>`;
    }
    plot.innerHTML = `<svg width="${B}" height="${H}" viewBox="0 0 ${B} ${H}" aria-hidden="true">${g}</svg>`;
    plot.setAttribute('aria-label', `Graf over vægten: fra ${kg(tilstand.vaegt)} til ${kg(m.at(-1))} efter ${varighed(sidst || 1)}.`);

    el('bal-aflaes').textContent = markoer === null
      ? 'Peg på grafen (eller brug piletasterne) for at aflæse vægten.'
      : (() => {
        const d = Math.min(markoer, sidst);
        return `Dag ${d}: ${kg(m[d])}` + (data.balance ? '' : ` · med uændret forbrug ${kg(s[d])}`);
      })();
  }

  /* ── Hændelser ── */
  function nyVisning(medTalfelt) { regn(); skrivFelter(medTalfelt); visTal(); tegn(); }

  inp.addEventListener('input', () => {
    const v = parseFloat(String(inp.value).replace(',', '.'));
    const ok = Number.isFinite(v) && v >= 0 && v <= OMRAADE[tilstand.enhed].hoejst;
    inp.setAttribute('aria-invalid', String(!ok));
    if (ok) { indtag = tilKcal(v); nyVisning(false); }
  });
  inp.addEventListener('change', () => nyVisning(true));
  sl.addEventListener('input', () => { indtag = tilKcal(Number(sl.value)); nyVisning(true); });
  el('btn-balance').addEventListener('click', () => { indtag = null; nyVisning(true); });

  const knapper = document.querySelectorAll('.balance [data-dage]');
  knapper.forEach(b => b.addEventListener('click', () => {
    dage = Number(b.dataset.dage);
    knapper.forEach(k => k.setAttribute('aria-pressed', String(k === b)));
    markoer = null;
    tegn();
  }));

  plot.addEventListener('pointermove', (e) => {
    if (!skala) return;
    const px = e.clientX - plot.getBoundingClientRect().left;
    const d = Math.round((px - skala.v) / (skala.B - skala.v - skala.h) * dage);
    markoer = Math.max(0, Math.min(skala.sidst, d));
    tegn();
  });
  plot.addEventListener('pointerleave', () => { markoer = null; tegn(); });
  plot.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const skridt = dage <= 91 ? 7 : 30;
    markoer = Math.max(0, Math.min(skala.sidst, (markoer ?? 0) + (e.key === 'ArrowRight' ? skridt : -skridt)));
    tegn();
  });
  plot.addEventListener('blur', () => { markoer = null; tegn(); });
  new ResizeObserver(() => tegn()).observe(plot);

  return {
    /** kaldes af siden, hver gang beregneren er regnet om */
    opdater(resultat) {
      r = resultat;
      nyVisning(document.activeElement !== inp);
    },
  };
}
