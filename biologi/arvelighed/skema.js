// Fanen «Krydsningsskema»: eleven udfylder skemaet felt for felt eller lader
// lodtrækningen gøre det. Søjlerne viser, hvad der faktisk kom ud, og når alle
// fire felter er fyldt, ses også det forventede (stiplet).
import { ikon, ny } from './figur.js';
import { EGENSKABER, kryds, faenotype, forventet, genoHTML } from './model.js';

const el = id => document.getElementById(id);
const lod = () => Math.random() < 0.5 ? 0 : 1;
const pct = v => Math.round(v * 100);
const dom = html => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent; };

function symbol(egenskab, geno, klasse){
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-25 -25 50 50');
  svg.setAttribute('class', klasse);
  svg.setAttribute('aria-hidden', 'true');
  ikon(svg, egenskab, geno);
  return svg;
}

export function startSkema(hent){
  let s, e, felter, antal, aabne, flok;

  function nulstil(){
    s = hent();
    e = EGENSKABER[s.egenskab];
    felter = kryds(s.mor, s.far);
    antal = [0, 0, 0, 0];
    aabne = new Set();
    flok = [];
    bygSkema();
    document.querySelectorAll('[data-lod]').forEach(b => {
      const n = +b.dataset.lod;
      b.textContent = `${n} ${e.antal[n === 1 ? 0 : 1]}`;
    });
    tegn();
  }

  // en kønscelle i skemaets kant, farvet efter forælderen
  function celle(th, p, allel){
    const span = th.appendChild(document.createElement('span'));
    span.className = 'koenscelle ' + p;
    // eget span om teksten, ellers kan <sup> ikke løftes i flex-cirklen
    span.innerHTML = `<span>${allel === 'Y' ? 'Y' : genoHTML(allel, e.x)}</span>`;
  }

  function bygSkema(){
    const t = el('s-tabel');
    t.innerHTML = '';
    const top = t.insertRow();
    const hjoerne = top.appendChild(document.createElement('td'));
    hjoerne.className = 'hjoerne';
    hjoerne.innerHTML = `<span>${e.saed} →</span><span>${e.aeg} ↓</span>`;
    for (let k = 0; k < 2; k++){
      const th = top.appendChild(document.createElement('th'));
      th.scope = 'col';
      celle(th, 'far', s.far[k]);
    }
    for (let r = 0; r < 2; r++){
      const rk = t.insertRow();
      const th = rk.appendChild(document.createElement('th'));
      th.scope = 'row';
      celle(th, 'mor', s.mor[r]);
      for (let k = 0; k < 2; k++){
        const knap = rk.insertCell().appendChild(document.createElement('button'));
        knap.type = 'button';
        knap.dataset.felt = r * 2 + k;
        knap.addEventListener('click', () => { aabne.add(r * 2 + k); flok = []; tegn(); });
      }
    }
  }

  function tegnFelter(ramt){
    el('s-tabel').querySelectorAll('[data-felt]').forEach(knap => {
      const i = +knap.dataset.felt, f = felter[i];
      knap.textContent = '';
      knap.classList.toggle('ramt', ramt.has(i));
      if (!aabne.has(i)){
        knap.textContent = '?';
        knap.className = 'tom';
        knap.setAttribute('aria-label', `Udfyld feltet ${dom(genoHTML(f.aeg, e.x))} og ${dom(genoHTML(f.saed, e.x))}`);
        return;
      }
      knap.classList.remove('tom');
      knap.append(symbol(s.egenskab, f.barn, 'ikon'));
      const g = knap.appendChild(document.createElement('span'));
      g.className = 'geno';
      g.innerHTML = genoHTML(f.barn, e.x);
      if (antal[i]){
        const n = knap.appendChild(document.createElement('span'));
        n.className = 'gange';
        n.textContent = '×' + antal[i];
      }
      knap.setAttribute('aria-label',
        `${g.textContent}, ${faenotype(s.egenskab, f.barn).navn}${antal[i] ? `, ${antal[i]} afkom` : ''}`);
    });
  }

  function optaelling(){
    const sum = {};
    Object.keys(e.faenotyper).forEach(id => sum[id] = 0);
    felter.forEach((f, i) => sum[faenotype(s.egenskab, f.barn).id] += antal[i]);
    return sum;
  }

  function tegnGraf(sum, total, ventet){
    const svg = el('s-graf');
    svg.textContent = '';
    const ids = Object.keys(e.faenotyper);
    const B = 420, H = 232, raekke = Math.min(76, (H - 22) / ids.length);
    const X = v => 52 + v * 300;
    const luft = (H - 22 - raekke * ids.length) / 2;
    ids.forEach((id, i) => {
      const y = luft + i * raekke;
      // et eksempel med den fænotype, til symbolet
      const geno = { dom: 'AA', rec: 'aa', 'pige-dom': 'AA', 'pige-rec': 'aa', 'dreng-dom': 'AY', 'dreng-rec': 'aY' }[id];
      const g = ny(svg, 'g', { transform: `translate(24 ${y + raekke / 2}) scale(.72)` });
      ikon(g, s.egenskab, geno);
      ny(svg, 'text', { x: 52, y: y + raekke / 2 - 9, class: 'etiket' }, e.faenotyper[id]);
      const andel = total ? sum[id] / total : 0;
      ny(svg, 'rect', { x: X(0), y: y + raekke / 2 - 3, width: 300, height: 18, rx: 4, class: 'spor' });
      if (andel) ny(svg, 'rect', { x: X(0), y: y + raekke / 2 - 3, width: 300 * andel, height: 18, rx: 4, class: 'soejle' });
      ny(svg, 'text', { x: B - 2, y: y + raekke / 2 + 11, class: 'tal', 'text-anchor': 'end' }, total ? `${pct(andel)} %` : '–');
      if (ventet) ny(svg, 'path', { d: `M${X(ventet[id])},${y + raekke / 2 - 7} v26`, class: 'ventet' });
    });
    if (ventet) ny(svg, 'text', { x: 52, y: H - 4, class: 'note' }, '┊ stiplet streg: forventet ud fra skemaet');
    svg.setAttribute('aria-label', ids.map(id =>
      `${e.faenotyper[id]}: ${total ? pct(sum[id] / total) + ' %' : 'ingen endnu'}` +
      (ventet ? `, forventet ${pct(ventet[id])} %` : '')).join('. '));
  }

  function forklaring(sum, total, ventet){
    if (!total){
      return aabne.size < 4
        ? 'Hvad bliver afkommet i hvert felt? Gæt først, og tryk så på feltet.'
        : `Alle fire felter er lige sandsynlige. Træk nu lod, og se, om ${e.antal[1]}ene fordeler sig sådan.`;
    }
    const ord = e.antal[total === 1 ? 0 : 1];
    const mulige = ventet ? Object.keys(ventet).filter(id => ventet[id] > 0) : [];
    if (ventet && mulige.length === 1){
      return `${total} ${ord}: alle har samme fænotype. Med de forældre er der ingen anden mulighed.`;
    }
    if (total <= 12){
      const liste = Object.keys(sum).filter(id => sum[id]).map(id => `${sum[id]} × ${e.faenotyper[id]}`);
      return `${total} ${ord}: ${liste.join(' og ')}. Med så få afkom kan fordelingen let ligge langt fra den forventede.`;
    }
    return `${total} ${ord}. ${ventet
      ? 'Jo flere der er, jo tættere kommer fordelingen som regel på den forventede.'
      : 'Udfyld hele skemaet, og sammenlign med det forventede.'}`;
  }

  function tegn(ramt = new Set()){
    const sum = optaelling();
    const total = antal.reduce((a, b) => a + b, 0);
    const ventet = aabne.size === 4 ? forventet(s.egenskab, s.mor, s.far) : null;
    tegnFelter(ramt);
    tegnGraf(sum, total, ventet);
    el('s-tekst').textContent = forklaring(sum, total, ventet);

    const boks = el('s-flok');
    boks.textContent = '';
    if (flok.length){
      boks.append(flok.length === 1 ? 'Det blev til:' : 'Søskendeflokken:');
      flok.forEach(i => boks.append(symbol(s.egenskab, felter[i].barn, 'ikon')));
    }
    // fordelingen af genotyper aflæses i skemaet
    el('s-andele').innerHTML = ventet ? andele() : '';
    el('btn-udfyld').disabled = aabne.size === 4;
  }

  function andele(){
    const g = {};
    felter.forEach(f => g[f.barn] = (g[f.barn] || 0) + 25);
    return 'Forventede genotyper: ' + Object.entries(g)
      .map(([geno, p]) => `${p} % <strong>${genoHTML(geno, e.x)}</strong>`).join(' · ');
  }

  document.querySelectorAll('[data-lod]').forEach(b => b.addEventListener('click', () => {
    const n = +b.dataset.lod, ramt = new Set();
    flok = [];
    for (let j = 0; j < n; j++){
      const i = lod() * 2 + lod();
      antal[i]++;
      aabne.add(i);
      ramt.add(i);
      if (n <= 4) flok.push(i);
    }
    tegn(n <= 4 ? ramt : new Set());
  }));
  el('btn-udfyld').addEventListener('click', () => { [0, 1, 2, 3].forEach(i => aabne.add(i)); tegn(); });
  el('btn-ryd').addEventListener('click', nulstil);

  return { nulstil };
}
