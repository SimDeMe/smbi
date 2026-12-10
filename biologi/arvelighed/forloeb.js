// Fanen «Nedarvningen» i trinform: først fire trin med samme eksempel som
// begreberne (albinisme, to forældre, der er bærere): forældre → kønsceller →
// befrugtning → barn. Så opgaver undervejs, et trin om X-bunden arv (farvesyn)
// og til sidst «Prøv selv» med frit valg af egenskab og forældre.
//
// Figuren er den samme som før: tiden t løber fra 0 (forældre) til 3 (barnet),
// og hvilken ægcelle og sædcelle der mødes (valg), trækkes der lod om.
import { figur, ikonSVG } from './figur.js';
import { EGENSKABER, faenotype, samlet, genoHTML } from './model.js';
import { trinramme, knap, raekke } from './trinramme.js';

const el = id => document.getElementById(id);
const lod = () => Math.random() < 0.5 ? 0 : 1;

const TRIN = [
  { kort: 'Forældre', titel: 'Forældrene' },
  { kort: 'Kønsceller', titel: 'Kønscellerne' },
  { kort: 'Befrugtning', titel: 'Befrugtningen' },
  { kort: 'Barnet', titel: 'Barnet' },
  { kort: 'Bærere', titel: 'Hvem er forældrene?', opgave: true },
  { kort: 'Albinisme', titel: 'Kan de få et barn med pigment?', opgave: true },
  { kort: 'På X', titel: 'Genet sidder på X' },
  { kort: 'Farvesyn', titel: 'Hvem kan blive farveblind?', opgave: true },
  { kort: 'Prøv selv', titel: 'Prøv selv' }
];
const PROEV = TRIN.length - 1;

function omAfkommet(egenskab, barn){
  const f = faenotype(egenskab, barn);
  if (egenskab === 'blomst'){
    return f.rec ? 'Uden et <i class="al">A</i> bliver blomsterne hvide.'
      : f.baerer ? 'Blomsterne bliver lilla, for <i class="al">A</i> er dominant. Planten kan give <i class="al">a</i> videre.'
      : 'Blomsterne bliver lilla.';
  }
  if (egenskab === 'albinisme'){
    return f.rec ? 'Uden et <i class="al">A</i> dannes der intet melanin: albinisme.'
      : f.baerer ? 'Barnet danner pigment, men er <strong>bærer</strong> af <i class="al">a</i>.'
      : 'Barnet danner pigment.';
  }
  if (f.koen === 'dreng'){
    return f.rec ? 'Y giver en dreng. Hans eneste X har <i class="al">a</i>, så han er rødgrøn farveblind.'
      : 'Y giver en dreng. Hans X har <i class="al">A</i>, så han har normalt farvesyn.';
  }
  return f.rec ? 'En pige med <i class="al">a</i> på begge X: rødgrøn farveblind.'
    : f.baerer ? 'En pige med normalt farvesyn, der er <strong>bærer</strong>.'
    : 'En pige med normalt farvesyn.';
}

/* hvad barnet fik fra hver forælder, og hvad det betyder */
function barnTekst(s){
  const e = EGENSKABER[s.egenskab];
  const aeg = s.mor[s.valg.mor], saed = s.far[s.valg.far], barn = samlet(aeg, saed);
  const paa = a => a === 'Y' ? 'Y' : genoHTML(a, e.x);
  return `${e.afkom} fik <strong>${paa(aeg)}</strong> fra ${s.egenskab === 'blomst' ? 'mor-planten' : 'mor'} og ` +
    `<strong>${paa(saed)}</strong> fra ${s.egenskab === 'blomst' ? 'far-planten' : 'far'}. ${omAfkommet(s.egenskab, barn)}`;
}

const barnAf = s => samlet(s.mor[s.valg.mor], s.far[s.valg.far]);

export function startForloeb({ skrivTrin, skrivKryds, videre }){
  const roligt = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const scene = el('scene');
  const tegnFigur = figur(scene, true);
  const ramme = trinramme(el('del-forloeb'), {
    navn: 'Nedarvningen', trin: TRIN, naarTrin: skrivTrin,
    videre: { tekst: 'Krydsningsskema ›', gaa: videre }
  });

  // det, figuren viser lige nu
  let s = { egenskab: 'albinisme', mor: 'Aa', far: 'Aa', valg: null };

  // hvert trins egen tilstand, så den er der endnu, når eleven kommer tilbage
  const albino = { valg: null, boern: [] };                       // trin 1-4
  const baerer = { mor: 'AA', far: 'AA', forsoeg: new Set() };    // opgave: bærere
  const begge = { forkert: false, valg: null };                   // opgave: aa × aa
  const xbund = { valg: null, boern: [] };                        // farvesyn
  const hvem = { forkert: new Set() };                            // opgave: hvem bliver farveblind
  const selv = { egenskab: 'blomst', mor: 'Aa', far: 'Aa', valg: null };

  /* ── animationen ─────────────────────────────────────── */
  let t = 0, maal = 0, billede = null, sidste = null, vedMaal = null;
  const tegn = () => {
    tegnFigur(t, s);
    scene.setAttribute('aria-label', figurTekst());
  };
  // nye forældre eller et skridt tilbage: figuren springer, i stedet for at
  // spille baglæns eller glide fra et andet krydsningsforsøg
  let foraeldre = '';
  function animer(til, { fra, saa } = {}){
    const nye = [s.egenskab, s.mor, s.far].join();
    if (fra !== undefined) t = fra;
    maal = til;
    vedMaal = saa || null;
    if (roligt || til < t || nye !== foraeldre) t = til;
    foraeldre = nye;
    tegn();
    if (t === maal){ faerdig(); return; }
    if (billede === null){ sidste = null; billede = requestAnimationFrame(loekke); }
  }
  function faerdig(){
    const f = vedMaal;
    vedMaal = null;
    if (f) f();
  }
  function loekke(nu){
    const dt = sidste === null ? 0 : Math.min(0.05, (nu - sidste) / 1000);
    sidste = nu;
    const skridt = dt / 1.1;                         // 1,1 s pr. trin
    t = Math.abs(maal - t) <= skridt ? maal : t + Math.sign(maal - t) * skridt;
    tegn();
    if (t !== maal){ billede = requestAnimationFrame(loekke); return; }
    billede = null;
    faerdig();
  }
  function figurTekst(){
    const e = EGENSKABER[s.egenskab];
    const g = x => genoHTML(x, e.x).replace(/<[^>]+>/g, '');
    let tekst = `${e.morNavn}: ${g(s.mor)}, ${faenotype(s.egenskab, s.mor).navn}. ${e.farNavn}: ${g(s.far)}, ${faenotype(s.egenskab, s.far).navn}.`;
    if (maal >= 3 && s.valg) tekst += ` Afkom: ${g(barnAf(s))}, ${faenotype(s.egenskab, barnAf(s)).navn}.`;
    return tekst;
  }

  /* ── små dele til sidefeltet ─────────────────────────── */
  function genoKnapper(boks, hvad, valgt, valg, vaelg){
    const e = EGENSKABER[s.egenskab];
    const seg = raekke(boks, hvad === 'mor' ? e.morNavn : e.farNavn, hvad);
    for (const g of valg){
      knap(seg, genoHTML(g, e.x), { klasse: 'btn-mini geno', presset: g === valgt,
        label: `${hvad === 'mor' ? e.morNavn : e.farNavn}: ${genoHTML(g, e.x).replace(/<[^>]+>/g, '')}`,
        klik: () => vaelg(g) });
    }
  }
  /* en række af de børn, der er lavet indtil nu, og en optælling */
  function flok(boern, egenskab, optael){
    const boks = ramme.ekstra();
    boks.textContent = '';
    if (!boern.length) return;
    const r = boks.appendChild(document.createElement('div'));
    r.className = 'tr-flok';
    boern.slice(-24).forEach(g => r.append(ikonSVG(egenskab, g, 'ikon')));
    const p = boks.appendChild(document.createElement('p'));
    p.className = 'tr-optael';
    p.innerHTML = optael;
  }
  const flertal = (n, en, flere) => `${n} ${n === 1 ? en : flere}`;

  /* ── trinene ─────────────────────────────────────────── */
  // start: når eleven kommer til trinnet. side: tekst og knapper.
  const TRINENE = [
    { // 1. forældrene
      start(){ s = { egenskab: 'albinisme', mor: 'Aa', far: 'Aa', valg: albino.valg }; animer(0); },
      side(){
        ramme.tekst('Mor og far har ikke albinisme. Men begge er <strong><i class="al">Aa</i></strong>: de er bærere af <i class="al">a</i>. ' +
          'Hver har to alleler af genet for tyrosinase, én på hvert kromosom i parret.');
      }
    },
    { // 2. kønscellerne
      start(){ s = { egenskab: 'albinisme', mor: 'Aa', far: 'Aa', valg: albino.valg }; animer(1); },
      side(){
        ramme.tekst('Når der dannes ægceller og sædceller, får hver <strong>kønscelle</strong> kun det ene kromosom fra parret, ' +
          'altså én allel. Fra <i class="al">Aa</i> får halvdelen <i class="al">A</i> og halvdelen <i class="al">a</i>. Det er <strong>Mendels 1. lov</strong>.');
      }
    },
    { // 3. befrugtningen
      start(){
        if (!albino.valg) albino.valg = { mor: lod(), far: lod() };
        s = { egenskab: 'albinisme', mor: 'Aa', far: 'Aa', valg: albino.valg };
        animer(2);
      },
      side(){
        ramme.tekst('En sædcelle befrugter en ægcelle. Hvilke to det bliver, er rent held: ' +
          'hver af mors ægceller og hver af fars sædceller har samme chance.');
      }
    },
    { // 4. barnet
      start(){
        if (!albino.valg) albino.valg = { mor: lod(), far: lod() };
        s = { egenskab: 'albinisme', mor: 'Aa', far: 'Aa', valg: albino.valg };
        if (!albino.boern.length) albino.boern.push(barnAf(s));
        animer(3, { saa: side });
      },
      side(){
        const klar = t === 3;
        ramme.tekst(klar ? barnTekst(s) + ' Tryk på <strong>Nyt barn</strong> nogle gange. Hvor ofte får barnet albinisme?' : '&nbsp;');
        const k = ramme.kontrol();
        knap(k.boks, 'Nyt barn', { klasse: 'btn-mini stor', klik: nytAlbino });
        k.faerdig();
        if (!klar) return;
        const syge = albino.boern.filter(g => g === 'aa').length, n = albino.boern.length;
        flok(albino.boern, 'albinisme',
          `${flertal(n, 'barn', 'børn')}: ${n - syge} med pigment, ${syge} med albinisme.` +
          (n >= 4 ? ' I gennemsnit får hvert fjerde barn albinisme, men hvert barn er en ny lodtrækning.' : ''));
      }
    },
    { // 5. opgave: to forældre uden albinisme får et barn med
      start(){
        if (ramme.erLoest()){
          s = { egenskab: 'albinisme', mor: 'Aa', far: 'Aa', valg: { mor: 1, far: 1 } };
          animer(3);
        } else {
          s = { egenskab: 'albinisme', mor: baerer.mor, far: baerer.far, valg: null };
          animer(0);
        }
      },
      side(){
        ramme.tekst('Et par uden albinisme får et barn med albinisme. Hvilke genotyper har forældrene? Vælg, og tryk på <strong>Tjek</strong>.');
        const k = ramme.kontrol();
        if (ramme.erLoest()){
          ramme.svar('Rigtigt. Begge er bærere: <i class="al">Aa</i>. Når begge giver <i class="al">a</i> videre, bliver barnet <i class="al">aa</i>. Det sker for hvert fjerde barn.', true);
          return;
        }
        const valg = ['AA', 'Aa', 'aa'];
        for (const p of ['mor', 'far']){
          genoKnapper(k.boks, p, baerer[p], valg, g => {
            baerer[p] = g;
            s = { egenskab: 'albinisme', mor: baerer.mor, far: baerer.far, valg: null };
            animer(0);
            ramme.svar('');
            side();
          });
        }
        knap(k.boks, 'Tjek', { klasse: 'btn-mini stor tjek', klik: tjekBaerer });
        k.faerdig();
      }
    },
    { // 6. opgave: aa × aa
      start(){
        s = { egenskab: 'albinisme', mor: 'aa', far: 'aa', valg: ramme.erLoest() ? begge.valg : null };
        animer(ramme.erLoest() ? 3 : 0);
      },
      side(){
        ramme.tekst('Begge forældre har albinisme. Kan de få et barn, der danner pigment?');
        const k = ramme.kontrol();
        if (ramme.erLoest()){
          ramme.svar('Rigtigt. Begge er <i class="al">aa</i> og kan kun give <i class="al">a</i> videre. Alle deres børn bliver <i class="al">aa</i> og får albinisme.', true);
          knap(k.boks, 'Nyt barn', { klasse: 'btn-mini stor', klik: () => {
            begge.valg = { mor: lod(), far: lod() };
            s = { ...s, valg: begge.valg };
            animer(3, { fra: 1 });
          } });
        } else {
          knap(k.boks, 'Ja', { klasse: 'btn-mini stor', nej: begge.forkert, klik: () => {
            begge.forkert = true;
            ramme.svar('Se på allelerne. Begge forældre er <i class="al">aa</i>, så hver kønscelle får <i class="al">a</i>. Hvor skulle barnet få et <i class="al">A</i> fra?', false);
            side();
          } });
          knap(k.boks, 'Nej', { klasse: 'btn-mini stor', klik: () => {
            begge.valg = { mor: lod(), far: lod() };
            s = { ...s, valg: begge.valg };
            ramme.loes();
            side();
            animer(3);
          } });
        }
        k.faerdig();
      }
    },
    { // 7. farvesyn: genet sidder på X
      start(){
        s = { egenskab: 'farvesyn', mor: 'Aa', far: 'AY', valg: xbund.valg };
        animer(xbund.valg ? 3 : 0, { saa: side });
      },
      side(){
        ramme.tekst('Rødgrøn farveblindhed er <strong>X-bunden</strong>. En kvinde har to X, en mand ét X og ét Y, ' +
          'og Y har ikke genet. Mor er bærer (X<sup><i class="al">A</i></sup>X<sup><i class="al">a</i></sup>), far ser normalt.');
        const k = ramme.kontrol();
        knap(k.boks, 'Nyt barn', { klasse: 'btn-mini stor', klik: nytX });
        k.faerdig();
        if (t !== 3 || !xbund.valg){ ramme.svar(xbund.valg ? '' : 'Tryk på <strong>Nyt barn</strong> nogle gange. Hvem bliver farveblinde?'); return; }
        ramme.svar(barnTekst(s));
        const tael = (koen, rec) => xbund.boern.filter(g => g.includes('Y') === (koen === 'dreng') && !g.includes('A') === rec).length;
        flok(xbund.boern, 'farvesyn',
          `Piger: ${tael('pige', false)} ser normalt, ${tael('pige', true)} farveblinde.<br>` +
          `Drenge: ${tael('dreng', false)} ser normalt, ${tael('dreng', true)} farveblinde.`);
      }
    },
    { // 8. opgave: hvem kan blive farveblind?
      start(){
        if (ramme.erLoest()){
          s = { egenskab: 'farvesyn', mor: 'Aa', far: 'AY', valg: { mor: 1, far: 1 } };
          animer(3);
        } else {
          s = { egenskab: 'farvesyn', mor: 'Aa', far: 'AY', valg: null };
          animer(0);
        }
      },
      side(){
        ramme.tekst('Mor er bærer, og far har normalt farvesyn. Hvem af deres børn kan blive farveblinde?');
        const k = ramme.kontrol();
        if (ramme.erLoest()){
          ramme.svar('Rigtigt: kun sønner. En søn får sit eneste X fra mor, og halvdelen af hendes ægceller har X<sup><i class="al">a</i></sup>. ' +
            'En datter får også fars X med <i class="al">A</i>. Hun ser normalt, men kan være bærer.', true);
          return;
        }
        const SVAR = {
          soenner: ['Kun sønner'],
          doetre: ['Kun døtre', 'En datter får fars X, og det har <i class="al">A</i>. Så har hun mindst ét <i class="al">A</i> og ser normalt.'],
          begge: ['Både sønner og døtre', 'En datter får fars X, og det har <i class="al">A</i>. Så har hun mindst ét <i class="al">A</i> og ser normalt.'],
          ingen: ['Ingen', 'Mor er bærer. En søn, der får hendes X med <i class="al">a</i>, har intet andet X med <i class="al">A</i>.']
        };
        const seg = k.boks.appendChild(document.createElement('div'));
        seg.className = 'tr-svarvalg';
        for (const [id, [navn, hvorfor]] of Object.entries(SVAR)){
          knap(seg, navn, { nej: hvem.forkert.has(id), klik: () => {
            if (id === 'soenner'){ ramme.loes(); TRINENE[7].start(); side(); return; }
            hvem.forkert.add(id);
            ramme.svar(hvorfor + ' Prøv igen.', false);
            side();
          } });
        }
        k.faerdig();
      }
    },
    { // 9. prøv selv
      start(){
        s = { ...selv };
        animer(selv.valg ? 3 : 0);
      },
      side(){
        const e = EGENSKABER[selv.egenskab];
        ramme.tekst('Vælg en egenskab og forældrenes genotyper. Tryk så på <strong>' + e.ny.replace(' ›', '') + '</strong>.');
        const k = ramme.kontrol();
        const seg = raekke(k.boks, 'Egenskab', 'egenskab');
        for (const [id, def] of Object.entries(EGENSKABER)){
          knap(seg, def.navn, { presset: id === selv.egenskab, klik: () => {
            if (id === selv.egenskab) return;
            const [mor, far] = def.start;
            Object.assign(selv, { egenskab: id, mor, far, valg: null });
            nytSelv(false);
          } });
        }
        for (const p of ['mor', 'far']){
          genoKnapper(k.boks, p, selv[p], e[p], g => { selv[p] = g; selv.valg = null; nytSelv(false); });
        }
        knap(k.boks, e.ny.replace(' ›', ''), { klasse: 'btn-mini stor', klik: () => nytSelv(true) });
        k.faerdig();
        ramme.svar(selv.valg && t === 3 ? barnTekst(s) : '');
      }
    }
  ];
  const side = () => TRINENE[ramme.trin].side();

  function nytAlbino(){
    albino.valg = { mor: lod(), far: lod() };
    s = { egenskab: 'albinisme', mor: 'Aa', far: 'Aa', valg: albino.valg };
    albino.boern.push(barnAf(s));
    animer(3, { fra: 1, saa: side });
    side();
  }
  function tjekBaerer(){
    const { mor, far } = baerer;
    const navn = { mor: 'Mor', far: 'Far' };
    let tekst;
    if (mor === 'aa' || far === 'aa'){
      tekst = mor === far ? 'Begge er <i class="al">aa</i> og ville selv have albinisme. Men forældrene danner pigment.'
        : `${navn[mor === 'aa' ? 'mor' : 'far']} er <i class="al">aa</i> og ville selv have albinisme. Men forældrene danner pigment.`;
    } else if (mor === 'AA' || far === 'AA'){
      tekst = mor === far ? 'Begge er <i class="al">AA</i> og kan kun give <i class="al">A</i> videre. Så får barnet mindst ét <i class="al">A</i> og danner pigment.'
        : `${navn[mor === 'AA' ? 'mor' : 'far']} er <i class="al">AA</i> og kan kun give <i class="al">A</i> videre. Så får barnet mindst ét <i class="al">A</i> og danner pigment.`;
    }
    if (tekst){ ramme.svar(tekst + ' Prøv igen.', false); return; }
    ramme.loes();
    s = { egenskab: 'albinisme', mor: 'Aa', far: 'Aa', valg: { mor: 1, far: 1 } };
    side();
    animer(3);
  }
  function nytX(){
    xbund.valg = { mor: lod(), far: lod() };
    s = { egenskab: 'farvesyn', mor: 'Aa', far: 'AY', valg: xbund.valg };
    xbund.boern.push(barnAf(s));
    animer(3, { fra: xbund.boern.length > 1 ? 1 : 0, saa: side });
    side();
  }
  function nytSelv(barn){
    if (barn) selv.valg = { mor: lod(), far: lod() };
    s = { ...selv };
    skrivKryds(selv);
    if (barn) animer(3, { fra: 0, saa: side }); else animer(0);
    side();
  }

  ramme.vedSkift(i => {
    TRINENE[i].start();
    side();
  });

  return {
    /* fra adressen: s= er trinnet (1-9). Ældre links havde kun egenskab og
       forældre (e=, m=, f=); de åbner «Prøv selv» med dem. */
    vis(p){
      const n = parseInt(p.get('s'), 10);
      let i = Number.isInteger(n) ? n - 1 : 0;
      if (!p.has('s') && ['e', 'm', 'f'].some(x => p.has(x))) i = PROEV;
      if (i === PROEV){
        const id = Object.hasOwn(EGENSKABER, p.get('e') || '') ? p.get('e') : selv.egenskab;
        const e = EGENSKABER[id];
        const v = (liste, x, start) => liste.includes(x) ? x : start;
        const ny = { egenskab: id, mor: v(e.mor, p.get('m'), e.start[0]), far: v(e.far, p.get('f'), e.start[1]) };
        if (ny.egenskab !== selv.egenskab || ny.mor !== selv.mor || ny.far !== selv.far) Object.assign(selv, ny, { valg: null });
        if (ramme.trin === PROEV){ s = { ...selv }; animer(selv.valg ? 3 : 0); side(); }
      }
      ramme.vis(i);
    }
  };
}
