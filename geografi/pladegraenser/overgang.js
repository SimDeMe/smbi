/* overgang.js — skiftet fra én grænsetype til en anden.

   En midtoceanisk ryg bliver ikke til en bjergkæde, så tværsnittene
   glider IKKE over i hinanden: det ville ligne en geologisk udvikling.
   I stedet vises et øjeblik et skema af to plader uden geologi, set
   skråt fra oven (og lige ovenfra på kortet). Pilene viser, hvordan
   pladerne bevæger sig i forhold til hinanden, og drejer fra den gamle
   retning til den nye:

     væk fra hinanden (180°) · forbi hinanden (90°) · mod hinanden (0°)

   Først derefter kommer den nye grænse frem ved tid 0. Er retningen den
   samme (fx ocean–kontinent → ocean–ocean), står pilene stille, og det
   er pladerne, der skifter slags.

   Tiden i modellen står stille imens. Modellens tal er ikke med her. */

import * as F from './figur.js';

const { INK } = F;
const FADE = 0.3, FOER = 0.35, DREJ = 0.85, EFTER = 0.9;            // s
const T1 = FADE + FOER, T2 = T1 + DREJ, T3 = T2 + EFTER;
export const VARIGHED = T3 + FADE;

const RETNING = { 180: 'VÆK FRA HINANDEN', 0: 'MOD HINANDEN', 90: 'FORBI HINANDEN' };
const bloed = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const FLADE = { ocean: [134, 201, 236], kontinent: [217, 184, 146] };     // oversiden
const SKORPE = { ocean: [63, 75, 87], kontinent: [185, 143, 112] };
const TYK = { ocean: 5, kontinent: 17 };                                 // skematisk skorpetykkelse
const bland = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
const rgb = (f, lys = 1) => `rgb(${f.map(x => Math.round(x * lys)).join(',')})`;

// Hele skemaets tilstand s sekunder inde i skiftet fra a til b
function stilling(a, b, s){
  const u = bloed((s - T1) / DREJ);
  return {
    u, foer: s < T1, efter: s >= T2,
    vinkel: a.retning + (b.retning - a.retning) * u,
    plader: [0, 1].map(i => ({
      flade: bland(FLADE[a.plader[i]], FLADE[b.plader[i]], u),
      skorpe: bland(SKORPE[a.plader[i]], SKORPE[b.plader[i]], u),
      tyk: TYK[a.plader[i]] + (TYK[b.plader[i]] - TYK[a.plader[i]]) * u,
      navn: (u < 0.5 ? a : b).plader[i] === 'ocean' ? 'OCEANISK' : 'KONTINENTAL'
    }))
  };
}

export function skiftetekst(a, b){
  const sammeRetning = a.retning === b.retning;
  const sammePlader = a.plader.join() === b.plader.join();
  return sammeRetning ? 'SAMME RETNING · ANDRE PLADER'
    : sammePlader ? 'SAMME SLAGS PLADER · NY RETNING'
    : 'NY RETNING · ANDRE PLADER';
}

// Pil som polygon i pladens plan: midte (x, y), vinkel i grader, længde l
function pil(x, y, grader, l, b){
  const a = grader * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  return [[-l / 2, -b], [l / 2 - 2.6 * b, -b], [l / 2 - 2.6 * b, -2.5 * b], [l / 2, 0],
          [l / 2 - 2.6 * b, 2.5 * b], [l / 2 - 2.6 * b, b], [-l / 2, b]]
    .map(([p, q]) => [x + p * ca - q * sa, y + p * sa + q * ca]);
}

function polygon(c, pkt, farve, bredde = 2){
  c.beginPath(); pkt.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
  c.fillStyle = farve; c.fill();
  if (bredde){ c.strokeStyle = INK; c.lineWidth = bredde; c.lineJoin = 'round'; c.stroke(); }
}

function titel(c, a, b, st, x, y, px){
  const g = st.foer ? a : st.efter ? b : null;
  c.save();
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = INK;
  c.font = F.skrift(800, px, F.DISPLAY);
  c.fillText(g ? RETNING[g.retning] : a.retning === b.retning ? 'NYE PLADER …' : 'NY RETNING …', x, y);
  if (g){
    c.font = F.skrift(600, 10.5); c.fillStyle = '#44534F';
    c.fillText(g.gruppe.toUpperCase() + ' GRÆNSE', x, y + 17 * F.TS);
  }
  c.restore();
}

// ── Skemaet i tværsnittets lærred: to plader set skråt fra oven ──
export function tegnSnit(c, a, b, s){
  const st = stilling(a, b, s);
  c.fillStyle = '#FFF9EE'; c.fillRect(0, 0, F.W, F.H);
  // x på tværs af grænsen, y væk fra os, z nedad
  const P = (x, y, z) => [F.W / 2 - 42 + x * 2.5 + y * 0.85, 292 - y * 1.35 + z * 1.7];
  const L = 88, B = 100, D = 48, GAB = 2;
  [[-L, -GAB], [GAB, L]].forEach(([x0, x1], i) => {
    const p = st.plader[i];
    const front = (z0, z1, f) => polygon(c, [P(x0, 0, z0), P(x1, 0, z0), P(x1, 0, z1), P(x0, 0, z1)], f);
    const side = (z0, z1, f) => polygon(c, [P(x1, 0, z0), P(x1, B, z0), P(x1, B, z1), P(x1, 0, z1)], f);
    side(0, p.tyk, rgb(p.skorpe, 0.75)); side(p.tyk, D, '#6C7A6C');
    front(p.tyk, D, F.FARVE.kappe); front(0, p.tyk, rgb(p.skorpe));
    polygon(c, [P(x0, 0, 0), P(x1, 0, 0), P(x1, B, 0), P(x0, B, 0)], rgb(p.flade));
    const pkt = pil((x0 + x1) / 2, B / 2, st.vinkel + i * 180, 62, 5.5).map(([x, y]) => P(x, y, 0));
    polygon(c, pkt, '#FFF9EE', 2.5);
  });
  F.tegnMaerkater(c, [0, 1].map(i => {
    const [x, y] = P(i ? 45 : -45, 0, 34);
    return { tekst: st.plader[i].navn + ' PLADE', x, y: y + 5 };
  }), F.W, 6);
  titel(c, a, b, st, F.W / 2, 62, 24);
  F.tegnMaerkater(c, [{ tekst: skiftetekst(a, b), x: F.W / 2, y: 418, kant: '#0E86C8' }], F.W, 6);
  F.tegnFodnote(c, 'SKEMA · ET ANDET STED PÅ JORDEN, IKKE EN UDVIKLING I TID', F.W / 2, 'center', F.H - 12);
}

// ── Skemaet på kortet: de samme plader lige ovenfra ──
export function tegnKort(c, a, b, s){
  const st = stilling(a, b, s), xm = F.KW / 2;
  [0, 1].forEach(i => {
    c.fillStyle = rgb(st.plader[i].flade); c.fillRect(i ? xm : 0, 0, xm, F.KH);
    const pkt = pil(0, 0, st.vinkel + i * 180, 104, 10).map(([x, y]) => [xm + (i ? 1 : -1) * xm / 2 + x, F.KY_SNIT - y]);
    polygon(c, pkt, '#FFF9EE', 2.5);
  });
  c.strokeStyle = INK; c.lineWidth = 3;
  c.beginPath(); c.moveTo(xm, 0); c.lineTo(xm, F.KH); c.stroke();
  F.kortOverskrift(c, 'SKEMA · SET OVENFRA');
}

// Hvor meget skemaet dækker (0–1), og om den nye figur er bagved
export const daekning = s => s < FADE ? bloed(s / FADE) : s > T3 ? 1 - bloed((s - T3) / FADE) : 1;
export const nyBagved = s => s > T1;
