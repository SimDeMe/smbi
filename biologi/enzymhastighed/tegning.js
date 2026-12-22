// Tegner beholderen. Alle mål er i beholderens egne enheder (se beholder.js).
import { R_ENZYM, R_ENHED } from './beholder.js';
import { OMDANNELSE } from './model.js';

const BLAEK = '#17211F', KORAL = '#FF6A3D', BLAA = '#0A78B8';
const LEDIG = '#5FB030', IGANG = '#FFB300', UDFOLDET = '#B9D9A8', VARIG = '#A3AFAC';
const LOMME = 38 * Math.PI / 180;   // halv åbningsvinkel for det aktive sted
const BUND = 5;                     // hvor dybt lommen går (afstand fra centrum)

function foldet(c){
  const y = Math.sin(LOMME) * R_ENZYM;
  c.beginPath();
  c.arc(0, 0, R_ENZYM, LOMME, 2 * Math.PI - LOMME);
  c.lineTo(BUND + 3, -y); c.quadraticCurveTo(BUND, -y, BUND, -y + 4);
  c.quadraticCurveTo(BUND + 4, 0, BUND, y - 4);
  c.quadraticCurveTo(BUND, y, BUND + 3, y);
  c.closePath();
}
// uden form: en bulet klump uden aktivt sted, lidt forskellig fra enzym til enzym
function udfoldet(c, fro){
  c.beginPath();
  for (let i = 0; i <= 40; i++){
    const a = i / 40 * 2 * Math.PI;
    const r = R_ENZYM * (0.82 + 0.2 * Math.sin(3 * a + fro * 9) + 0.12 * Math.sin(5 * a + fro * 23));
    c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
}
function enhed(c, x, y, produkt){
  c.beginPath(); c.arc(x, y, R_ENHED - 0.5, 0, 2 * Math.PI);
  c.fillStyle = KORAL; c.fill();
  c.lineWidth = produkt ? 3.4 : 1.6; c.strokeStyle = produkt ? BLAA : BLAEK; c.stroke();
}
function molekyle(c, x, y, vinkel, par, produkt){
  if (!par) return enhed(c, x, y, produkt);
  const dx = Math.cos(vinkel) * R_ENHED, dy = Math.sin(vinkel) * R_ENHED;
  enhed(c, x - dx, y - dy, produkt); enhed(c, x + dx, y + dy, produkt);
}

export function tegn(c, b, skala){
  c.setTransform(skala, 0, 0, skala, 0, 0);
  c.clearRect(0, 0, b.b, b.h);
  const ned = b.reaktion === 'breakdown';

  for (const m of b.substrater){
    c.globalAlpha = Math.min(1, 0.2 + m.alder * 2);
    molekyle(c, m.x, m.y, m.vinkel, ned, false);
  }
  c.globalAlpha = 1;

  for (const z of b.enzymer){
    c.save();
    c.translate(z.x, z.y); c.rotate(z.vinkel);
    if (z.foldet) foldet(c); else udfoldet(c, z.styrke);
    c.fillStyle = z.varig ? VARIG : !z.foldet ? UDFOLDET : z.rest > 0 ? IGANG : LEDIG;
    c.fill();
    c.lineWidth = 2; c.strokeStyle = BLAEK;
    if (!z.foldet) c.setLineDash(z.varig ? [5, 4] : [2, 3]);
    c.stroke(); c.setLineDash([]);

    // substratet glider på plads i lommen; delene skilles eller samles undervejs
    const frem = z.rest > 0 ? 1 - z.rest / OMDANNELSE : 0;
    const cos = Math.cos(-z.vinkel), sin = Math.sin(-z.vinkel);
    z.bundet.forEach((m, i) => {
      const k = Math.min(1, m.tid / 0.25);
      const fx = m.fra.x * cos - m.fra.y * sin, fy = m.fra.x * sin + m.fra.y * cos;
      const plads = 15;
      if (ned){
        const gab = R_ENHED + 3 * Math.max(0, frem - 0.6) / 0.4;
        for (const g of [-1, 1]) enhed(c, fx + (plads - fx) * k, fy * (1 - k) + g * gab, false);
      } else {
        const y = (i ? 1 : -1) * (R_ENHED + 2.5 * (1 - frem));
        enhed(c, fx + (plads - fx) * k, fy + (y - fy) * k, false);
      }
    });
    c.restore();
  }

  for (const p of b.produkter){
    c.globalAlpha = Math.min(1, (1.6 - p.alder) / 0.6);
    molekyle(c, p.x, p.y, p.vinkel, p.par, true);
  }
  c.globalAlpha = 1;
}

/* Små billeder til signaturforklaringen, tegnet med de samme former */
export function ikon(laerred, hvad){
  const dpr = Math.min(window.devicePixelRatio || 1, 2), enzym = hvad.startsWith('enzym');
  const b = enzym || hvad.includes('par') ? 22 : 14, h = enzym ? 22 : 14;
  laerred.width = b * dpr; laerred.height = h * dpr;
  laerred.style.width = b + 'px'; laerred.style.height = h + 'px';
  const c = laerred.getContext('2d'), s = dpr * (enzym ? 0.36 : 0.62);
  c.setTransform(s, 0, 0, s, b * dpr / 2, h * dpr / 2);
  if (enzym){
    const hel = hvad === 'enzym-ledig' || hvad === 'enzym-igang';
    if (hel) foldet(c); else udfoldet(c, 0.4);
    c.fillStyle = { 'enzym-ledig': LEDIG, 'enzym-igang': IGANG, 'enzym-udfoldet': UDFOLDET, 'enzym-varig': VARIG }[hvad];
    c.fill(); c.lineWidth = 3.5; c.strokeStyle = BLAEK; c.stroke();
  } else molekyle(c, 0, 0, 0, hvad.includes('par'), hvad.includes('produkt'));
}
