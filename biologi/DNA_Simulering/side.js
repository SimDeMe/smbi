(function(){
"use strict";

/* ═══════════════════════════════════════════════════════════════
   1. FAGET — hvad et nukleotid består af, og hvad der parrer med hvad
   ═══════════════════════════════════════════════════════════════ */
const N = 4;                       // antal nukleotider i modellen

/* Baserne har samme farver som i Fra gen til protein. */
const BASER = {
  A:{navn:'Adenin',  par:'T', bind:2, farve:'#C7E6F6'},
  T:{navn:'Thymin',  par:'A', bind:2, farve:'#FFD9C9'},
  C:{navn:'Cytosin', par:'G', bind:3, farve:'#E2D6F8'},
  G:{navn:'Guanin',  par:'C', bind:3, farve:'#D6EFC4'}
};
const BOGSTAVER = ['A','T','C','G'];
const STANDARD  = ['T','A','C','G'];   // rækkefølgen når et trin deles direkte
const NAVN = {fosfat:'fosfatgruppen', sukker:'sukkeret', base:'basen',
              nukleotid:'et helt nukleotid'};

/* ── Geometri ──────────────────────────────────────────────────
   Alle dele tegnes omkring deres eget nulpunkt, så den samme tegning
   kan bruges i lageret, på pladsen og i hånden under et træk.
   Nukleotidets nulpunkt er sukkerets midte. */
const P_R = 17, S_R = 25, B_W = 66, B_H = 28;
const P_Y = -42;        // fosfatets midte over sukkeret
const B_CX = 61;        // basens midte ud for sukkeret
const B_KANT = B_CX + B_W/2;   // basens yderkant — der hvor brintbindingerne begynder
const TRIN_Y = 78;      // lodret afstand mellem to nukleotider i en streng
const SNAP1 = 78, SNAP2 = 118;   // hvor tæt man skal ramme
const STRAF  = 46;      // en plads der ikke passer, skal rammes tættere

/* Bordet findes i to formater: bredt med lageret til venstre, og højt med
   lageret øverst til telefoner, så alt kan ses uden vandret rulning.
   x1, x2 og y0 er strengenes x og det første nukleotids y. */
const FORM = {
  bred: {
    w:900, h:420, x1:420, x2:660, y0:95,
    kasse:[8, 8, 178, 404],
    plads:[[200,8],[552,8],[200,214],[552,214]], plW:340, plH:198, dx:142, dy:122,
    del:    i => [22, i < 2 ? 36 + i*48 : 156 + i*48 - 96, 150, 42],
    nuk:    i => [22, 36 + i*82, 150, 76],
    maerker:[['Rygrad', 97, 28], ['Baser', 97, 149]],
    hjaelp: [97, 368]
  },
  smal: {
    w:400, h:536, x1:108, x2:324, y0:204,
    kasse:[4, 4, 392, 112],
    plads:[[4,128],[204,128],[4,326],[204,326]], plW:192, plH:188, dx:68, dy:116,
    del:    i => [12 + (i%3)*127, i < 3 ? 12 : 62, 122, 44],
    nuk:    i => [11 + i*95, 20, 92, 80],
    maerker:[], hjaelp:null
  }
};
const smalSkaerm = matchMedia('(max-width:600px)');
let L = smalSkaerm.matches ? FORM.smal : FORM.bred;

const TRIN_TEKST = {
  1:['1. Saml fire nukleotider',
     'Hvert nukleotid er én fosfatgruppe, ét sukker (deoxyribose) og én base — hver del har sin plads i figuren.'],
  2:['2. Bind dem til en streng',
     "Bind nukleotiderne sammen til én streng. Sukkeret binder til den næste fosfatgruppe, så strengen vokser fra 5'-enden mod 3'-enden. Du bestemmer selv rækkefølgen af baser."],
  3:['3. Sæt den modsatte streng på',
     "Byg den komplementære streng: A over for T, C over for G. Den nye streng vender modsat den første — også den vokser fra 5' mod 3', så den bygges nedefra og op."]
};

/* ═══════════════════════════════════════════════════════════════
   2. SMÅ SVG-HJÆLPERE
   ═══════════════════════════════════════════════════════════════ */
const NS = 'http://www.w3.org/2000/svg';
const $ = function(id){ return document.getElementById(id); };

function e(tag, attrs, cls){
  const n = document.createElementNS(NS, tag);
  if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (cls) n.setAttribute('class', cls);
  return n;
}
function tekst(s, x, y, cls){
  const t = e('text', {x:x, y:y}, cls);
  t.textContent = s;
  return t;
}
function ryd(g){ while (g.firstChild) g.removeChild(g.firstChild); }

/* Femkanten vender med spidsen opad — nedad i den vendte streng */
function femkant(r, vendt){
  const p = [];
  for (let i = 0; i < 5; i++){
    const a = ((vendt ? 90 : -90) + i * 72) * Math.PI / 180;
    p.push((r*Math.cos(a)).toFixed(1) + ',' + (r*Math.sin(a)).toFixed(1));
  }
  return p.join(' ');
}

/* ═══════════════════════════════════════════════════════════════
   3. DELENE
   ═══════════════════════════════════════════════════════════════ */
function delG(type, base, x, y, ekstra, vendt){
  const g = e('g', {transform:'translate(' + x + ',' + y + ')'},
               'stk stk-' + type + (ekstra ? ' ' + ekstra : ''));
  const spoeg = /spoegelse/.test(ekstra || '');
  if (type === 'fosfat'){
    g.appendChild(e('circle', {cx:0, cy:0, r:P_R}, 'form'));
    g.appendChild(tekst('P', 0, 0, 'stk-tekst'));
  } else if (type === 'sukker'){
    g.appendChild(e('polygon', {points:femkant(S_R, vendt)}, 'form'));
    g.appendChild(tekst('S', 0, vendt ? -3 : 3, 'stk-tekst'));
  } else if (type === 'base'){
    const r = e('rect', {x:-B_W/2, y:-B_H/2, width:B_W, height:B_H, rx:6}, 'form');
    const kendt = base && BASER[base];
    if (kendt) r.style.fill = BASER[base].farve;
    g.appendChild(r);
    g.appendChild(tekst(kendt && !spoeg ? base : 'BASE', 0, 0, 'stk-tekst'));
  }
  return g;
}

/* Hele nukleotidet med nulpunkt i sukkerets midte. `vendt` spejler det,
   så basen peger til venstre og fosfatet sidder under sukkeret — det er
   sådan den anden streng ligger, når strengene er antiparallelle. */
function nukleotidG(dele, vendt, ekstra, basemaerke){
  const s = vendt ? -1 : 1;
  const g = e('g', null, ekstra || null);
  if (dele.f && dele.s) g.appendChild(e('line', {x1:0, y1:P_Y*s, x2:0, y2:0}, 'rygrad'));
  if (dele.s && dele.b) g.appendChild(e('line', {x1:20*s, y1:0, x2:34*s, y2:0}, 'stilk'));
  if (dele.f) g.appendChild(delG('fosfat', null, 0, P_Y*s));
  if (dele.s) g.appendChild(delG('sukker', null, 0, 0, null, vendt));
  if (dele.b) g.appendChild(delG('base', dele.b, B_CX*s, 0, basemaerke || null));
  return g;
}

/* ═══════════════════════════════════════════════════════════════
   4. TILSTANDEN
   ═══════════════════════════════════════════════════════════════ */
const st = {
  trin: 1,
  hoejeste: 1,
  nuk: [],        // trin 1: {f, s, b} for hvert nukleotid
  pulje: [],      // trin 2: de færdige nukleotider, der endnu ikke er bundet
  s1: [],         // trin 2: strengens baser, 5' → 3' (øverst → nederst)
  s2: [],         // trin 3: den komplementære streng, samme rækker som s1
  valgt: null,    // den del der er klikket på i lageret
  fortryd: []
};

function nulstil(){
  st.nuk = [];
  for (let i = 0; i < N; i++) st.nuk.push({f:false, s:false, b:null});
  st.pulje = []; st.s1 = []; st.s2 = new Array(N).fill(null);
  st.valgt = null; st.fortryd = [];
}
const faerdigNuk = n => n.f && n.s && !!n.b;
const antalNuk   = () => st.nuk.filter(faerdigNuk).length;
const antalPar   = () => st.s2.filter(Boolean).length;
const laast      = () => st.trin < st.hoejeste;

function trinFaerdigt(t){
  if (t === 1) return antalNuk() === N;
  if (t === 2) return st.s1.length === N;
  return antalPar() === N;
}

/* Næste åbne række i den komplementære streng. Den bygges nedefra og op,
   fordi også den nye streng vokser fra 5' mod 3'. */
function naesteRaekke2(){
  for (let i = N - 1; i >= 0; i--) if (!st.s2[i]) return i;
  return -1;
}

/* ═══════════════════════════════════════════════════════════════
   5. SCENEN
   ═══════════════════════════════════════════════════════════════ */
const bord = $('bord');
const lagPlads = $('lag-plads'), lagRygrad = $('lag-rygrad'),
      lagSpoeg = $('lag-spoegelse'), lagStof = $('lag-stof'),
      lagLager = $('lag-lager'), lagPv = $('lag-pv'),
      lagFx = $('lag-fx'), lagFlyver = $('lag-flyver');

let maal = [];     // pladserne man kan slippe på lige nu

function nytMaal(m){
  maal.push(m);
  const g = m.el;
  g.setAttribute('tabindex', '0');
  g.setAttribute('role', 'button');
  g.setAttribute('aria-label', m.aria);
  g.addEventListener('click', function(ev){ ev.stopPropagation(); klikPaaMaal(m); });
  g.addEventListener('keydown', function(ev){
    if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); klikPaaMaal(m); }
  });
  return g;
}

function tegn(){
  [lagPlads, lagRygrad, lagSpoeg, lagStof, lagLager, lagPv].forEach(ryd);
  maal = [];
  if (st.trin === 1) tegnByggepladser(); else tegnStrenge();
  tegnLager();
  opdaterInstrumenter();
  markerPassende();
}

/* ── Trin 1: fire byggepladser ─────────────────────────────── */
function tegnByggepladser(){
  st.nuk.forEach(function(n, i){
    const px = L.plads[i][0], py = L.plads[i][1];
    const ax = px + L.dx, ay = py + L.dy;
    const hel = faerdigNuk(n);

    lagPlads.appendChild(e('rect', {x:px, y:py, width:L.plW, height:L.plH, rx:14},
                            'plads' + (hel ? ' faerdig' : '')));
    lagPlads.appendChild(tekst('Nukleotid ' + (i+1), px + 14, py + 24, 'mrk venstre'));
    if (hel){
      const t = tekst('✓ ' + BASER[n.b].navn, px + L.plW - 14, py + 24, 'mrk hoejre');
      t.style.fill = 'var(--ok)';
      lagPlads.appendChild(t);
    }

    const del = nukleotidG({f:n.f, s:n.s, b:n.b}, false);
    del.setAttribute('transform', 'translate(' + ax + ',' + ay + ')');
    lagStof.appendChild(del);

    if (laast()) return;
    if (!n.f) spoegelse('fosfat', null, ax, ay + P_Y, i);
    if (!n.s) spoegelse('sukker', null, ax, ay, i);
    if (!n.b) spoegelse('base',  null, ax + B_CX, ay, i);
  });
}

function spoegelse(type, base, x, y, n){
  const g = delG(type, base, x, y, 'spoegelse');
  lagSpoeg.appendChild(g);
  nytMaal({x:x, y:y, accept:type, n:n, r:SNAP1, el:g,
           aria:'Plads til ' + NAVN[type] + ' i nukleotid ' + (n+1)});
}

/* ── Trin 2 og 3: strengene ────────────────────────────────── */
function tegnStrenge(){
  const X1 = L.x1, X2 = L.x2, smal = L === FORM.smal;
  const yFor = i => L.y0 + i * TRIN_Y;

  /* Streng 1 */
  lagPlads.appendChild(tekst('Streng 1', X1 - 42, L.y0 - 68, 'mrk stor hoejre'));
  lagPlads.appendChild(tekst("5'-enden", X1 + 4, L.y0 - 68, 'ende'));
  lagPlads.appendChild(tekst("3'-enden", X1, yFor(N-1) + 44, 'ende'));
  if (st.s1.length){
    lagRygrad.appendChild(e('line', {x1:X1, y1:L.y0 + P_Y, x2:X1, y2:yFor(st.s1.length-1)}, 'rygrad'));
  }
  st.s1.forEach(function(b, i){
    const g = nukleotidG({f:true, s:true, b:b}, false, null,
                         (st.trin === 3 && i === naesteRaekke2()) ? 'venter' : null);
    g.setAttribute('transform', 'translate(' + X1 + ',' + yFor(i) + ')');
    lagStof.appendChild(g);
  });

  /* Streng 2 */
  if (st.trin === 2){
    ['I trin 3 sætter du', 'den modsatte streng på her'].forEach(function(linje, i){
      lagPlads.appendChild(tekst(linje, X2 - (smal ? 24 : 0), yFor(1.5) + i*18, 'mrk'));
    });
  }
  if (st.trin === 3){
    lagPlads.appendChild(tekst('Ny streng', X2, L.y0 - 56, 'mrk stor'));
    lagPlads.appendChild(tekst("3'-enden", X2, L.y0 - 36, 'ende'));
    lagPlads.appendChild(tekst("5'-enden", X2, yFor(N-1) + 78, 'ende'));
    const m = naesteRaekke2();
    const oeverst = m < 0 ? 0 : m + 1;
    if (oeverst < N){
      lagRygrad.appendChild(e('line', {x1:X2, y1:yFor(oeverst), x2:X2, y2:yFor(N-1) - P_Y}, 'rygrad'));
    }
    st.s2.forEach(function(b, i){
      if (!b) return;
      const g = nukleotidG({f:true, s:true, b:b}, true);
      g.setAttribute('transform', 'translate(' + X2 + ',' + yFor(i) + ')');
      lagStof.appendChild(g);
      brintbindinger(i, b);
    });
  }

  if (laast()) return;

  /* Den ene åbne plads — den lyser, også når man ikke trækker i noget */
  if (st.trin === 2 && st.s1.length < N){
    const i = st.s1.length, y = yFor(i);
    const g = nukleotidG({f:true, s:true, b:'?'}, false, 'spoegelse');
    g.setAttribute('transform', 'translate(' + X1 + ',' + y + ')');
    lagSpoeg.appendChild(g);
    nytMaal({x:X1, y:y, accept:'nukleotid', n:i, r:SNAP2, el:g,
             aria:"Åben plads i strengen, nummer " + (i+1) + " fra 5'-enden"});
    pil(X1 - (smal ? 62 : 72), y, 1);
    if (!smal) lagPlads.appendChild(tekst('Næste plads', X1 - 82, y + 4, 'mrk hoejre'));
  }
  if (st.trin === 3){
    const i = naesteRaekke2();
    if (i >= 0){
      const y = yFor(i);
      const g = nukleotidG({f:true, s:true, b:'?'}, true, 'spoegelse');
      g.setAttribute('transform', 'translate(' + X2 + ',' + y + ')');
      lagSpoeg.appendChild(g);
      nytMaal({x:X2, y:y, accept:'nukleotid', n:i, krav:st.s1[i], r:SNAP2, el:g,
               aria:'Åben plads over for ' + BASER[st.s1[i]].navn});
      pil(X2 + (smal ? 58 : 72), y, -1);
      if (!smal) lagPlads.appendChild(tekst('Næste plads', X2 + 82, y + 4, 'mrk venstre'));
    }
  }
}

/* Den lille pil der peger på den åbne plads */
function pil(x, y, retning){
  const p = e('polygon', {points:(x) + ',' + (y-9) + ' ' + (x + 20*retning) + ',' + y + ' ' + x + ',' + (y+9)},
              'naeste-pil' + (retning < 0 ? ' mod-venstre' : ''));
  lagPlads.appendChild(p);
}

function brintbindinger(i, b){
  const y = L.y0 + i * TRIN_Y;
  const antal = BASER[b].bind;
  const x1 = L.x1 + B_KANT + 3, x2 = L.x2 - B_KANT - 3;
  const spred = antal === 3 ? [-9, 0, 9] : [-6, 6];
  spred.forEach(function(dy){
    lagRygrad.appendChild(e('line', {x1:x1, y1:y+dy, x2:x2, y2:y+dy}, 'hbind'));
  });
}

/* ── Lageret ───────────────────────────────────────────────── */
function tegnLager(){
  const k = L.kasse;
  lagLager.appendChild(e('rect', {x:k[0], y:k[1], width:k[2], height:k[3], rx:14}, 'lager-kasse'));

  if (st.trin === 1){
    L.maerker.forEach(function(m){ lagLager.appendChild(tekst(m[0], m[1], m[2], 'mrk')); });
    emne({type:'fosfat'}, 'Fosfat', 0);
    emne({type:'sukker'}, 'Sukker', 1);
    BOGSTAVER.forEach(function(b, i){ emne({type:'base', base:b}, BASER[b].navn, 2 + i); });
  } else if (st.trin === 2){
    if (L.maerker.length) lagLager.appendChild(tekst('Dine nukleotider', L.maerker[0][1], L.maerker[0][2], 'mrk'));
    if (!st.pulje.length) lagLager.appendChild(tekst('Alle er bundet', k[0] + k[2]/2, k[1] + 60, 'mrk'));
    st.pulje.forEach(function(b, i){ emneNuk({type:'nukleotid', base:b, idx:i}, b, i, false); });
  } else {
    if (L.maerker.length) lagLager.appendChild(tekst('Færdige nukleotider', L.maerker[0][1], L.maerker[0][2], 'mrk'));
    BOGSTAVER.forEach(function(b, i){ emneNuk({type:'nukleotid', base:b}, b, i, true); });
  }

  if (!L.hjaelp) return;
  const hj = laast() ? ['Trinnet er færdigt']
                     : ['Træk en del på plads,', 'eller klik på delen', 'og så på pladsen'];
  hj.forEach(function(linje, i){
    lagLager.appendChild(tekst(linje, L.hjaelp[0], L.hjaelp[1] + 4 + i*15, 'mrk lille'));
  });
}

function lagerEmne(info, felt, aria){
  const g = e('g', null, 'emne' + (laast() ? ' brugt' : ''));
  g.appendChild(e('rect', {x:felt[0], y:felt[1], width:felt[2], height:felt[3], rx:12}, 'lager-pille'));
  g._info = info;
  g.setAttribute('tabindex', laast() ? '-1' : '0');
  g.setAttribute('role', 'button');
  g.setAttribute('aria-label', aria);
  if (samme(st.valgt, info)) g.classList.add('valgt');
  g.addEventListener('pointerdown', paaEmne);
  /* Safari følger ikke touch-action inde i en svg: her må fingeren ikke rulle */
  g.addEventListener('touchstart', function(ev){ ev.preventDefault(); }, {passive:false});
  g.addEventListener('keydown', function(ev){
    if (ev.key === 'Enter' || ev.key === ' '){
      ev.preventDefault();
      vaelg(info, g);
      /* videre til den første plads, delen passer på */
      const m = st.valgt && maal.find(function(m){ return m.accept === info.type; });
      if (m) m.el.focus();
    }
  });
  lagLager.appendChild(g);
  return g;
}

function emne(info, navn, i){
  const f = L.del(i), y = f[1] + f[3]/2;
  const g = lagerEmne(info, f, navn + ': vælg, og placér');
  /* baserne er bredere end fosfat og sukker, så de får et smallere mærkat */
  const x = f[0] + (info.type === 'base' ? 40 : 27);
  const d = delG(info.type, info.base, x, y);
  if (info.type !== 'base') d.setAttribute('transform', 'translate(' + x + ',' + y + ') scale(.8)');
  g.appendChild(d);
  g.appendChild(tekst(navn, f[0] + (info.type === 'base' ? 79 : 60), y + 4, 'mrk venstre'));
  if (info.type === 'base' && L === FORM.smal){       /* på telefon er basen kortere i lageret */
    d.setAttribute('transform', 'translate(' + (f[0] + 25) + ',' + y + ') scale(.62,1)');
    d.lastChild.setAttribute('transform', 'scale(1.61,1)');
    g.lastChild.setAttribute('x', f[0] + 52);
  }
  g._c = {x:x, y:y};
}

function emneNuk(info, base, i, uendelig){
  const f = L.nuk(i), y = f[1] + f[3]/2;
  const g = lagerEmne(info, f, 'Nukleotid med ' + BASER[base].navn.toLowerCase() + ': vælg, og placér');
  const x = f[0] + f[2]/2 - 34*0.62;                   /* midt i kortet */
  const indre = e('g', {transform:'translate(' + x + ',' + (y + 10.5) + ') scale(0.62)'});
  indre.appendChild(nukleotidG({f:true, s:true, b:base}, false));
  g.appendChild(indre);
  if (uendelig) g.appendChild(tekst('∞', f[0] + f[2] - 14, f[1] + 18, 'mrk'));
  g._c = {x:x, y:y + 10.5};
}

function samme(a, b){
  return !!a && a.type === b.type && a.base === b.base && a.idx === b.idx;
}

/* ═══════════════════════════════════════════════════════════════
   6. INSTRUMENTER, BESKEDER OG STYRING
   ═══════════════════════════════════════════════════════════════ */
const elBesked = $('besked'), elSr = $('sr-status');

function saetBesked(s, art){
  elBesked.textContent = s;
  elBesked.className = 'who' + (art ? ' ' + art : '');
}

function pips(id, antal){
  const c = $(id);
  if (!c.children.length) for (let i = 0; i < N; i++) c.appendChild(document.createElement('i'));
  for (let i = 0; i < N; i++) c.children[i].classList.toggle('fyldt', i < antal);
}

function opdaterInstrumenter(){
  const nk = antalNuk(), s1 = st.s1.length, s2 = antalPar();
  pips('pips-nuk', nk);   $('val-nuk').textContent = nk;
  pips('pips-s1', s1);    $('val-s1').textContent  = s1;
  pips('pips-s2', s2);    $('val-s2').textContent  = s2;
  $('val-hb').textContent = st.s2.reduce(function(sum, b){ return sum + (b ? BASER[b].bind : 0); }, 0);
}

function opdaterSr(){
  const d = ['Trin ' + st.trin + ' af 3. ',
             antalNuk() + ' af ' + N + ' nukleotider samlet. ',
             st.s1.length + ' af ' + N + ' bundet i streng 1. ',
             antalPar() + ' af ' + N + ' basepar dannet.'];
  elSr.textContent = d.join('');
}

const btnVidere = $('btn-videre'), btnFortryd = $('btn-fortryd');

function opdaterStyring(){
  document.querySelectorAll('.trin-knap').forEach(function(k){
    const t = +k.dataset.trin;
    k.setAttribute('aria-current', t === st.trin ? 'true' : 'false');
    k.disabled = t > st.hoejeste;
    k.classList.toggle('klar', trinFaerdigt(t));
  });
  const klar = trinFaerdigt(st.trin);
  btnVidere.disabled = !(klar && st.trin < 3);
  btnVidere.hidden = st.trin === 3 && klar;
  $('link-videre').hidden = !btnVidere.hidden;
  btnFortryd.disabled = !st.fortryd.length || laast();
  $('opg-titel').textContent = TRIN_TEKST[st.trin][0];
  $('opg-tekst').textContent = TRIN_TEKST[st.trin][1];
  opdaterSr();
}

/* ═══════════════════════════════════════════════════════════════
   7. DOMMEN — må delen sidde her?
   ═══════════════════════════════════════════════════════════════ */
function ja(kort, lang){ return {ok:true, kort:kort, lang:lang || kort}; }
function nej(kort, lang){ return {ok:false, kort:kort, lang:lang || kort}; }

function domFor(m, g){
  if (!g) return nej('Vælg en del først');
  if (m.accept !== g.type){
    return nej('Her skal ' + NAVN[m.accept] + ' sidde',
               'Den plads er til ' + NAVN[m.accept] + ' — prøv en anden.');
  }
  if (m.accept === 'fosfat') return ja('Fosfatgruppe');
  if (m.accept === 'sukker') return ja('Sukker (deoxyribose)');
  if (m.accept === 'base')   return ja(BASER[g.base].navn);

  /* Nukleotid i en streng */
  if (st.trin === 2) return ja("Bindes på 3'-enden",
      'Sukkeret binder til den næste fosfatgruppe.');
  const krav = m.krav;
  if (BASER[g.base].par === krav){
    return ja(g.base + ' · ' + krav + ': ' + BASER[krav].bind + ' brintbindinger',
              g.base + ' parrer med ' + krav + '.');
  }
  return nej(g.base + ' parrer ikke med ' + krav,
             krav + ' parrer kun med ' + BASER[krav].par + ' — ikke med ' + g.base + '.');
}

/* ═══════════════════════════════════════════════════════════════
   8. AT PLACERE EN DEL
   ═══════════════════════════════════════════════════════════════ */
function placer(m, g){
  const medTastatur = document.activeElement === m.el && m.el.matches(':focus-visible');
  if (m.accept === 'fosfat' || m.accept === 'sukker' || m.accept === 'base'){
    const n = st.nuk[m.n];
    if (m.accept === 'fosfat'){ n.f = true; st.fortryd.push({slags:'del', n:m.n, del:'f'}); }
    if (m.accept === 'sukker'){ n.s = true; st.fortryd.push({slags:'del', n:m.n, del:'s'}); }
    if (m.accept === 'base'){   n.b = g.base; st.fortryd.push({slags:'del', n:m.n, del:'b'}); }
    if (faerdigNuk(n)) saetBesked('Nukleotid ' + (m.n+1) + ' er samlet · ' + BASER[n.b].navn, 'ok');
    else saetBesked(domFor(m, g).kort + ' sat på nukleotid ' + (m.n+1), 'ok');
  }
  else if (st.trin === 2){
    st.s1.push(g.base);
    st.pulje.splice(g.idx, 1);
    st.fortryd.push({slags:'s1', idx:g.idx});
    saetBesked(g.base + ' bundet på strengen · ' + (N - st.s1.length) + ' tilbage', 'ok');
  }
  else {
    st.s2[m.n] = g.base;
    st.fortryd.push({slags:'s2', i:m.n});
    saetBesked(g.base + ' · ' + m.krav + ' parret med ' + BASER[m.krav].bind + ' brintbindinger', 'ok');
  }

  st.valgt = null;
  tegn();
  opdaterStyring();
  ryd(lagFx);                       /* en tidligere afvisning må ikke blive stående */
  klikFx(m.x, m.y);
  if (medTastatur) fokusEfter(g);

  if (trinFaerdigt(st.trin)){
    if (st.trin === 1) saetBesked('Fire nukleotider klar — gå videre til strengen', 'ok');
    if (st.trin === 2) saetBesked("Strengen er bundet fra 5' til 3' — gå videre", 'ok');
    if (st.trin === 3) saetBesked('Færdigt DNA · to antiparallelle strenge, fire basepar', 'ok');
  }
}

/* Bordet tegnes forfra for hver del. Med tastatur flyttes fokus derfor til
   den samme del i lageret igen, eller til Videre, når trinnet er færdigt. */
function fokusEfter(g){
  if (trinFaerdigt(st.trin)){ (btnVidere.hidden ? $('link-videre') : btnVidere).focus(); return; }
  const emner = [...lagLager.querySelectorAll('.emne')];
  (emner.find(function(x){ return samme(x._info, g); }) || emner[0]).focus();
}

function fortryd(){
  const f = st.fortryd.pop();
  if (!f) return;
  if (f.slags === 'del'){
    if (f.del === 'b') st.nuk[f.n].b = null; else st.nuk[f.n][f.del] = false;
  } else if (f.slags === 's1'){
    const b = st.s1.pop();
    st.pulje.splice(f.idx, 0, b);
  } else {
    st.s2[f.i] = null;
  }
  st.valgt = null;
  saetBesked('Fortrudt.', '');
  tegn();
  opdaterStyring();
}

function klikFx(x, y){
  const c = e('circle', {cx:x, cy:y, r:8}, 'klik-fx');
  lagFx.appendChild(c);
  setTimeout(function(){ c.remove(); }, 600);
}

/* ═══════════════════════════════════════════════════════════════
   9. TRÆK, KLIK OG TASTATUR
   ═══════════════════════════════════════════════════════════════ */
/* Starter langt tilbage i tiden: de to tidsstempler bruges kun til at
   skelne et klik fra enden af et træk, og må ikke spærre de første klik. */
let greb = null, flyver = null, venter = null, sidsteSlip = -1e6, sidsteValg = -1e6;

function svgPunkt(ev){
  const pt = bord.createSVGPoint();
  pt.x = ev.clientX; pt.y = ev.clientY;
  return pt.matrixTransform(bord.getScreenCTM().inverse());
}

function iHaanden(){ return greb || st.valgt; }

function markerPassende(){
  const h = iHaanden();
  bord.classList.toggle('griber', !!h);
  maal.forEach(function(m){ m.el.classList.toggle('passer', !!h && m.accept === h.type); });
}

function bedsteMaal(x, y, hvad){
  hvad = hvad || iHaanden();
  if (!hvad) return null;
  let bedst = null, bd = Infinity;
  maal.forEach(function(m){
    let d = Math.hypot(x - m.x, y - m.y);
    if (d > m.r) return;
    if (m.accept !== hvad.type) d += STRAF;
    if (d < bd){ bd = d; bedst = m; }
  });
  return bedst ? {m:bedst, dom:domFor(bedst, hvad)} : null;
}

function boble(forael, txt, x, y, boksKl, tekstKl){
  const t = tekst(txt, x, y, tekstKl || 'pv-tekst');
  forael.appendChild(t);
  let w = 60;
  try { w = t.getComputedTextLength() + 18; } catch (err) { w = txt.length * 7 + 18; }
  const cx = Math.max(w/2 + 8, Math.min(L.w - w/2 - 8, x));
  const cy = Math.max(26, y);
  t.setAttribute('x', cx); t.setAttribute('y', cy);
  const r = e('rect', {x:cx - w/2, y:cy - 14, width:w, height:20, rx:6}, boksKl || 'pv-bg');
  forael.insertBefore(r, t);
}

function forhaandsvis(res, fx, fy){
  ryd(lagPv);
  maal.forEach(function(m){ m.el.classList.remove('hot', 'ja', 'nej'); });
  if (!res) return;
  const ok = res.dom.ok;
  res.m.el.classList.add('hot', ok ? 'ja' : 'nej');
  const g = e('g', null, ok ? 'pv-ja' : 'pv-nej');
  lagPv.appendChild(g);
  g.appendChild(e('line', {x1:fx, y1:fy, x2:res.m.x, y2:res.m.y}, 'pv-linje'));
  g.appendChild(e('circle', {cx:res.m.x, cy:res.m.y, r:8}, 'pv-prik'));
  boble(g, res.dom.kort, (fx + res.m.x)/2, Math.min(fy, res.m.y) - (st.trin === 2 ? 74 : 36));
}

function afvis(res){
  const grp = e('g');
  lagFx.appendChild(grp);
  boble(grp, res.dom.kort, res.m.x, res.m.y - 54, 'fx-boks', 'fx-tekst');
  setTimeout(function(){ grp.remove(); }, 2500);
  saetBesked(res.dom.lang, 'nej');
}

/* ── Pegeredskabet ─────────────────────────────────────────── */
function paaEmne(ev){
  if (ev.button !== undefined && ev.button !== 0) return;
  if (laast()) return;
  ev.preventDefault();
  venter = {emne:ev.currentTarget, x:ev.clientX, y:ev.clientY, id:ev.pointerId};
  window.addEventListener('pointermove', maaskeTraek);
  window.addEventListener('pointerup', slipPeger);
  window.addEventListener('pointercancel', slipPeger);
}

function maaskeTraek(ev){
  if (!venter || ev.pointerId !== venter.id) return;
  if (greb){ underTraek(ev); return; }
  if (Math.hypot(ev.clientX - venter.x, ev.clientY - venter.y) < 5) return;
  startTraek(venter.emne, ev);
  underTraek(ev);
}

function slipPeger(ev){
  if (!venter || (ev.pointerId !== undefined && ev.pointerId !== venter.id)) return;
  window.removeEventListener('pointermove', maaskeTraek);
  window.removeEventListener('pointerup', slipPeger);
  window.removeEventListener('pointercancel', slipPeger);
  const emne = venter.emne;
  venter = null;
  if (greb) slip();
  else vaelg(emne._info, emne);
}

function startTraek(emne, ev){
  const info = emne._info, p = svgPunkt(ev), c = emne._c;
  const kl = function(v){ return Math.max(-24, Math.min(24, v)); };
  greb = {type:info.type, base:info.base, idx:info.idx,
          off:{x:kl(p.x - c.x), y:kl(p.y - c.y)}, x:c.x, y:c.y};
  flyver = e('g', null, 'flyver');
  if (info.type === 'nukleotid')
    flyver.appendChild(nukleotidG({f:true, s:true, b:info.base}, st.trin === 3));
  else
    flyver.appendChild(delG(info.type, info.base, 0, 0));
  lagFlyver.appendChild(flyver);
  st.valgt = null;
  markerPassende();
}

function underTraek(ev){
  const p = svgPunkt(ev);
  greb.x = p.x - greb.off.x;
  greb.y = p.y - greb.off.y;
  flyver.setAttribute('transform', 'translate(' + greb.x + ',' + greb.y + ')');
  forhaandsvis(bedsteMaal(greb.x, greb.y), greb.x, greb.y);
}

function afslutTraek(ryst){
  const f = flyver;
  flyver = null; greb = null;
  if (f){
    if (ryst){
      /* på indholdet: gruppen selv bærer placeringen, som animationen ville nulstille */
      f.firstChild.classList.add('ryst');
      setTimeout(function(){ f.remove(); }, 430); }
    else f.remove();
  }
  ryd(lagPv);
  maal.forEach(function(m){ m.el.classList.remove('hot', 'ja', 'nej'); });
  sidsteSlip = performance.now();
  markerPassende();
}

function slip(){
  const res = bedsteMaal(greb.x, greb.y);
  const g = {type:greb.type, base:greb.base, idx:greb.idx};
  if (res && res.dom.ok){ afslutTraek(false); placer(res.m, g); }
  else if (res){ afvis(res); afslutTraek(true); }
  else { afslutTraek(true); saetBesked('Slip delen på en stiplet plads', 'nej'); }
}

/* ── Klik og tastatur: vælg først, placér bagefter ─────────── */
function vaelg(info, emne){
  sidsteValg = performance.now();
  const slip = samme(st.valgt, info);
  st.valgt = slip ? null : {type:info.type, base:info.base, idx:info.idx};
  document.querySelectorAll('.emne').forEach(function(x){ x.classList.remove('valgt'); });
  if (!slip){
    emne.classList.add('valgt');
    const hvad = info.type === 'nukleotid'
      ? 'Nukleotid med ' + BASER[info.base].navn.toLowerCase()
      : (info.type === 'base' ? BASER[info.base].navn : (info.type === 'fosfat' ? 'Fosfatgruppe' : 'Sukker'));
    saetBesked(hvad + ' valgt. Vælg nu en plads.', '');
  } else {
    saetBesked('Valget er sluppet', '');
  }
  markerPassende();
}

function klikPaaMaal(m){
  if (performance.now() - sidsteSlip < 300) return;   // det var enden på et træk
  if (laast()) return;
  if (!st.valgt){ saetBesked('Vælg først en del i lageret', 'nej'); return; }
  const g = st.valgt;
  const d = domFor(m, g);
  if (d.ok) placer(m, g);
  else { afvis({m:m, dom:d}); }
}

/* ═══════════════════════════════════════════════════════════════
   10. TRINNENE — og deling af et trin med #trin=2
   ═══════════════════════════════════════════════════════════════ */
function visTrin(n){
  n = Math.max(1, Math.min(3, n));
  if (n > st.hoejeste) n = st.hoejeste;
  ryd(lagFx);
  st.trin = n;
  st.valgt = null;
  st.fortryd = [];
  if (location.hash !== '#trin=' + n) history.replaceState(null, '', '#trin=' + n);
  tegn();
  opdaterStyring();
  saetBesked(laast() ? 'Trinnet er færdigt — gå videre'
                     : (n === 1 ? 'Tag fat i en del i lageret'
                                : 'Tag fat i et nukleotid i lageret'), '');
}

function videre(){
  if (!trinFaerdigt(st.trin) || st.trin >= 3) return;
  if (st.trin === 1 && st.hoejeste < 2) st.pulje = st.nuk.map(function(n){ return n.b; });
  st.hoejeste = Math.max(st.hoejeste, st.trin + 1);
  visTrin(st.trin + 1);
  /* På en telefon ligger knappen under figuren: hent figuren frem igen */
  if (bord.getBoundingClientRect().top < 0) bord.scrollIntoView();
}

/* Åbnes et senere trin direkte, fyldes de tidligere trin ud med en fast
   rækkefølge, så figuren er den samme på alle skærme i klassen. */
function forbered(n){
  if (n >= 2){
    st.nuk = STANDARD.map(function(b){ return {f:true, s:true, b:b}; });
    st.pulje = STANDARD.slice();
  }
  if (n >= 3){
    st.s1 = STANDARD.slice();
    st.pulje = [];
  }
  st.hoejeste = n;
}

function trinFraAdresse(){
  const m = /trin=([1-3])/.exec(location.hash) || /trin=([1-3])/.exec(location.search);
  return m ? parseInt(m[1], 10) : 1;
}

/* ═══════════════════════════════════════════════════════════════
   11. KNAPPER OG START
   ═══════════════════════════════════════════════════════════════ */
document.querySelectorAll('.trin-knap').forEach(function(k){
  k.addEventListener('click', function(){ visTrin(+k.dataset.trin); });
});
btnVidere.addEventListener('click', videre);
btnFortryd.addEventListener('click', fortryd);

$('btn-forfra').addEventListener('click', function(){
  nulstil();
  st.hoejeste = 1;
  visTrin(1);
  saetBesked('Bordet er ryddet — byg fire nukleotider', '');
});

const btnProjektor = $('btn-projektor');
function saetProjektor(til){
  document.body.setAttribute('data-projektor', til ? '1' : '0');
  btnProjektor.setAttribute('aria-pressed', til ? 'true' : 'false');
}
btnProjektor.addEventListener('click', function(){
  saetProjektor(document.body.getAttribute('data-projektor') !== '1');
});

/* Skifter skærmen mellem bred og smal, tegnes bordet i det andet format */
function saetForm(){
  L = smalSkaerm.matches ? FORM.smal : FORM.bred;
  bord.setAttribute('viewBox', '0 0 ' + L.w + ' ' + L.h);
}
smalSkaerm.addEventListener('change', function(){ saetForm(); tegn(); });
saetForm();
if (/mode=teach|projektor=1/.test(location.search)) saetProjektor(true);

/* Et klik på et tomt sted i figuren slipper det valgte igen */
bord.addEventListener('click', function(ev){
  if (ev.target.closest && ev.target.closest('.emne')) return;
  if (st.valgt && performance.now() - sidsteSlip > 300
      && performance.now() - sidsteValg > 300){
    st.valgt = null;
    document.querySelectorAll('.emne').forEach(function(x){ x.classList.remove('valgt'); });
    markerPassende();
    saetBesked('Valget er sluppet', '');
  }
});
document.addEventListener('keydown', function(ev){
  if (ev.key === 'Escape' && st.valgt){
    st.valgt = null;
    document.querySelectorAll('.emne').forEach(function(x){ x.classList.remove('valgt'); });
    markerPassende();
    saetBesked('Valget er sluppet', '');
  }
});

window.addEventListener('hashchange', function(){
  const n = trinFraAdresse();
  if (n !== st.trin){ if (n > st.hoejeste) forbered(n); visTrin(n); }
});

nulstil();
const start = trinFraAdresse();
if (start > 1) forbered(start);
visTrin(start);

})();
