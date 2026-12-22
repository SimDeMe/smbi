// Grafen: kurven for friske enzymer, og hvor beholderen er lige nu.
import { friskHastighed, OPTIMUM } from './model.js';

const NS = 'http://www.w3.org/2000/svg';
const AKSER = {
  t: { navn: 'Temperatur (°C)', max: 70, tik: 10 },
  e: { navn: 'Antal enzymer', max: 15, tik: 5 },
  s: { navn: 'Antal substrater', max: 100, tik: 20 }
};
const TOPPE = [5, 10, 20, 40, 50, 100, 200, 300, 400, 500, 600];

export function tegnGraf(svg, valg, nu){
  const ny = (tag, attr, tekst) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attr) n.setAttribute(k, attr[k]);
    if (tekst !== undefined) n.textContent = tekst;
    svg.appendChild(n);
  };
  const { navn, max, tik } = AKSER[valg];
  const B = Math.max(240, svg.clientWidth), H = Math.max(120, svg.clientHeight);
  svg.setAttribute('viewBox', `0 0 ${B} ${H}`);
  svg.textContent = '';
  const V = 36, R = 12, T = 12, U = 34;

  const y = x => friskHastighed(valg === 't' ? x : nu.t, valg === 'e' ? x : nu.e, valg === 's' ? x : nu.s, nu.reaktion);
  const punkter = Array.from({ length: 101 }, (_, i) => [max * i / 100, y(max * i / 100)]);
  const hoejest = Math.max(...punkter.map(p => p[1]), nu.model, nu.maalt ?? 0);
  const top = TOPPE.find(v => v >= hoejest * 1.04) || 800;
  const X = x => V + x / max * (B - V - R), Y = v => H - U - v / top * (H - U - T);

  for (let i = 0; i <= 2; i++){
    const v = top * i / 2;
    ny('line', { x1: V, x2: B - R, y1: Y(v), y2: Y(v), class: i ? 'net' : 'akse' });
    ny('text', { x: V - 5, y: Y(v) + 4, 'text-anchor': 'end' }, String(v).replace('.', ','));
  }
  for (let x = 0; x <= max; x += tik)
    ny('text', { x: X(x), y: H - U + 15, 'text-anchor': 'middle' }, x);
  ny('text', { x: (V + B - R) / 2, y: H - 3, 'text-anchor': 'middle' }, navn);

  if (valg === 't'){
    ny('line', { x1: X(OPTIMUM), x2: X(OPTIMUM), y1: Y(0), y2: T, class: 'optimum' });
    ny('text', { x: X(OPTIMUM) + 6, y: T + 15 }, `Optimum ${OPTIMUM} °C`);
  }
  ny('path', { d: punkter.map(([x, v], i) => (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(v).toFixed(1)).join(''), class: 'kurve' });

  const x = nu[valg];
  if (nu.tabt) ny('line', { x1: X(x), x2: X(x), y1: Y(y(x)), y2: Y(nu.model), class: 'tab' });
  ny('circle', { cx: X(x), cy: Y(nu.model), r: 6, class: 'model' });
  if (nu.maalt !== null){
    const cx = X(x), cy = Y(nu.maalt);
    ny('path', { d: `M${cx} ${cy - 6}L${cx + 6} ${cy}L${cx} ${cy + 6}L${cx - 6} ${cy}Z`, class: 'maalt' });
  }
}
