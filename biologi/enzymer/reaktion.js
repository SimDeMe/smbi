// E + S → ES → EP → E + P.
// Tiden t løber fra 0 til 3, og de hele tal er de fire trin. Den store figur
// og de fire små tegnes af samme funktion, så de altid viser det samme.

const NS = 'http://www.w3.org/2000/svg';
const BLAA = [79, 195, 247], LILLA = [169, 139, 236];

// Substratets to halvdele passer præcis i lommen: den venstre er rund
// forneden, den højre spids. Derfor passer kun det rigtige stof.
const VENSTRE = 'M140,100 H200 V170 A30,30 0 0 1 140,170 Z';
const HOEJRE  = 'M200,100 H260 V170 L230,200 L200,170 Z';
const ENZYM   = 'M140,130 V170 A30,30 0 0 0 200,170 L230,200 L260,170 V130 ' +
                'C310,112 352,150 346,208 C340,276 276,302 200,302 ' +
                'C118,302 54,272 54,208 C54,150 90,112 140,130 Z';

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

function ny(foraelder, tag, attr, tekst){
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
    binding: ned ? 1 - klem((t - 1.3) / 0.4) : klem((t - 1.3) / 0.4),
    // 0 = substrat (blå), 1 = produkt (lilla)
    produkt: klem((t - 1.3) / 0.4)
  };
}

/* Bygger en figur i et svg-element og giver en funktion, der flytter den */
function figur(svg, medNavne){
  const g = ny(svg, 'g', medNavne ? { transform: 'translate(120 0)' } : {});
  const streg = { stroke: '#17211F', 'stroke-width': medNavne ? 3 : 7, 'stroke-linejoin': 'round' };
  ny(g, 'path', { d: ENZYM, fill: '#FF6A3D', ...streg });
  const v = ny(g, 'g', {}), h = ny(g, 'g', {});
  const vf = ny(v, 'path', { d: VENSTRE, ...streg });
  const hf = ny(h, 'path', { d: HOEJRE, ...streg });
  const binding = ny(g, 'rect', {
    x: 183, y: 126, width: 34, height: 14, rx: 7,
    fill: '#FFF9EE', stroke: '#17211F', 'stroke-width': medNavne ? 3 : 6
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

  return (t, reaktion) => {
    const s = tilstand(t, reaktion);
    const farve = 'rgb(' + BLAA.map((b, i) => Math.round(b + (LILLA[i] - b) * s.produkt)).join(',') + ')';
    v.setAttribute('transform', `translate(${-s.spredt} ${-s.loeft})`);
    h.setAttribute('transform', `translate(${s.spredt} ${-s.loeft})`);
    vf.setAttribute('fill', farve);
    hf.setAttribute('fill', farve);
    binding.setAttribute('transform', `translate(0 ${-s.loeft})`);
    // bindingen ses kun, når halvdelene hænger sammen
    binding.setAttribute('opacity', s.spredt > 2 ? 0 : s.binding);
    if (medNavne){
      // det aktive sted peges ud, når lommen er tom
      aktivt.setAttribute('opacity', klem((s.loeft - 50) / 40));
      stof.textContent = TEKSTER[reaktion].stof[Math.round(t)];
      stof.setAttribute('y', 118 - s.loeft * 0.8);
    }
  };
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
