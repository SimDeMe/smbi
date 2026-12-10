// Fanen «Krydsningsskema» i trinform. Først skemaet med begrebernes eksempel
// (albinisme, Aa × Aa), som eleven selv udfylder; så den forventede fordeling,
// lodtrækning med fire og med mange børn, to opgaver med andre forældre (bærer ×
// albinisme og X-bundet farvesyn) og til sidst «Prøv selv».
//
// Søjlerne viser, hvad der faktisk kom ud af lodtrækningen; den stiplede streg
// er det forventede ud fra skemaet.
import { ikon, ikonSVG, ny } from './figur.js';
import { EGENSKABER, kryds, faenotype, forventet, genoHTML } from './model.js';
import { trinramme, knap, raekke } from './trinramme.js';

const el = id => document.getElementById(id);
const lod = () => Math.random() < 0.5 ? 0 : 1;
const pct = v => Math.round(v * 100);
const ren = html => html.replace(/<[^>]+>/g, '');

const TRIN = [
  { kort: 'Skemaet', titel: 'Krydsningsskemaet' },
  { kort: 'Udfyld', titel: 'Udfyld skemaet', opgave: true },
  { kort: 'Forventet', titel: 'Hvor mange får albinisme?', opgave: true },
  { kort: 'Fire børn', titel: 'En familie med fire børn' },
  { kort: 'Mange børn', titel: 'Mange børn' },
  { kort: 'Aa × aa', titel: 'Mor er bærer, far har albinisme', opgave: true },
  { kort: 'Farvesyn', titel: 'Farvesyn', opgave: true },
  { kort: 'Prøv selv', titel: 'Prøv selv' }
];
const PROEV = TRIN.length - 1;
const PROCENTER = [0, 25, 50, 75, 100];

/* et skema: forældre, hvilke felter der er åbne, og hvor mange afkom der er trukket i hvert */
function nytSkema(egenskab, mor, far){
  return { egenskab, mor, far, felter: kryds(mor, far), aabne: new Set(), antal: [0, 0, 0, 0], flok: [],
    valgt: 0, forkert: new Map(), spg: new Set(), spgLoest: false };
}

export function startSkema({ skrivTrin, skrivKryds, videre }){
  const ramme = trinramme(el('del-skema'), {
    navn: 'Krydsningsskemaet', trin: TRIN, naarTrin: skrivTrin,
    videre: { tekst: 'Stamtavler ›', gaa: videre }
  });
  const figurBoks = el('del-skema').querySelector('.s-figur');

  // trin 1-5 bruger samme skema (Aa × Aa); opgaverne og «Prøv selv» har hver sit
  const hoved = nytSkema('albinisme', 'Aa', 'Aa');
  const bxa = nytSkema('albinisme', 'Aa', 'aa');
  const xsk = nytSkema('farvesyn', 'Aa', 'AY');
  const selv = nytSkema('blomst', 'Aa', 'Aa');
  const fire = { familier: 0, treEn: 0 };
  let s = hoved;                 // det skema, der vises
  let tilstand = 'lukket';       // lukket, udfyld (eleven vælger genotyper) eller frit (klik åbner)

  /* ── skemaet ─────────────────────────────────────────── */
  const e = () => EGENSKABER[s.egenskab];

  function celle(th, p, allel){
    const span = th.appendChild(document.createElement('span'));
    span.className = 'koenscelle ' + p;
    span.innerHTML = `<span>${allel === 'Y' ? 'Y' : genoHTML(allel, e().x)}</span>`;
  }

  let bygget = null;
  function bygSkema(){
    const t = el('s-tabel');
    t.innerHTML = '';
    const top = t.insertRow();
    const hjoerne = top.appendChild(document.createElement('td'));
    hjoerne.className = 'hjoerne';
    hjoerne.innerHTML = `<span>${e().saed} →</span><span>${e().aeg} ↓</span>`;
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
        const knap_ = rk.insertCell().appendChild(document.createElement('button'));
        knap_.type = 'button';
        knap_.dataset.felt = r * 2 + k;
        knap_.addEventListener('click', () => klikFelt(r * 2 + k));
      }
    }
    bygget = s;
  }

  function klikFelt(i){
    if (tilstand === 'udfyld'){
      if (s.aabne.has(i)) return;
      s.valgt = i;
      ramme.svar('');
      opdater();
    } else if (tilstand === 'frit'){
      s.aabne.add(i);
      s.flok = [];
      opdater();
    }
  }

  function tegnFelter(ramt){
    el('s-tabel').querySelectorAll('[data-felt]').forEach(b => {
      const i = +b.dataset.felt, f = s.felter[i];
      b.textContent = '';
      b.className = '';
      b.disabled = tilstand === 'lukket' || (tilstand === 'udfyld' && s.aabne.has(i));
      b.classList.toggle('ramt', ramt.has(i));
      const hvad = `${ren(genoHTML(f.aeg, e().x))} og ${f.saed === 'Y' ? 'Y' : ren(genoHTML(f.saed, e().x))}`;
      if (!s.aabne.has(i)){
        b.textContent = '?';
        b.classList.add('tom');
        const valgt = tilstand === 'udfyld' && s.valgt === i;
        b.classList.toggle('valgt', valgt);
        if (tilstand === 'udfyld') b.setAttribute('aria-pressed', valgt ? 'true' : 'false');
        else b.removeAttribute('aria-pressed');
        b.setAttribute('aria-label', `Feltet med ${hvad}` + (tilstand === 'lukket' ? '' : ': ikke udfyldt'));
        return;
      }
      b.removeAttribute('aria-pressed');
      b.append(ikonSVG(s.egenskab, f.barn, 'ikon'));
      const g = b.appendChild(document.createElement('span'));
      g.className = 'geno';
      g.innerHTML = genoHTML(f.barn, e().x);
      if (s.antal[i]){
        const n = b.appendChild(document.createElement('span'));
        n.className = 'gange';
        n.textContent = '×' + s.antal[i];
      }
      b.setAttribute('aria-label',
        `${g.textContent}, ${faenotype(s.egenskab, f.barn).navn}${s.antal[i] ? `, ${s.antal[i]} afkom` : ''}`);
    });
  }

  function optaelling(){
    const sum = {};
    Object.keys(e().faenotyper).forEach(id => sum[id] = 0);
    s.felter.forEach((f, i) => sum[faenotype(s.egenskab, f.barn).id] += s.antal[i]);
    return sum;
  }

  function tegnGraf(sum, total, ventet){
    const svg = el('s-graf');
    svg.textContent = '';
    const ids = Object.keys(e().faenotyper);
    const B = 420, H = 232, raekke_ = Math.min(76, (H - 22) / ids.length);
    const X = v => 52 + v * 300;
    const luft = (H - 22 - raekke_ * ids.length) / 2;
    ids.forEach((id, i) => {
      const y = luft + i * raekke_;
      const geno = { dom: 'AA', rec: 'aa', 'pige-dom': 'AA', 'pige-rec': 'aa', 'dreng-dom': 'AY', 'dreng-rec': 'aY' }[id];
      const g = ny(svg, 'g', { transform: `translate(24 ${y + raekke_ / 2}) scale(.72)` });
      ikon(g, s.egenskab, geno);
      ny(svg, 'text', { x: 52, y: y + raekke_ / 2 - 9, class: 'etiket' }, e().faenotyper[id]);
      const andel = total ? sum[id] / total : 0;
      ny(svg, 'rect', { x: X(0), y: y + raekke_ / 2 - 3, width: 300, height: 18, rx: 4, class: 'spor' });
      if (andel) ny(svg, 'rect', { x: X(0), y: y + raekke_ / 2 - 3, width: 300 * andel, height: 18, rx: 4, class: 'soejle' });
      ny(svg, 'text', { x: B - 2, y: y + raekke_ / 2 + 11, class: 'tal', 'text-anchor': 'end' }, total ? `${pct(andel)} %` : '–');
      if (ventet) ny(svg, 'path', { d: `M${X(ventet[id])},${y + raekke_ / 2 - 7} v26`, class: 'ventet' });
    });
    if (ventet) ny(svg, 'text', { x: 52, y: H - 4, class: 'note' }, '┊ stiplet streg: forventet ud fra skemaet');
    svg.setAttribute('aria-label', ids.map(id =>
      `${e().faenotyper[id]}: ${total ? pct(sum[id] / total) + ' %' : 'ingen endnu'}` +
      (ventet ? `, forventet ${pct(ventet[id])} %` : '')).join('. '));
  }

  function andele(){
    const g = {};
    s.felter.forEach(f => g[f.barn] = (g[f.barn] || 0) + 25);
    return 'Forventede genotyper: ' + Object.entries(g)
      .map(([geno, p]) => `${p} % <strong>${genoHTML(geno, e().x)}</strong>`).join(' · ');
  }

  /* graf: om søjlerne vises; ventet: om det forventede vises */
  let visGraf = false, visVentet = false, ramt = new Set();
  function tegnFigur(){
    if (bygget !== s) bygSkema();
    const sum = optaelling(), total = s.antal.reduce((a, b) => a + b, 0);
    const ventet = visVentet && s.aabne.size === 4 ? forventet(s.egenskab, s.mor, s.far) : null;
    tegnFelter(ramt);
    tegnGraf(sum, total, ventet);
    figurBoks.classList.toggle('uden-graf', !visGraf);
    el('s-andele').innerHTML = ventet ? andele() : '';
    const boks = el('s-flok');
    boks.textContent = '';
    if (s.flok.length){
      boks.append(s.flok.length === 1 ? 'Det blev til:' : s.flok.length === 4 ? 'Familien:' : 'Søskendeflokken:');
      s.flok.forEach(i => boks.append(ikonSVG(s.egenskab, s.felter[i].barn, 'ikon')));
    }
    return { sum, total, ventet };
  }

  /* træk lod om n afkom; ny = start forfra (en ny familie) */
  function traek(n, ny_){
    if (ny_) s.antal = [0, 0, 0, 0];
    ramt = new Set();
    s.flok = [];
    for (let j = 0; j < n; j++){
      const i = lod() * 2 + lod();
      s.antal[i]++;
      s.aabne.add(i);
      ramt.add(i);
      if (n <= 4) s.flok.push(i);
    }
    if (n > 4) ramt = new Set();
  }

  /* ── sidefeltet ──────────────────────────────────────── */
  // de genotyper, eleven kan vælge imellem i et felt
  const valgmuligheder = () => e().x ? ['AA', 'Aa', 'aa', 'AY', 'aY'] : ['AA', 'Aa', 'aa'];

  /* udfyld: eleven vælger et felt i skemaet og genotypen her; giver true, når skemaet er fyldt */
  function udfyldKontrol(k){
    if (s.aabne.size === 4) return true;
    if (s.aabne.has(s.valgt)) s.valgt = [0, 1, 2, 3].find(i => !s.aabne.has(i));
    const f = s.felter[s.valgt];
    const hvad = f.saed === 'Y' ? 'Y' : genoHTML(f.saed, e().x);
    const lbl = k.boks.appendChild(document.createElement('p'));
    lbl.className = 'tr-felt';
    lbl.innerHTML = `Det markerede felt: <strong>${genoHTML(f.aeg, e().x)}</strong> fra ${e().aeg.replace(/r$/, '')} og <strong>${hvad}</strong> fra ${e().saed === 'pollen' ? 'pollen' : e().saed.replace(/r$/, '')}. Barnets genotype:`;
    const seg = raekke(k.boks, '', 'geno');
    seg.setAttribute('aria-label', 'Barnets genotype i det markerede felt');
    const forkert = s.forkert.get(s.valgt) || new Set();
    for (const g of valgmuligheder()){
      knap(seg, genoHTML(g, e().x), { klasse: 'btn-mini stor geno', nej: forkert.has(g),
        label: `Genotype ${ren(genoHTML(g, e().x))}`, klik: () => gaetFelt(g) });
    }
    return false;
  }
  function gaetFelt(g){
    const f = s.felter[s.valgt];
    if (g === f.barn){
      s.aabne.add(s.valgt);
      ramme.svar('');
      const mangler = [0, 1, 2, 3].filter(i => !s.aabne.has(i));
      if (mangler.length) s.valgt = mangler.find(i => i > s.valgt) ?? mangler[0];
      else naarFyldt();
      opdater();
      return;
    }
    if (!s.forkert.has(s.valgt)) s.forkert.set(s.valgt, new Set());
    s.forkert.get(s.valgt).add(g);
    let hvorfor;
    if (g.includes('Y') !== f.barn.includes('Y')){
      hvorfor = f.saed === 'Y' ? 'Sædcellen har Y, så barnet bliver en dreng med X og Y.'
        : 'Sædcellen har et X, så barnet bliver en pige med to X.';
    } else {
      const a = x => x === 'Y' ? 'Y' : genoHTML(x, e().x);
      hvorfor = `Barnet får én allel fra ægcellen (${a(f.aeg)}) og én fra ${e().saed === 'pollen' ? 'pollenkornet' : 'sædcellen'} (${a(f.saed)}).`;
    }
    ramme.svar(`Ikke ${genoHTML(g, e().x)}. ${hvorfor}`, false);
    opdater();
  }
  let naarFyldt = () => {};

  /* et spørgsmål med procenter som svar */
  function procentKontrol(k, rigtig, hint){
    const seg = k.boks.appendChild(document.createElement('div'));
    seg.className = 'tr-svarvalg';
    for (const p of PROCENTER){
      knap(seg, `${p} %`, { nej: s.spg.has(p), klik: () => {
        if (p === rigtig){ s.spgLoest = true; ramme.loes(); opdater(); return; }
        s.spg.add(p);
        ramme.svar(hint(p) + ' Prøv igen.', false);
        opdater();
      } });
    }
  }

  const TRINENE = [
    { // 1. skemaet
      start(){ s = hoved; tilstand = 'lukket'; visGraf = false; visVentet = false; },
      side(){
        ramme.tekst('Et <strong>krydsningsskema</strong> viser alle måder, kønscellerne kan mødes på. ' +
          'Her er forældrene fra nedarvningen: begge er <i class="al">Aa</i>. Mors ægceller står ud for rækkerne, fars sædceller over kolonnerne. ' +
          'Hvert felt er et muligt barn.');
      }
    },
    { // 2. opgave: udfyld
      start(){ s = hoved; tilstand = ramme.erLoest() ? 'lukket' : 'udfyld'; visGraf = false; visVentet = false; },
      side(){
        const k = ramme.kontrol();
        if (ramme.erLoest() || s.aabne.size === 4){
          ramme.tekst('Hvert felt får én allel fra ægcellen og én fra sædcellen.');
          ramme.svar('Skemaet er udfyldt: 1 felt <i class="al">AA</i>, 2 felter <i class="al">Aa</i> og 1 felt <i class="al">aa</i>.', true);
          return;
        }
        ramme.tekst('Hvilken genotype får barnet i hvert felt? Vælg et felt med ?, og vælg genotypen herunder.');
        naarFyldt = () => { ramme.loes(1); tilstand = 'lukket'; };
        udfyldKontrol(k);
        k.faerdig();
      }
    },
    { // 3. opgave: forventet
      start(){ fyldHoved(); s = hoved; tilstand = 'lukket'; visGraf = true; visVentet = hoved.spgLoest; },
      side(){
        const k = ramme.kontrol();
        if (hoved.spgLoest){
          visVentet = true;
          ramme.tekst('Alle fire felter er lige sandsynlige.');
          ramme.svar('Rigtigt. Ét af fire felter er <i class="al">aa</i>: 25 %. Forholdet mellem pigment og albinisme er <strong>3:1</strong>.', true);
          return;
        }
        ramme.tekst('Alle fire felter er lige sandsynlige: hvert er 25 %. Hvor stor en del af børnene forventes at få albinisme?');
        procentKontrol(k, 25, p => p === 75
          ? '75 % er dem, der danner pigment: <i class="al">AA</i> og de to <i class="al">Aa</i>.'
          : 'Hvert felt er 25 %. Hvor mange af felterne giver albinisme?');
        k.faerdig();
      }
    },
    { // 4. en familie med fire børn
      start(){ fyldHoved(); s = hoved; tilstand = 'lukket'; visGraf = true; visVentet = true; },
      side(){
        ramme.tekst('Skemaet giver sandsynligheder, ikke et løfte. Træk lod om en familie med fire børn. Gør det nogle gange.');
        const k = ramme.kontrol();
        knap(k.boks, 'Træk 4 børn', { klasse: 'btn-mini stor', klik: () => {
          traek(4, true);
          fire.familier++;
          if (s.flok.filter(i => s.felter[i].barn === 'aa').length === 1) fire.treEn++;
          opdater();
        } });
        k.faerdig();
        if (fire.familier){
          const syge = s.flok.filter(i => s.felter[i].barn === 'aa').length;
          ramme.svar(`Denne familie: ${4 - syge} med pigment og ${syge} med albinisme.`);
          ramme.ekstra().innerHTML = `<p class="tr-optael">Familier indtil nu: ${fire.familier}. ` +
            `Præcis 3 med pigment og 1 med albinisme: ${fire.treEn}.` +
            (fire.familier >= 5 ? ' I det lange løb sker det kun i ca. 42 % af familierne med fire børn.' : '') + '</p>';
        }
      }
    },
    { // 5. mange børn
      start(){ fyldHoved(); s = hoved; tilstand = 'lukket'; visGraf = true; visVentet = true; s.antal = [0, 0, 0, 0]; s.flok = []; },
      side(){
        ramme.tekst('Træk 100 børn ad gangen, og se søjlerne. Kommer de tættere på det stiplede, jo flere børn der er?');
        const k = ramme.kontrol();
        const r = k.boks.appendChild(document.createElement('div'));
        r.className = 'seg';
        knap(r, 'Træk 100 børn', { klasse: 'btn-mini stor', klik: () => { traek(100); opdater(); } });
        knap(r, 'Ryd', { klik: () => { s.antal = [0, 0, 0, 0]; s.flok = []; opdater(); } });
        k.faerdig();
        const total = s.antal.reduce((a, b) => a + b, 0);
        if (!total) return;
        const syge = s.antal[3];
        ramme.svar(`${total} børn: ${pct(syge / total)} % med albinisme. ` +
          (total >= 300 ? 'Med mange børn kommer fordelingen som regel tæt på 25 %.' : ''));
      }
    },
    { // 6. opgave: Aa × aa
      start(){ s = bxa; tilstand = s.aabne.size === 4 ? 'lukket' : 'udfyld'; visGraf = s.aabne.size === 4; visVentet = s.spgLoest; },
      side(){
        const k = ramme.kontrol();
        if (s.aabne.size < 4){
          ramme.tekst('Mor er bærer: <i class="al">Aa</i>. Far har albinisme: <i class="al">aa</i>. Udfyld skemaet.');
          naarFyldt = () => { tilstand = 'lukket'; visGraf = true; };
          udfyldKontrol(k);
        } else if (!s.spgLoest){
          ramme.tekst('Skemaet er udfyldt. Hvor stor en del af børnene forventes at få albinisme?');
          procentKontrol(k, 50, p => p === 25
            ? 'Far kan kun give <i class="al">a</i>. Hvor mange af felterne er <i class="al">aa</i>?'
            : 'Hvert felt er 25 %. Hvor mange af felterne giver albinisme?');
        } else {
          visVentet = true;
          ramme.tekst('Mor er bærer: <i class="al">Aa</i>. Far har albinisme: <i class="al">aa</i>.');
          ramme.svar('Rigtigt. To af fire felter er <i class="al">aa</i>: 50 %. Forholdet mellem pigment og albinisme er <strong>1:1</strong>.', true);
        }
        k.faerdig();
      }
    },
    { // 7. opgave: farvesyn
      start(){ s = xsk; tilstand = s.aabne.size === 4 ? 'lukket' : 'udfyld'; visGraf = s.aabne.size === 4; visVentet = s.spgLoest; },
      side(){
        const k = ramme.kontrol();
        const par = 'Mor er bærer (X<sup><i class="al">A</i></sup>X<sup><i class="al">a</i></sup>), og far har normalt farvesyn (X<sup><i class="al">A</i></sup>Y).';
        if (s.aabne.size < 4){
          ramme.tekst(par + ' Udfyld skemaet. Husk: en sædcelle har enten X eller Y.');
          naarFyldt = () => { tilstand = 'lukket'; visGraf = true; };
          udfyldKontrol(k);
        } else if (!s.spgLoest){
          ramme.tekst(par + ' Hvor stor en del af <strong>sønnerne</strong> forventes at blive farveblinde?');
          procentKontrol(k, 50, p => p === 25
            ? '25 % er af alle børnene. Se kun på de to felter med Y.'
            : 'Sønnerne er de to felter med Y. Hvor mange af dem er farveblinde?');
        } else {
          visVentet = true;
          ramme.tekst(par);
          ramme.svar('Rigtigt. Sønnerne er de to felter med Y, og det ene er X<sup><i class="al">a</i></sup>Y: 50 %. ' +
            'Ingen af døtrene bliver farveblinde, men halvdelen er bærere.', true);
        }
        k.faerdig();
      }
    },
    { // 8. prøv selv
      start(){ s = selv; tilstand = 'frit'; visGraf = true; visVentet = true; },
      side(){
        const E = e();
        const k = ramme.kontrol();
        const seg = raekke(k.boks, 'Egenskab', 'egenskab');
        for (const [id, def] of Object.entries(EGENSKABER)){
          knap(seg, def.navn, { presset: id === s.egenskab, klik: () => {
            if (id === s.egenskab) return;
            nytSelv(id, ...def.start);
          } });
        }
        for (const p of ['mor', 'far']){
          const navn = p === 'mor' ? E.morNavn : E.farNavn;
          const r = raekke(k.boks, navn, p);
          for (const g of E[p]){
            knap(r, genoHTML(g, E.x), { klasse: 'btn-mini geno', presset: g === s[p],
              label: `${navn}: ${ren(genoHTML(g, E.x))}`, klik: () => {
                if (g === s[p]) return;
                nytSelv(s.egenskab, p === 'mor' ? g : s.mor, p === 'far' ? g : s.far);
              } });
          }
        }
        const lodR = raekke(k.boks, 'Træk lod', 'lod');
        for (const n of [1, 4, 100]){
          knap(lodR, `${n} ${E.antal[n === 1 ? 0 : 1]}`, { klik: () => { traek(n); opdater(); } });
        }
        const sidst = k.boks.appendChild(document.createElement('div'));
        sidst.className = 'seg';
        knap(sidst, 'Udfyld skemaet', { klik: () => { [0, 1, 2, 3].forEach(i => s.aabne.add(i)); opdater(); } }).disabled = s.aabne.size === 4;
        knap(sidst, 'Ryd', { klik: () => { nytSelv(s.egenskab, s.mor, s.far); } });
        k.faerdig();
        ramme.tekst(friTekst());
      }
    }
  ];

  function friTekst(){
    const total = s.antal.reduce((a, b) => a + b, 0);
    if (!total){
      return s.aabne.size < 4
        ? 'Vælg egenskab og forældre. Tryk på et felt for at se afkommet, eller træk lod.'
        : `Alle fire felter er lige sandsynlige. Træk nu lod, og se, om ${e().antal[1]}ene fordeler sig sådan.`;
    }
    const ord = e().antal[total === 1 ? 0 : 1];
    const ventet = s.aabne.size === 4 ? forventet(s.egenskab, s.mor, s.far) : null;
    const mulige = ventet ? Object.keys(ventet).filter(id => ventet[id] > 0) : [];
    if (ventet && mulige.length === 1) return `${total} ${ord}: alle har samme fænotype. Med de forældre er der ingen anden mulighed.`;
    if (total <= 12){
      const sum = optaelling();
      const liste = Object.keys(sum).filter(id => sum[id]).map(id => `${sum[id]} × ${e().faenotyper[id]}`);
      return `${total} ${ord}: ${liste.join(' og ')}. Med så få afkom kan fordelingen let ligge langt fra den forventede.`;
    }
    return `${total} ${ord}. ${ventet
      ? 'Jo flere der er, jo tættere kommer fordelingen som regel på den forventede.'
      : 'Udfyld hele skemaet, og sammenlign med det forventede.'}`;
  }

  function nytSelv(egenskab, mor, far){
    Object.assign(selv, nytSkema(egenskab, mor, far));
    bygget = null;
    skrivKryds(selv);
    ramt = new Set();
    opdater();
  }

  /* trinene efter udfyldningen viser hele skemaet, også hvis eleven sprang den over */
  function fyldHoved(){ [0, 1, 2, 3].forEach(i => hoved.aabne.add(i)); }

  function opdater(){
    TRINENE[ramme.trin].side();
    tegnFigur();
  }

  ramme.vedSkift(i => {
    ramt = new Set();
    if (i !== 3) hoved.flok = [];       // familien med fire børn hører kun til sit eget trin
    TRINENE[i].start();
    opdater();
  });

  return {
    vis(p){
      const n = parseInt(p.get('s'), 10);
      let i = Number.isInteger(n) ? n - 1 : 0;
      if (!p.has('s') && ['e', 'm', 'f'].some(x => p.has(x))) i = PROEV;
      if (i === PROEV){
        const id = Object.hasOwn(EGENSKABER, p.get('e') || '') ? p.get('e') : selv.egenskab;
        const E = EGENSKABER[id];
        const v = (liste, x, start) => liste.includes(x) ? x : start;
        const mor = v(E.mor, p.get('m'), E.start[0]), far = v(E.far, p.get('f'), E.start[1]);
        if (id !== selv.egenskab || mor !== selv.mor || far !== selv.far){
          Object.assign(selv, nytSkema(id, mor, far));
          bygget = null;
          if (ramme.trin === PROEV) opdater();
        }
      }
      ramme.vis(i);
    }
  };
}
