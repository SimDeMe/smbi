/* skaal.js — én celle i sin væske: partikler, vandets vej og tegningen.

   Partiklerne følger modellen: saltet i cellen er et fast antal, der aldrig
   krydser membranen. Vandet krydser hele tiden begge veje, og hvert kryds
   tillades sådan, at antallet indeni følger cellens volumen. Nettostrømmen
   på figuren er altså den, modellen regner ud. */
import { CELLER, NORMAL, indeni, turgor, drivkraft, iRo } from './model.js';
import { blodForm, planteForm, VAEG } from './form.js';

const INK = '#17211F', VAND = '#0E86C8', SALT = '#FFB300';
const TAU = Math.PI * 2;
const UDSEENDE = {
  blod:   { form: blodForm,   salt: 14, vand: 60,  saltUde: 14 / 48000,  bredde: 560, hoejde: 440 },
  plante: { form: planteForm, salt: 38, vand: 130, saltUde: 38 / 141600, bredde: 580, hoejde: 390 },
};
const VAND_UDE = 1 / 1900;            // vandpartikler pr. fladeenhed

export class Skaal {
  constructor(celle, rolig) {
    this.celle = celle; this.rolig = rolig;
    this.u = UDSEENDE[celle.type];
    this.vand = []; this.salt = []; this.felt = null; this.brud = 0;
    this.form = this.u.form(celle.V);
  }

  /* Feltet er skålens plads på lærredet i css-pixels. */
  placer(felt, ude) {
    this.felt = felt;
    this.skala = Math.min(felt.b / this.u.bredde, felt.h / this.u.hoejde, 1.15);
    this.B = felt.b / this.skala / 2; this.H = felt.h / this.skala / 2;
    this.vand = []; this.salt = [];
    const n = this.maalVand();
    for (let i = 0; i < n; i++) this.vand.push(this.nyPartikel(true));
    for (let i = 0; i < this.u.salt * this.celle.start / NORMAL; i++) this.salt.push(this.nyPartikel(true, 26));
    if (this.celle.sprunget) for (const p of [...this.vand, ...this.salt]) p.inde = false;
    this.fyldUde(ude);
  }
  maalVand() {
    const { b } = CELLER[this.celle.type];
    return Math.round(this.u.vand * (this.celle.V - b) / (1 - b));
  }
  nyPartikel(inde, fart = 62) {
    const p = { inde, fart, v: Math.random() * TAU, x: 0, y: 0 };
    for (let i = 0; i < 400; i++) {
      p.x = (Math.random() * 2 - 1) * this.B; p.y = (Math.random() * 2 - 1) * this.H;
      if (inde ? this.form.inde(p.x, p.y, 7) : !this.form.inde(p.x, p.y, -7)) break;
    }
    return p;
  }
  fyldUde(ude) {
    const flade = 4 * this.B * this.H;
    this.antalUde(this.vand, Math.round(flade * VAND_UDE), 62);
    this.antalUde(this.salt, Math.round(flade * this.u.saltUde * ude / NORMAL) + (this.celle.sprunget ? this.u.salt : 0), 26);
  }
  /* Udenfor er der så meget væske, at cellen ikke kan ændre den. */
  antalUde(liste, maal, fart) {
    let n = liste.reduce((s, p) => s + !p.inde, 0);
    for (; n < maal; n++) {
      const p = this.nyPartikel(false, fart);
      liste.push(p);
    }
    for (let i = 0; n > maal && i < liste.length;) {
      if (!liste[i].inde && !liste[i].paaVej) { liste.splice(i, 1); n--; } else i++;
    }
  }

  opdater(dt, ude) {
    this.form = this.u.form(this.celle.V);
    if (this.celle.sprunget && !this.brud) {
      for (const p of [...this.vand, ...this.salt]) p.inde = false;
    }
    if (this.celle.sprunget) this.brud += dt;
    if (this.rolig) { this.placer(this.felt, ude); this.brud = this.celle.sprunget ? 9 : 0; return; }

    let mangler = this.celle.sprunget ? 0 : this.maalVand() - this.vand.reduce((s, p) => s + p.inde, 0);
    this.kald(mangler);
    for (const p of this.vand) {
      const kryds = this.flyt(p, dt, 5, !this.celle.sprunget && (p.inde ? mangler <= 0 : mangler >= 0));
      if (kryds) mangler += p.inde ? -1 : 1;
    }
    for (const p of this.salt) this.flyt(p, dt, 7, false);
    this.fyldUde(ude);
  }

  /* Er mange på bagkant, søger de nærmeste vandpartikler mod membranen. */
  kald(mangler) {
    for (const p of this.vand) p.paaVej = false;
    const n = Math.min(26, Math.abs(mangler));
    if (n < 2) return;
    const ind = mangler > 0, midt = p => ind ? Math.hypot(p.x, p.y * 1.6) : -Math.hypot(p.x * 0.5, p.y * 1.6);
    this.vand.filter(p => p.inde !== ind).sort((a, b) => midt(a) - midt(b)).slice(0, n).forEach(p => {
      p.paaVej = true;
      p.v = ind ? Math.atan2(-p.y, -p.x * 0.4) : Math.atan2(p.y || 1, p.x * 0.4);
    });
  }

  flyt(p, dt, m, maaKrydse) {
    const f = this.form, x = p.x, y = p.y;
    p.v += (Math.random() - 0.5) * 5 * dt * (p.paaVej ? 0.3 : 3);
    const fart = p.fart * (p.paaVej ? 2.6 : 1);
    p.x += Math.cos(p.v) * fart * dt; p.y += Math.sin(p.v) * fart * dt;
    if (Math.abs(p.x) > this.B - 4) { p.x = Math.sign(p.x) * (this.B - 4); p.v = Math.PI - p.v; }
    if (Math.abs(p.y) > this.H - 4) { p.y = Math.sign(p.y) * (this.H - 4); p.v = -p.v; }
    if (this.celle.sprunget) return false;
    if (p.inde ? f.inde(p.x, p.y, m) : !f.inde(p.x, p.y, -m)) return false;
    if (maaKrydse) {
      p.inde = !p.inde;
      if (p.inde) f.skubInd(p, m); else f.skubUd(p, m);
      return true;
    }
    p.x = x; p.y = y; p.v += Math.PI + (Math.random() - 0.5) * 1.6;
    if (p.inde) f.skubInd(p, m); else f.skubUd(p, m);
    return false;
  }

  /* ── Tegning ───────────────────────────────────────── */
  tegn(ctx, tid, ude) {
    const { x, y, b, h } = this.felt;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, b, h); ctx.clip();
    ctx.translate(x + b / 2, y + h / 2); ctx.scale(this.skala, this.skala);
    ctx.lineJoin = 'round';
    if (this.celle.type === 'blod') this.tegnBlod(ctx); else this.tegnPlante(ctx);
    this.tegnPartikler(ctx);
    this.tegnPile(ctx, tid, ude);
    if (this.celle.type === 'blod') this.navneBlod(ctx); else this.navnePlante(ctx);
    ctx.restore();
  }

  tegnBlod(ctx) {
    const p = this.form.omrids(), n = p.length;
    if (!this.celle.sprunget) {
      sti(ctx, p); ctx.closePath();
      ctx.fillStyle = '#F6A9A6'; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = '#A3202B'; ctx.stroke();
      return;
    }
    /* Hæmoglobinet flyder ud; membranen bliver tilbage som en tom skal. */
    const t = Math.min(1, this.brud / 3), R = this.form.R, r = R * (1 + 0.7 * t);
    const g = ctx.createRadialGradient(R * 0.25 * t, -R * 0.2 * t, 0, R * 0.25 * t, -R * 0.2 * t, r);
    g.addColorStop(0, `rgba(226,72,72,${0.5 - 0.27 * t})`); g.addColorStop(1, 'rgba(226,72,72,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(R * 0.25 * t, -R * 0.2 * t, r, 0, TAU); ctx.fill();
    const hul = Math.round(8 + 38 * Math.min(1, this.brud / 0.5)), start = 215;
    sti(ctx, Array.from({ length: n - hul }, (_, i) => p[(start + hul + i) % n]));
    ctx.lineWidth = 4; ctx.strokeStyle = '#A3202B'; ctx.stroke();
  }

  tegnPlante(ctx) {
    const f = this.form, { b, h, tyk } = VAEG;
    vaegSti(ctx, b + tyk, h + tyk, 32, f.bue); vaegSti(ctx, b, h, 24, f.bue);
    ctx.fillStyle = '#A9CF83'; ctx.fill('evenodd');
    ctx.lineWidth = 2; ctx.strokeStyle = '#3F6B22'; ctx.stroke();

    ctx.beginPath();
    if (f.bue) vaegSti(ctx, f.b - 3, f.h - 3, f.r, f.bue); else ctx.roundRect(-f.b + 3, -f.h + 3, 2 * f.b - 6, 2 * f.h - 6, f.r);
    ctx.fillStyle = '#E9F4D6'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#A3202B'; ctx.stroke();

    /* Saftrummet fylder det meste af cellen og skrumper med den. */
    const sb = f.b * 0.74, sh = f.h * 0.72, sx = f.b * 0.13;
    ctx.beginPath(); ctx.roundRect(sx - sb, -sh, 2 * sb, 2 * sh, Math.min(sh, f.r + 14));
    ctx.fillStyle = '#D3E9F3'; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = '#6E97A8'; ctx.stroke();
    const k = 26 * Math.min(1, f.h / 110);
    ctx.beginPath(); ctx.arc(-f.b * 0.78, f.h * 0.1, k, 0, TAU); ctx.fillStyle = '#D9C9F5'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
  }

  tegnPartikler(ctx) {
    ctx.beginPath();
    for (const p of this.vand) { ctx.moveTo(p.x + 3.4, p.y); ctx.arc(p.x, p.y, 3.4, 0, TAU); }
    ctx.fillStyle = VAND; ctx.fill();
    ctx.beginPath();
    for (const p of this.salt) ctx.rect(p.x - 4.5, p.y - 4.5, 9, 9);
    ctx.fillStyle = SALT; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = INK; ctx.stroke();
  }

  /* Pilene viser vandets nettostrøm og bliver mindre, efterhånden som den aftager. */
  tegnPile(ctx, tid, ude) {
    if (iRo(this.celle, ude)) return;
    const d = drivkraft(this.celle, ude), st = 0.65 + 0.6 * Math.min(1, Math.sqrt(Math.abs(d) / 300));
    for (const a of this.form.pile) {
      const k = this.form.kant(a), fase = this.rolig ? 0.5 : (tid * 0.9) % 1;
      const ud = 34 - 28 * (d > 0 ? fase : 1 - fase) + (this.celle.type === 'plante' ? VAEG.tyk : 0);
      ctx.save();
      ctx.globalAlpha = this.rolig ? 1 : 0.35 + 0.65 * Math.sin(fase * Math.PI);
      ctx.translate(k.x + k.nx * ud, k.y + k.ny * ud);
      ctx.rotate(Math.atan2(k.ny, k.nx) + (d > 0 ? Math.PI : 0)); ctx.scale(st, st);
      ctx.beginPath();
      [[16, 0], [0, 12], [0, 5], [-15, 5], [-15, -5], [0, -5], [0, -12]].forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath(); ctx.fillStyle = '#5CC1F2'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
      ctx.restore();
    }
  }

  tekst(ctx, t, x, y, { anker = 'center', px = 13, fed = 600 } = {}) {
    const s = px / this.skala;
    ctx.font = `${fed} ${s}px Archivo, system-ui, sans-serif`;
    ctx.textAlign = anker; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4.5 / this.skala; ctx.strokeStyle = 'rgba(255,253,247,.93)'; ctx.strokeText(t, x, y);
    ctx.fillStyle = INK; ctx.fillText(t, x, y);
  }
  peg(ctx, t, x0, y0, x1, y1, anker) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
    ctx.lineWidth = 1.5 / this.skala; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(x0, y0, 2.6 / this.skala, 0, TAU); ctx.fillStyle = INK; ctx.fill();
    this.tekst(ctx, t, x1 + (anker === 'left' ? 4 : anker === 'right' ? -4 : 0), y1, { anker });
  }
  overskrift(ctx) {
    this.tekst(ctx, CELLER[this.celle.type].navn, -this.B + 14 / this.skala, -this.H + 18 / this.skala, { anker: 'left', px: 15, fed: 700 });
  }
  navneBlod(ctx) {
    this.overskrift(ctx);
    const f = this.form, x = f.R * 0.62, y = f.h(x), yb = Math.min(this.H - 16 / this.skala, y + 48);
    this.peg(ctx, this.celle.sprunget ? 'Sprængt membran' : 'Cellemembran', x, y, x + 20, yb, x + 20 + 105 / this.skala > this.B ? 'right' : 'left');
    if (this.celle.sprunget) this.tekst(ctx, 'Hæmoglobin siver ud', 0, 0);
  }
  navnePlante(ctx) {
    this.overskrift(ctx);
    const f = this.form, yb = Math.min(this.H - 14 / this.skala, VAEG.h + VAEG.tyk + 32);
    this.peg(ctx, 'Cellevæg', 130, VAEG.h + VAEG.tyk / 2, 150, yb, 'left');
    this.peg(ctx, 'Cellemembran', -f.b * 0.35, f.h + f.bue - 3, -110, yb, 'right');
    this.tekst(ctx, 'Saftrum', f.b * 0.13, 0);
    this.tekst(ctx, 'Kerne', -f.b * 0.78, f.h * 0.1 + 26 * Math.min(1, f.h / 110) + 11 / this.skala);
    if (f.b < VAEG.b * 0.86) this.tekst(ctx, 'Væske udefra', 0, -(f.h + VAEG.h) / 2, { px: 12 });
    const P = turgor(this.celle);
    if (P < 0.8) return;
    /* Væggens modtryk: brede pile indad fra væggens inderside. */
    const l = 12 + 20 * Math.min(1, P / 7);
    for (const [x, y, v] of [[-150, -VAEG.h, 90], [150, -VAEG.h, 90], [150, VAEG.h, -90], [-150, VAEG.h, -90]]) {
      ctx.save(); ctx.translate(x, y + Math.sign(y) * f.bue * 0.6); ctx.rotate(v * Math.PI / 180);
      ctx.beginPath(); ctx.moveTo(4 + l, 0); ctx.lineTo(4, 11); ctx.lineTo(4, -11); ctx.closePath();
      ctx.fillStyle = '#3F6B22'; ctx.fill(); ctx.restore();
    }
    this.tekst(ctx, 'Væggen presser igen', f.b * 0.13, -f.h * 0.72 + 14 / this.skala, { px: 12 });
  }
}

function sti(ctx, p) { ctx.beginPath(); p.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); }
/* Afrundet rektangel, hvis sider buer ud. Den første sti begynder forfra. */
function vaegSti(ctx, b, h, r, bue) {
  if (r === 32) ctx.beginPath();
  const u = 2 * bue;
  ctx.moveTo(-b + r, -h);
  ctx.quadraticCurveTo(0, -h - u, b - r, -h); ctx.quadraticCurveTo(b, -h, b, -h + r);
  ctx.quadraticCurveTo(b + u, 0, b, h - r); ctx.quadraticCurveTo(b, h, b - r, h);
  ctx.quadraticCurveTo(0, h + u, -b + r, h); ctx.quadraticCurveTo(-b, h, -b, h - r);
  ctx.quadraticCurveTo(-b - u, 0, -b, -h + r); ctx.quadraticCurveTo(-b, -h, -b + r, -h);
  ctx.closePath();
}
