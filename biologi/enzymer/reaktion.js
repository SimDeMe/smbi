// E + S → ES → EP → E + P.
// Tiden t løber fra 0 til 3, og de hele tal er de fire trin. Den store figur
// og de fire små tegnes af samme funktion, så de altid viser det samme.

const NS = 'http://www.w3.org/2000/svg';
// Farveregel på alle niveauer (C, B og A): farven viser, hvilket stof eller
// hvilken byggesten det er, og skifter ikke i reaktionen. Det er bindingen,
// der kommer eller går.
export const STOF = {
  galaktose: '#4FC3F7', glukose: '#FFD23F',   // også de to stoffer i reaktionen
  aminosyre: '#A98BEC', glycerol: '#9BD66B', fedtsyre: '#FFD23F',
  haemmer: '#0FA593',                          // hæmmeren på B-niveau (fanen Hæmning)
  cofaktor: '#D9A066'                          // cofaktoren på B-niveau (fanen Virkemåde)
};
const KORAL = [255, 106, 61], GRAA = [194, 203, 198];
const bland = (a, b, k) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',') + ')';

// Substratets to halvdele passer præcis i lommen: den venstre er rund
// forneden, den højre spids. Derfor passer kun det rigtige stof.
export const VENSTRE = 'M140,100 H200 V170 A30,30 0 0 1 140,170 Z';
export const HOEJRE  = 'M200,100 H260 V170 L230,200 L200,170 Z';
// En hæmmer ligner substratet: den har den samme underkant, så den passer i
// lommen, men den er ét stykke med en anden top og kan derfor ikke spaltes.
export const HAEMMER = 'M140,112 L170,92 H230 L260,112 V170 L230,200 L200,170 A30,30 0 0 1 140,170 Z';
// De to former har de samme kommandoer, så den ene kan glide over i den
// anden, når enzymet denaturerer.
const ENZYM   = 'M140,130 L140,170 A30,30 0 0 0 200,170 L230,200 L260,170 L260,130 ' +
                'C310,112 352,150 346,208 C340,276 276,302 200,302 ' +
                'C118,302 54,272 54,208 C54,150 90,112 140,130 Z';
const UDFOLDET = 'M104,156 L156,164 A55,28 0 0 0 190,148 L212,184 L300,150 L262,122 ' +
                'C306,128 380,168 350,228 C322,268 318,240 258,288 ' +
                'C190,312 106,300 60,248 C24,190 108,196 104,156 Z';
const TAL = /-?\d+(\.\d+)?/g;
const MAAL = UDFOLDET.match(TAL).map(Number);
export function enzymform(skade){
  let i = 0;
  // afrundes uden decimalnul, for buens flag skal stå som 0 eller 1
  return ENZYM.replace(TAL, n => Math.round((+n + (MAAL[i++] - n) * skade) * 10) / 10);
}

const TEKSTER = {
  ned: {
    trin: [
      'Substratet bevæger sig tilfældigt rundt og rammer enzymets aktive sted.',
      'Substratet sidder i det aktive sted. Det kaldes et enzym-substrat-kompleks (ES).',
      'Enzymet har spaltet substratet. Produkterne sidder stadig i det aktive sted (EP).',
      'Produkterne slipper. Enzymet er uændret og klar til et nyt substrat.'
    ],
    stof: ['Substrat', 'Substrat', 'Produkter', 'Produkter'],
    eksempel: 'Eksempel: enzymet laktase spalter mælkesukker (laktose) til glukose og galaktose.'
  },
  op: {
    trin: [
      'To substrater bevæger sig tilfældigt rundt og rammer enzymets aktive sted.',
      'Begge substrater sidder i det aktive sted. Det kaldes et enzym-substrat-kompleks (ES).',
      'Enzymet har samlet dem. Produktet sidder stadig i det aktive sted (EP).',
      'Produktet slipper. Enzymet er uændret og klar til to nye substrater.'
    ],
    stof: ['Substrater', 'Substrater', 'Produkt', 'Produkt'],
    eksempel: 'Eksempel: enzymet DNA-ligase samler to stykker DNA til ét.'
  }
};
const FORMLER = ['E + S', 'ES', 'EP', 'E + P'];

const klem = x => Math.max(0, Math.min(1, x));
const blidt = x => { const k = klem(x); return k * k * (3 - 2 * k); };

export function ny(foraelder, tag, attr, tekst){
  const n = document.createElementNS(NS, tag);
  for (const k in attr) n.setAttribute(k, attr[k]);
  if (tekst !== undefined) n.textContent = tekst;
  foraelder.appendChild(n);
  return n;
}

/* Hvor stofferne er på tidspunktet t */
function tilstand(t, reaktion){
  const ned = reaktion === 'ned';
  return {
    // højden over lommen
    loeft: t < 1 ? 95 * (1 - blidt(t)) : t > 2 ? 95 * blidt(t - 2) : 0,
    // hvor langt de to halvdele er fra hinanden
    spredt: ned ? 55 * blidt(t - 2) : 55 * (1 - blidt(t)),
    // 1 når der er en kemisk binding mellem dem
    binding: ned ? 1 - klem((t - 1.3) / 0.4) : klem((t - 1.3) / 0.4)
  };
}

/* Bygger en figur i et svg-element og giver en funktion, der flytter den.
   skade (0-1) folder enzymet ud, ryst forskyder det frie stof. */
export function figur(svg, medNavne, tyk = medNavne ? 3 : 7){
  const g = ny(svg, 'g', medNavne ? { transform: 'translate(120 0)' } : {});
  const streg = { stroke: '#17211F', 'stroke-width': tyk, 'stroke-linejoin': 'round' };
  const enzym = ny(g, 'path', { d: ENZYM, fill: '#FF6A3D', ...streg });
  let sidsteSkade = 0;
  const v = ny(g, 'g', {}), h = ny(g, 'g', {});
  ny(v, 'path', { d: VENSTRE, fill: STOF.galaktose, ...streg });
  ny(h, 'path', { d: HOEJRE, fill: STOF.glukose, ...streg });
  const binding = ny(g, 'rect', {
    x: 183, y: 126, width: 34, height: 14, rx: 7,
    fill: '#FFF9EE', stroke: '#17211F', 'stroke-width': medNavne ? 3 : Math.min(6, tyk)
  });

  let aktivt, stof;
  if (medNavne){
    ny(g, 'text', { x: 200, y: 262, class: 'navn', 'text-anchor': 'middle' }, 'Enzym');
    aktivt = ny(g, 'g', {});
    ny(aktivt, 'path', { d: 'M22,150 L160,166', stroke: '#17211F', 'stroke-width': 2, fill: 'none' });
    ny(aktivt, 'circle', { cx: 160, cy: 166, r: 4, fill: '#17211F' });
    ny(aktivt, 'text', { x: 18, y: 145, class: 'navn', 'text-anchor': 'end' }, 'Aktivt sted');
    stof = ny(g, 'text', { x: 334, class: 'navn' });
  }

  const tegn = (t, reaktion, skade = 0, ryst = null) => {
    const s = tilstand(t, reaktion);
    if (skade !== sidsteSkade){
      sidsteSkade = skade;
      enzym.setAttribute('d', enzymform(skade));
      enzym.setAttribute('fill', bland(KORAL, GRAA, skade));
    }
    const dx = ryst ? ryst.x : 0, dy = ryst ? ryst.y : 0;
    v.setAttribute('transform', `translate(${dx - s.spredt} ${dy - s.loeft})`);
    h.setAttribute('transform', `translate(${dx + s.spredt} ${dy - s.loeft})`);
    binding.setAttribute('transform', `translate(${dx} ${dy - s.loeft})`);
    // bindingen ses kun, når halvdelene hænger sammen
    binding.setAttribute('opacity', s.spredt > 2 ? 0 : s.binding);
    if (medNavne){
      // det aktive sted peges ud, når lommen er tom
      aktivt.setAttribute('opacity', klem((s.loeft - 50) / 40));
      stof.textContent = TEKSTER[reaktion].stof[Math.round(t)];
      stof.setAttribute('y', 118 - s.loeft * 0.8);
    }
  };
  tegn.stof = [v, h];   // B-niveauet sætter ladninger på de to halvdele
  return tegn;
}

function html(tag, foraelder){
  const n = document.createElement(tag);
  foraelder.appendChild(n);
  return n;
}

export function startForloeb(naarReaktionSkiftes){
  const el = id => document.getElementById(id);
  const roligt = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const stor = figur(el('scene'), true);

  let reaktion = 'ned';
  let t = 0, maal = 0;
  let afspiller = false, ventetid = 0, sidste = null, billede = null;

  // de fire små trin, som også er knapper
  const smaa = FORMLER.map((formel, i) => {
    const li = html('li', el('trin'));
    const knap = html('button', li);
    knap.type = 'button';
    const svg = ny(knap, 'svg', { viewBox: '40 0 320 310', 'aria-hidden': 'true' });
    knap.appendChild(document.createTextNode(formel));
    knap.addEventListener('click', () => { saetAfspil(false); gaaTil(i); });
    return { knap, tegn: figur(svg, false) };
  });

  function vis(){
    stor(t, reaktion);
    const trin = Math.round(maal);
    const tekst = TEKSTER[reaktion].trin[trin];
    if (el('tekst').textContent !== tekst) el('tekst').textContent = tekst;
    smaa.forEach((s, i) => {
      if (i === trin) s.knap.setAttribute('aria-current', 'step');
      else s.knap.removeAttribute('aria-current');
    });
  }

  function gaaTil(i){
    maal = i;
    if (roligt) t = i;
    koer();
  }
  // efter sidste trin kommer der et nyt substrat: spring til starten
  function naeste(){
    if (maal >= 3){ t = maal = 0; koer(); }
    else gaaTil(maal + 1);
  }
  function forrige(){
    if (maal <= 0){ t = maal = 3; koer(); }
    else gaaTil(maal - 1);
  }

  function saetAfspil(til){
    afspiller = til;
    ventetid = 0.5;
    el('btn-afspil').setAttribute('aria-pressed', til ? 'true' : 'false');
    el('btn-afspil').textContent = til ? 'Pause' : 'Afspil';
    if (til) koer();
  }

  function koer(){
    vis();
    if (billede === null){ sidste = null; billede = requestAnimationFrame(loekke); }
  }
  function loekke(nu){
    const dt = sidste === null ? 0 : Math.min(0.05, (nu - sidste) / 1000);
    sidste = nu;
    if (t !== maal){
      const skridt = dt / 0.9;                       // 0,9 s pr. trin
      t = Math.abs(maal - t) <= skridt ? maal : t + Math.sign(maal - t) * skridt;
      if (t === maal) ventetid = 1.8;
    } else if (afspiller){
      ventetid -= dt;
      if (ventetid <= 0){ ventetid = 1.8; naeste(); }
    }
    vis();
    billede = (t !== maal || afspiller) ? requestAnimationFrame(loekke) : null;
  }

  function saetReaktion(valg){
    const skift = valg !== reaktion;
    reaktion = valg;
    document.querySelectorAll('[data-reaktion]').forEach(b =>
      b.setAttribute('aria-pressed', b.dataset.reaktion === reaktion ? 'true' : 'false'));
    el('eksempel').textContent = TEKSTER[reaktion].eksempel;
    if (skift) t = maal = 0;
    smaa.forEach((s, i) => s.tegn(i, reaktion));
    vis();
  }

  el('btn-forrige').addEventListener('click', () => { saetAfspil(false); forrige(); });
  el('btn-naeste').addEventListener('click', () => { saetAfspil(false); naeste(); });
  el('btn-afspil').addEventListener('click', () => saetAfspil(!afspiller));
  document.querySelectorAll('[data-reaktion]').forEach(b =>
    b.addEventListener('click', () => { saetReaktion(b.dataset.reaktion); naarReaktionSkiftes(reaktion); }));

  saetReaktion('ned');
  return { saetReaktion, stop: () => saetAfspil(false) };
}
