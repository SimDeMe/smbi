/* form.js — cellernes omrids i snit. Begge former kan svare på, om et punkt
   er inde i cellen, og skubbe et punkt ind eller ud. Mål i figurens enheder,
   med cellens midte i (0, 0). */

/* ── Rødt blodlegeme ───────────────────────────────────
   Snittet er Evans & Fungs (1972) målte form:
     z = ½·R·√(1−ρ²)·(c0 + c1·ρ² + c2·ρ⁴)
   En kugle har c = (2, 0, 0). Imellem dem glider koefficienterne, og R
   findes, så membranens AREAL er det samme hele vejen: cellen kan kun
   rumme mere ved at blive rundere, ikke ved at strække membranen. */
const HVILE = [0.207, 2.003, -1.123], KUGLE = [2, 0, 0];
const R0 = 235;
const hoejdeAf = (c, p) => 0.5 * Math.sqrt(Math.max(0, 1 - p * p)) * (c[0] + c[1] * p * p + c[2] * p ** 4);

function maal(c) {
  let areal = 0, volumen = 0, x0 = 0, z0 = hoejdeAf(c, 0);
  for (let i = 1; i <= 400; i++) {
    const x = Math.sin(i / 400 * Math.PI / 2), z = hoejdeAf(c, x), m = (x + x0) / 2;
    areal += 4 * Math.PI * m * Math.hypot(x - x0, z - z0);
    volumen += 4 * Math.PI * m * (z + z0) / 2 * (x - x0);
    x0 = x; z0 = z;
  }
  return { areal, volumen };
}
const hvile = maal(HVILE);
const TABEL = Array.from({ length: 41 }, (_, i) => {
  const s = i / 40, c = HVILE.map((h, k) => h + (KUGLE[k] - h) * s), m = maal(c);
  const r = Math.sqrt(hvile.areal / m.areal);
  return { c, r: R0 * r, V: m.volumen * r ** 3 / hvile.volumen };
});
export const KUGLEVOLUMEN = TABEL[40].V;

export function blodForm(V) {
  let c = HVILE, R = R0, flad = 1, takker = 0;
  if (V > 1) {
    let i = 1;
    while (i < 40 && TABEL[i].V < V) i++;
    const a = TABEL[i - 1], b = TABEL[i], u = Math.min(1, (V - a.V) / (b.V - a.V));
    c = a.c.map((x, k) => x + (b.c[k] - x) * u);
    R = a.r + (b.r - a.r) * u;
  } else { flad = V; takker = (1 - V) * 34; }
  const h = x => R * flad * hoejdeAf(c, Math.min(1, Math.abs(x) / R));
  const inde = (x, y, m = 0) => Math.abs(x) < R - m && Math.abs(y) < h(x) - m;

  function omrids() {
    const p = [];
    for (let i = 0; i < 360; i++) {
      const u = i / 360 * 2 * Math.PI, ro = Math.sin(u);
      p.push([R * ro, R * flad * 0.5 * Math.cos(u) * (c[0] + c[1] * ro * ro + c[2] * ro ** 4)]);
    }
    if (takker < 0.5) return p;
    /* Takkerne ligger jævnt fordelt langs membranen og vinkelret på den. */
    const l = [0];
    for (let i = 1; i <= p.length; i++) l.push(l[i - 1] + Math.hypot(p[i % 360][0] - p[i - 1][0], p[i % 360][1] - p[i - 1][1]));
    return p.map(([x, y], i) => {
      const f = p[(i + 359) % 360], n = p[(i + 1) % 360], dx = n[0] - f[0], dy = n[1] - f[1], d = Math.hypot(dx, dy) || 1;
      const t = takker * (0.5 + 0.5 * Math.cos(l[i] / l[360] * 2 * Math.PI * 26)) ** 1.6;
      return [x + dy / d * t, y - dx / d * t];
    });
  }
  return {
    R, h, inde, omrids, hoejde: Math.max(h(0), h(R * 0.6), h(R * 0.75)),
    skubInd(p, m) {
      for (let i = 0; i < 200 && !inde(p.x, p.y, m); i++) { p.y *= 0.9; if (Math.abs(p.x) > R * 0.8) p.x *= 0.985; }
    },
    skubUd(p, m) { for (let i = 0; i < 300 && inde(p.x, p.y, -m); i++) p.y += p.y < 0 ? -2 : 2; },
    kant(a) {                       // punkt og udadrettet normal til pilene
      const o = [R * Math.sin(a), 0], s = Math.cos(a) < 0 ? -1 : 1;
      o[1] = s * h(o[0]);
      const e = 2, hx = (h(o[0] + e) - h(o[0] - e)) / (2 * e), d = Math.hypot(hx, 1);
      return { x: o[0], y: o[1], nx: -hx / d, ny: s / d };
    },
    pile: [-0.72, -0.24, 0.24, 0.72, Math.PI - 0.72, Math.PI - 0.24, Math.PI + 0.24, Math.PI + 0.72],
  };
}

/* ── Plantecelle ───────────────────────────────────────
   Væggen er fast. Cellen indenfor er et afrundet rektangel, hvis areal
   følger volumenet. Under V = 1 slipper den væggen og bliver rundere. */
export const VAEG = { b: 236, h: 150, tyk: 13 };
export function planteForm(V) {
  const s = Math.sqrt(Math.min(1, V)), b = VAEG.b * s, h = VAEG.h * s;
  const slip = Math.min(1, Math.max(0, (1 - V) / 0.5));
  const r = 26 + (h - 26) * slip, bue = Math.max(0, V - 1) * 190;
  const afstand = (x, y) => {
    const qx = Math.abs(x) - b + r, qy = Math.abs(y) - h + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  };
  const inde = (x, y, m = 0) => afstand(x, y) < -m;
  return {
    b, h, r, bue, inde, hoejde: VAEG.h + VAEG.tyk,
    skubInd(p, m) { for (let i = 0; i < 300 && !inde(p.x, p.y, m); i++) { p.x *= 0.985; p.y *= 0.985; } },
    skubUd(p, m) {
      for (let i = 0; i < 300 && inde(p.x, p.y, -m); i++) {
        if (b - Math.abs(p.x) < h - Math.abs(p.y)) p.x += p.x < 0 ? -2 : 2; else p.y += p.y < 0 ? -2 : 2;
      }
    },
    kant(i) {
      const [x, y, nx, ny] = [[-.5, -1, 0, -1], [0, -1, 0, -1], [.5, -1, 0, -1], [1, 0, 1, 0], [.5, 1, 0, 1], [0, 1, 0, 1], [-.5, 1, 0, 1], [-1, 0, -1, 0]][i];
      return { x: x * b + nx * bue, y: y * h + ny * bue, nx, ny };
    },
    pile: [0, 1, 2, 3, 4, 5, 6, 7],
  };
}
