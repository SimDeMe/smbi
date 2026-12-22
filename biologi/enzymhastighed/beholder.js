// Beholderen med molekyler. Ingen tegning og ingen DOM, så den også kan køres
// i en test. Alt, der har med reaktionen at gøre, regnes i «reaktionstid», som
// går fart(temp) gange så hurtigt som uret. Derfor følger både sammenstød og
// omdannelser temperaturen på samme måde som kurven i model.js.
import { REAKTIONER, OMDANNELSE, SLIP, fart, udfoldes, oedelaegges, friskeStyrker, ekstraStyrke } from './model.js';

export const AREAL = 260000;       // beholderens areal er fast; formen må ændre sig
export const R_ENZYM = 28, R_ENHED = 8;
const FART_SUBSTRAT = 150, FART_ENZYM = 28;   // enheder/s ved 37 °C
const AABNING = Math.cos(75 * Math.PI / 180); // så bredt rammer man det aktive sted
const TRIN = 1 / 60;               // længste skridt i reaktionstid
const LOFT = fart(55);             // over 55 °C virker intet enzym; kun bevægelse
const VINDUE = 60;                 // s, så langt tilbage måles hastigheden

export class Beholder {
  constructor({ t, e, s, reaktion, tilfaeldig = Math.random }){
    this.rnd = tilfaeldig;
    this.t = t; this.e = e; this.s = s; this.reaktion = reaktion;
    this.form(1.8);
    this.nyeEnzymer();
  }

  /* ── Opsætning ───────────────────────────────────────── */
  form(forhold){
    const b = this.b || 1, h = this.h || 1;
    this.b = Math.sqrt(AREAL * forhold); this.h = AREAL / this.b;
    for (const m of [...(this.enzymer || []), ...(this.substrater || []), ...(this.produkter || [])]){
      m.x *= this.b / b; m.y *= this.h / h;
    }
  }
  nytEnzym(styrke){
    const a = this.rnd() * 2 * Math.PI, m = R_ENZYM + 4;
    let x, y, forsoeg = 0;
    do {
      x = m + this.rnd() * (this.b - 2 * m); y = m + this.rnd() * (this.h - 2 * m);
    } while (++forsoeg < 60 && this.enzymer.some(z => Math.hypot(z.x - x, z.y - y) < 2.3 * R_ENZYM));
    return { x, y, retning: a, vinkel: this.rnd() * 2 * Math.PI, drej: this.rnd() < 0.5 ? -1 : 1,
      styrke, foldet: true, varig: false, ventet: 0, taerskel: 0.4 + 1.8 * this.rnd(),
      bundet: [], rest: 0 };
  }
  nyeEnzymer(){
    this.enzymer = [];
    for (const st of friskeStyrker(this.e)) this.enzymer.push(this.nytEnzym(st));
    this.substrater = []; this.produkter = [];
    this.fyldOp(false);
    this.nulstilMaaling(true);
  }
  nytSubstrat(fraKant){
    const m = R_ENHED * 2;
    let x = m + this.rnd() * (this.b - 2 * m), y = m + this.rnd() * (this.h - 2 * m);
    let retning = this.rnd() * 2 * Math.PI;
    if (fraKant){
      // vælg et sted på omkredsen og bevæg dig indad
      const p = this.rnd() * (this.b + this.h);
      if (p < this.b){ y = p < this.b / 2 ? m : this.h - m; }
      else { x = p - this.b < this.h / 2 ? m : this.b - m; }
      retning = Math.atan2(this.h / 2 - y, this.b / 2 - x) + (this.rnd() - 0.5) * 2;
    }
    return { x, y, retning, vinkel: this.rnd() * Math.PI, alder: 0 };
  }
  bundne(){ return this.enzymer.reduce((n, z) => n + z.bundet.length, 0); }
  fyldOp(fraKant){
    const maal = Math.max(0, this.s - this.bundne());
    while (this.substrater.length < maal) this.substrater.push(this.nytSubstrat(fraKant));
    this.substrater.length = maal;
  }

  /* ── Elevens valg ────────────────────────────────────── */
  saetTemp(t){ if (t !== this.t){ this.t = t; this.nulstilMaaling(false); } }
  saetSubstrat(s){ this.s = s; this.fyldOp(false); this.nulstilMaaling(true); }
  saetEnzymer(e){
    while (this.enzymer.length < e)
      this.enzymer.push(this.nytEnzym(ekstraStyrke(this.enzymer.map(z => z.styrke))));
    for (const z of this.enzymer.splice(e)) this.slip(z);
    this.e = e;
    this.fyldOp(false);
    this.nulstilMaaling(true);
  }
  saetReaktion(r){
    this.reaktion = r;
    for (const z of this.enzymer){ z.bundet = []; z.rest = 0; }
    this.substrater = []; this.produkter = [];
    this.fyldOp(false);
    this.nulstilMaaling(true);
  }

  /* ── Varmen og det enkelte enzym ─────────────────────── */
  slip(z){
    for (const m of z.bundet){
      m.x = z.x + Math.cos(z.vinkel) * (R_ENZYM + 12); m.y = z.y + Math.sin(z.vinkel) * (R_ENZYM + 12);
      m.retning = z.vinkel; this.substrater.push(m);
    }
    z.bundet = []; z.rest = 0;
  }
  // dt = Infinity: med det samme (når figuren er på pause)
  varme(dt){
    for (const z of this.enzymer){
      if (z.varig) continue;
      const varig = oedelaegges(z.styrke, this.t), ud = varig || udfoldes(z.styrke, this.t);
      if (ud === !z.foldet && !varig){ z.ventet = 0; continue; }
      z.ventet += dt;
      if (z.ventet < z.taerskel) continue;
      z.ventet = 0;
      z.varig = varig;
      if (z.foldet !== !ud){
        z.foldet = !ud;
        this.slip(z);
        this.nulstilMaaling(true);
      }
    }
  }
  virker(){ return this.enzymer.filter(z => z.foldet).length; }
  denaturerede(){ return this.e - this.virker(); }
  varigt(){ return this.enzymer.filter(z => z.varig).length; }
  iGang(){ return this.enzymer.filter(z => z.rest > 0).length; }
  /* genskab en delt tilstand: de mindst varmetålende er gået i stykker */
  skad(antal){
    [...this.enzymer].sort((a, b) => a.styrke - b.styrke).slice(0, antal)
      .forEach(z => { this.slip(z); z.foldet = false; z.varig = true; });
    this.nulstilMaaling(true);
  }

  /* ── Målingen: tæl reaktioner, fra der sidst blev ændret noget ── */
  nulstilMaaling(indsving){
    // nye mængder skal nå at falde til ro; temperaturen ændrer kun farten
    this.indsving = indsving ? 1.5 * OMDANNELSE : (this.indsving || 0);
    this.ur = 0; this.haendelser = [];
  }
  maaling(){
    const tid = Math.min(this.ur, VINDUE), antal = this.haendelser.length;
    if (!this.virker()) return { klar: this.ur > 2, tid, antal: 0, prMin: 0 };
    return { klar: tid >= 5 && antal >= 8 || tid >= 30, tid, antal, prMin: tid ? 60 * antal / tid : 0 };
  }

  /* ── Tidens gang ─────────────────────────────────────── */
  skridt(dt){
    this.varme(dt);
    const f = Math.min(LOFT, fart(this.t)), n = Math.max(1, Math.ceil(dt * f / TRIN - 1e-9));
    for (let i = 0; i < n; i++) this.lille(dt * f / n, dt / n);
    // produkterne tones ud i almindelig tid, så de kan ses i enhver temperatur
    for (const p of this.produkter) p.alder += dt;
    this.produkter = this.produkter.filter(p => p.alder < 1.6);
    for (const m of this.substrater) m.alder += dt;
  }
  // uro: hvor meget retningen svinger. Den følger kvadratroden af tiden, så
  // banerne ligner hinanden, uanset hvor langt et skridt er
  flyt(m, d, fart, r, uro){
    const afstand = fart * d;
    if (uro) m.retning += (this.rnd() - 0.5) * uro * Math.sqrt(d / TRIN);
    let dx = Math.cos(m.retning) * afstand, dy = Math.sin(m.retning) * afstand;
    if (m.x + dx < r && dx < 0 || m.x + dx > this.b - r && dx > 0) dx = -dx;
    if (m.y + dy < r && dy < 0 || m.y + dy > this.h - r && dy > 0) dy = -dy;
    m.retning = Math.atan2(dy, dx);
    m.x = Math.max(r, Math.min(this.b - r, m.x + dx));
    m.y = Math.max(r, Math.min(this.h - r, m.y + dy));
  }
  lille(d, ur){
    if (this.indsving > 0) this.indsving -= d;
    else this.ur += ur;
    const { pladser } = REAKTIONER[this.reaktion];
    const rS = pladser === 1 ? 11 : R_ENHED;

    for (const z of this.enzymer){
      this.flyt(z, d, FART_ENZYM, R_ENZYM + 2, 0.35);
      z.vinkel += z.drej * 0.35 * d;
      if (z.rest > 0 && (z.rest -= d) <= 0) this.faerdig(z);
      else if (pladser === 2 && z.bundet.length === 1 && this.rnd() < SLIP / OMDANNELSE * d) this.slip(z);
    }
    // enzymerne skubber til hinanden
    for (let i = 0; i < this.enzymer.length; i++) for (let j = i + 1; j < this.enzymer.length; j++){
      const a = this.enzymer[i], b = this.enzymer[j];
      const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, o = 2 * R_ENZYM + 4 - l;
      if (o <= 0) continue;
      a.x -= dx / l * o / 2; a.y -= dy / l * o / 2; b.x += dx / l * o / 2; b.y += dy / l * o / 2;
    }
    for (const p of this.produkter) this.flyt(p, d, FART_SUBSTRAT * 0.8, R_ENHED, 0);

    for (let i = this.substrater.length - 1; i >= 0; i--){
      const m = this.substrater[i];
      this.flyt(m, d, FART_SUBSTRAT, pladser === 1 ? 2 * R_ENHED : R_ENHED, 0.5);
      m.vinkel += 1.2 * d;
      for (const z of this.enzymer){
        const dx = m.x - z.x, dy = m.y - z.y, l = Math.hypot(dx, dy) || 1;
        if (l >= R_ENZYM + rS) continue;
        const cos = (dx * Math.cos(z.vinkel) + dy * Math.sin(z.vinkel)) / l;
        if (z.foldet && z.bundet.length < pladser && cos > AABNING){
          m.fra = { x: dx, y: dy }; m.tid = 0;
          z.bundet.push(m);
          this.substrater.splice(i, 1);
          if (z.bundet.length === pladser) z.rest = OMDANNELSE;
        } else {
          // passer ikke eller optaget: prel af
          m.x = z.x + dx / l * (R_ENZYM + rS); m.y = z.y + dy / l * (R_ENZYM + rS);
          m.retning = Math.atan2(dy, dx) + (this.rnd() - 0.5) * 2;
        }
        break;
      }
    }
    for (const z of this.enzymer) for (const m of z.bundet) m.tid += d;
  }
  faerdig(z){
    const { pladser } = REAKTIONER[this.reaktion];
    const c = Math.cos(z.vinkel), s = Math.sin(z.vinkel);
    const sted = y => ({ x: z.x + c * (R_ENZYM + 10) - s * y, y: z.y + s * (R_ENZYM + 10) + c * y });
    if (pladser === 1) for (const g of [-1, 1])
      this.produkter.push({ ...sted(g * 11), retning: z.vinkel + g * 0.5, vinkel: 0, alder: 0, par: false });
    else this.produkter.push({ ...sted(0), retning: z.vinkel, vinkel: z.vinkel + Math.PI / 2, alder: 0, par: true });
    z.bundet = []; z.rest = 0;
    if (this.indsving <= 0){
      this.haendelser.push(this.ur);
      while (this.haendelser[0] < this.ur - VINDUE) this.haendelser.shift();
    }
    this.fyldOp(true);
  }
}
