/* Årstider — tilstand, kontroller, aflæsninger og graf. 3D-figuren ligger i
   scene.js og hentes til sidst; alt herinde virker uden den. */
import {GRAD, STEDER, MDR_KORT, MDR_START, datoNavn, saetHaeldning, deklination,
        solhoejde, middagshoejde, daglaengde, indstraaling} from './model.js';
import {tegnFlad} from './flad.js';

const el = id => document.getElementById(id);
const komma = (v,n)=> v.toFixed(n).replace('.',',').replace('-','−');
const rolig = matchMedia('(prefers-reduced-motion: reduce)').matches;

const S = {
  dato: 172, time: 12, haeld: 23.44,
  sted: STEDER.find(s=>s.id==='kbh'),
  koerDoegn:false, koerAar:!rolig, baneview:false,
  ringe:true, projektor:false, graf:'doegn'
};
let figur=null, flad=false;

/* Siden tegnes kun, når noget rører på sig. vaek() holder løkken i gang lidt
   endnu, så kameraets glidning når at falde til ro. */
let rest=90;
const vaek=()=>{ rest=90; };

/* ── Tekster ───────────────────────────────────────────── */
const kortNavn = s => s.navn.split(',')[0];
const bredde = lat => { const b=Math.abs(lat);
  return komma(b, b%1?1:0)+'°'+(lat<0?' S':lat>0?' N':''); };
const stedNavn = s => s.navn+', '+bredde(s.lat);
function klokken(t){ const m=Math.round(t*60);
  return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'); }

const GRAFER = {
  doegn: {titel:'Solhøjde gennem døgnet',
          note:()=>'Under 0° er solen nede. Den orange streg er klokken nu.'},
  middag:{titel:'Middagshøjde gennem året',
          note:()=>Math.abs(S.sted.lat)>=S.haeld && Math.abs(S.sted.lat)<=90-S.haeld
            ? `Forskel på sommer og vinter: ${komma(2*S.haeld,1)}° (to gange aksens hældning).`
            : 'Den orange streg er datoen nu.'},
  dagl:  {titel:'Daglængde gennem året',
          note:()=>'Flad ved 24 timer: midnatssol. Flad ved 0: polarnat.'},
  straal:{titel:'Indstråling pr. døgn gennem året',
          note:()=>'I toppen af atmosfæren: solhøjde og daglængde tilsammen.'}
};

function aarstidTekst(dag, dagl){
  if(S.haeld < 0.35) return ['Ingen hældning — så er der ingen årstider','var(--slate)'];
  if(dagl>=23.99) return ['Midnatssol — solen går slet ikke ned','var(--amber)'];
  if(dagl<=0.01)  return ['Polarnat — solen kommer slet ikke op','var(--grape)'];
  const naer=(a,b)=>Math.abs(((a-b+182.5)%365+365)%365-182.5)<4;
  const syd=S.sted.lat<-5;
  if(naer(dag,172)) return [syd ? 'Solhverv i juni — vinter på sydlige bredder'
                                : 'Sommersolhverv — nordpolen hælder mod solen','var(--coral)'];
  if(naer(dag,355)) return [syd ? 'Solhverv i december — sommer på sydlige bredder'
                                : 'Vintersolhverv — nordpolen hælder væk fra solen','var(--blue)'];
  if(naer(dag,79))  return ['Jævndøgn i marts — aksen på tværs af sollyset','var(--lime)'];
  if(naer(dag,266)) return ['Jævndøgn i september — aksen på tværs af sollyset','var(--teal)'];
  const d=deklination(dag)/GRAD;
  return ['Solen står lodret over '+komma(Math.abs(d),1)+'° '+(d<0?'S':'N'),'var(--amber)'];
}

/* ── Grafen ────────────────────────────────────────────── */
const gl = el('graf'), gg = gl.getContext('2d');
const SKRIFT='600 11px Archivo, system-ui, sans-serif', GRAA='#445654';

function tegnGraf(){
  const bw=gl.clientWidth, bh=gl.clientHeight; if(!bw||!bh) return;
  const dpr=Math.min(devicePixelRatio||1,2);
  if(gl.width!==Math.round(bw*dpr)||gl.height!==Math.round(bh*dpr)){
    gl.width=Math.round(bw*dpr); gl.height=Math.round(bh*dpr); }
  gg.setTransform(dpr,0,0,dpr,0,0);
  gg.clearRect(0,0,bw,bh);
  const L=44,R=9,T=6,B=19,PAD=4, w=bw-L-R, h=bh-T-B, lat=S.sted.lat;

  gg.fillStyle='#F3FAFE'; gg.fillRect(L,T,w,h);
  gg.font=SKRIFT; gg.textAlign='center';

  let X, Y, ymin, ymax, farve, nuX, nuY, enhed, maerker, nuTekst;
  const punkter=[];
  const saetY=()=>{ Y=v=>T+h-PAD-(v-ymin)/(ymax-ymin)*(h-2*PAD); };

  if(S.graf==='doegn'){
    const N=193; let lo=90, hi=-90;
    for(let i=0;i<N;i++){
      const t=i*24/(N-1), v=solhoejde(lat,S.dato,t)/GRAD;
      punkter.push([t,v]); if(v<lo)lo=v; if(v>hi)hi=v;
    }
    ymin=Math.max(-90,Math.min(-30,Math.floor(lo/30)*30));
    ymax=Math.min(90,Math.max(30,Math.ceil(hi/30)*30));
    maerker=[-90,-60,-30,0,30,60,90];
    X=v=>L+v/24*w; saetY(); farve='#FFB300'; enhed='grader';
    gg.strokeStyle='rgba(23,33,31,0.12)'; gg.lineWidth=1;
    for(let t=0;t<=24;t+=6){ const x=X(t);
      gg.beginPath(); gg.moveTo(x,T); gg.lineTo(x,T+h); gg.stroke();
      gg.fillStyle=GRAA; gg.textAlign=t===24?'right':'center';
      gg.fillText('kl. '+t, t===24?x+R-1:x, bh-5); }
    nuX=X(S.time); nuY=Y(solhoejde(lat,S.dato,S.time)/GRAD); nuTekst=klokken(S.time);
  } else {
    const N=183; let lo=1e9;
    const f = S.graf==='middag' ? d=>middagshoejde(lat,d)/GRAD
            : S.graf==='dagl'   ? d=>daglaengde(lat,d)
            :                     d=>indstraaling(lat,d);
    for(let i=0;i<N;i++){
      const d=1+i*364/(N-1), v=f(d);
      punkter.push([d,v]); if(v<lo)lo=v;
    }
    ymin = S.graf==='middag' && lo<0 ? Math.floor(lo/30)*30 : 0;
    ymax = S.graf==='middag' ? 90 : S.graf==='dagl' ? 24 : 13;
    maerker = S.graf==='middag' ? [-60,-30,0,30,60,90] : S.graf==='dagl' ? [0,6,12,18,24] : [0,3,6,9,12];
    X=v=>L+(v-1)/364*w; saetY();
    farve = S.graf==='middag' ? '#0E86C8' : S.graf==='dagl' ? '#FFB300' : '#5FB030';
    enhed = S.graf==='middag' ? 'grader' : S.graf==='dagl' ? 'timer' : 'kWh/m²';
    gg.strokeStyle='rgba(23,33,31,0.12)'; gg.lineWidth=1; gg.fillStyle=GRAA;
    for(let m=0;m<12;m++){ const x=X(MDR_START[m]);
      gg.beginPath(); gg.moveTo(x,T); gg.lineTo(x,T+h); gg.stroke();
      gg.fillText(MDR_KORT[m], x+w/24, bh-5); }
    nuX=X(S.dato); nuY=Y(f(S.dato)); nuTekst=datoNavn(S.dato);
  }

  if(ymin<0){
    /* solen er nede: tonet flade og stiplet nul-linje */
    gg.fillStyle='rgba(23,33,31,0.10)'; gg.fillRect(L,Y(0),w,T+h-Y(0));
    gg.strokeStyle='rgba(23,33,31,0.5)'; gg.setLineDash([3,3]); gg.lineWidth=1.5;
    gg.beginPath(); gg.moveTo(L,Y(0)); gg.lineTo(L+w,Y(0)); gg.stroke(); gg.setLineDash([]);
  }

  gg.textAlign='right'; gg.fillStyle=GRAA;
  for(const v of maerker){
    if(v<ymin||v>ymax) continue;
    gg.fillText(komma(v,0), L-5, Math.max(T+8,Math.min(T+h,Y(v)+4)));
  }
  gg.save(); gg.translate(11,T+h/2); gg.rotate(-Math.PI/2);
  gg.textAlign='center'; gg.fillText(enhed,0,0); gg.restore();

  const nul=Y(0);
  const spor=()=>punkter.forEach(([a,b],i)=> i? gg.lineTo(X(a),Y(b)) : gg.moveTo(X(a),Y(b)));
  gg.beginPath(); spor();
  gg.lineTo(X(punkter[punkter.length-1][0]),nul); gg.lineTo(X(punkter[0][0]),nul); gg.closePath();
  gg.fillStyle=farve+'33'; gg.fill();
  gg.beginPath(); spor();
  gg.strokeStyle=farve; gg.lineWidth=2.6; gg.lineJoin='round'; gg.stroke();

  /* hvor er vi nu */
  gg.strokeStyle='#FF6A3D'; gg.lineWidth=2;
  gg.beginPath(); gg.moveTo(nuX,T); gg.lineTo(nuX,T+h); gg.stroke();
  gg.beginPath(); gg.arc(nuX,nuY,5,0,Math.PI*2);
  gg.fillStyle='#FF6A3D'; gg.fill(); gg.strokeStyle='#17211F'; gg.lineWidth=1.8; gg.stroke();
  /* teksten står på den side af stregen og i den ende, hvor kurven ikke er */
  const hoejre=nuX<L+w*0.62;
  gg.font='700 12px Archivo, system-ui, sans-serif'; gg.textAlign=hoejre?'left':'right';
  const tx=nuX+(hoejre?7:-7), ty=nuY<T+h/2 ? T+h-7 : T+14;
  gg.lineWidth=4; gg.strokeStyle='#F3FAFE'; gg.strokeText(nuTekst,tx,ty);
  gg.fillStyle='#A8350F'; gg.fillText(nuTekst,tx,ty);

  gg.strokeStyle='#17211F'; gg.lineWidth=1.5; gg.strokeRect(L,T,w,h);
}

function saetGraf(navn){
  S.graf=navn;
  document.querySelectorAll('.tal button').forEach(b=>
    b.setAttribute('aria-pressed', String(b.dataset.graf===navn)));
}

/* ── Kontroller ────────────────────────────────────────── */
const valg=el('sted');
for(const [g,navn] of [['nord','Nordlig halvkugle'],['syd','Ækvator og sydlig halvkugle']]){
  const gr=document.createElement('optgroup'); gr.label=navn;
  for(const s of STEDER.filter(x=>x.g===g)) gr.append(new Option(kortNavn(s)+' · '+bredde(s.lat), s.id));
  valg.append(gr);
}
valg.value=S.sted.id;
function vaelgSted(id){
  const s=STEDER.find(x=>x.id===id); if(!s) return;
  S.sted=s; valg.value=id;
}
valg.addEventListener('change', ()=>{ vaelgSted(valg.value); gemTilstand(); });

const inpDato=el('inp-dato'), inpTime=el('inp-time'), inpHaeld=el('inp-haeld');
function koer(aar, doegn){
  S.koerAar=aar; S.koerDoegn=doegn;
  for(const [id,til,navn] of [['btn-aar',aar,'Kør året'],['btn-doegn',doegn,'Kør døgnet']]){
    el(id).setAttribute('aria-pressed',String(til));
    el(id).innerHTML=`<span aria-hidden="true">${til?'❚❚':'▶'}</span> <span class="navn">${til?'Pause':navn}</span>`;
    el(id).setAttribute('aria-label',(til?'Pause: ':'')+navn);
  }
}
el('btn-aar').addEventListener('click', ()=>koer(!S.koerAar, S.koerDoegn));
el('btn-doegn').addEventListener('click', ()=>koer(S.koerAar, !S.koerDoegn));

/* Den, der trækker i tiden, bestemmer: afspilningen holder pause. */
inpDato.addEventListener('input', ()=>{ koer(false,false); S.dato=+inpDato.value; gemTilstand(); });
inpTime.addEventListener('input', ()=>{ koer(false,false); S.time=+inpTime.value; gemTilstand(); });
function saetHaeld(v){ S.haeld=v; saetHaeldning(v); inpHaeld.value=v; }
inpHaeld.addEventListener('input', ()=>{ saetHaeld(+inpHaeld.value); gemTilstand(); });
el('btn-haeld').addEventListener('click', ()=>{ saetHaeld(23.44); gemTilstand(); });
el('btn-haeld0').addEventListener('click', ()=>{ saetHaeld(0); gemTilstand(); });

/* Mærkedage: hop dertil, og drej kameraet, så dagsiden kan ses. */
document.querySelectorAll('[data-dag]').forEach(b=>b.addEventListener('click', ()=>{
  koer(false,false);
  S.dato=+b.dataset.dag; inpDato.value=S.dato; gemTilstand();
  if(figur) figur.drejTil(+b.dataset.az);
}));
document.querySelectorAll('[data-kl]').forEach(b=>b.addEventListener('click', ()=>{
  koer(false,false); S.time=+b.dataset.kl; inpTime.value=S.time; gemTilstand();
}));
document.querySelectorAll('.tal button').forEach(b=>
  b.addEventListener('click', ()=>{ saetGraf(b.dataset.graf); gemTilstand(); }));

function trykknap(id, fn){
  const b=el(id);
  b.addEventListener('click', ()=>{
    const ny=b.getAttribute('aria-pressed')!=='true';
    b.setAttribute('aria-pressed', String(ny)); fn(ny);
  });
}
trykknap('btn-bane', v=>{ S.baneview=v; if(figur) figur.saetBane(v); el('bane-noegle').hidden=!v; el('ring-noegle').hidden=v||!S.ringe; });
trykknap('btn-ringe', v=>{ S.ringe=v; el('ring-noegle').hidden=S.baneview||!v; });
trykknap('btn-projektor', v=>{ S.projektor=v; document.body.dataset.projektor=v?'1':'0'; });
el('bagside').addEventListener('click', ()=>figur&&figur.visSted());

/* ── Tilstand i adressen ───────────────────────────────── */
let gemTimer=null;
function gemTilstand(){
  vaek(); clearTimeout(gemTimer);
  gemTimer=setTimeout(()=>{
    history.replaceState(null,'',
      `#sted=${S.sted.id}&dato=${Math.max(1,Math.round(S.dato))}&time=${S.time.toFixed(2)}&haeld=${S.haeld.toFixed(2)}`
      + (S.graf==='doegn'?'':`&graf=${S.graf}`));
    sigTilstand();
  },400);
}
function laesTilstand(){
  const q=new URLSearchParams(location.search);
  const hh=new URLSearchParams(location.hash.replace(/^#/,''));
  const hent=k=>hh.get(k) ?? q.get(k);
  const tal=(k,min,max)=>{ const v=parseFloat(hent(k)); return isFinite(v)?Math.max(min,Math.min(max,v)):null; };
  vaelgSted(hent('sted'));
  const dato=tal('dato',1,365), time=tal('time',0,24), haeld=tal('haeld',0,45);
  if(dato!==null) S.dato=dato;
  if(time!==null) S.time=time;
  if(haeld!==null) saetHaeld(haeld);
  if(GRAFER[hent('graf')]) saetGraf(hent('graf'));
  /* Et link til en bestemt dato skal vise den dato og ikke løbe videre. */
  koer(S.koerAar && dato===null, false);
  if(q.get('projektor')==='1'||q.get('mode')==='teach') el('btn-projektor').click();
}

/* ── Skærmlæsere: først når hånden er sluppet ──────────── */
function sigTilstand(){
  el('live').textContent = `${stedNavn(S.sted)}, ${datoNavn(S.dato)} klokken ${klokken(S.time)}: `
    + `solhøjde ${komma(solhoejde(S.sted.lat,S.dato,S.time)/GRAD,1)} grader. `
    + `Middagshøjde ${komma(middagshoejde(S.sted.lat,S.dato)/GRAD,1)} grader. `
    + `Daglængde ${komma(daglaengde(S.sted.lat,S.dato),1)} timer. `
    + `Indstråling ${komma(indstraaling(S.sted.lat,S.dato),2)} kilowatttimer pr. kvadratmeter i døgnet.`;
}

/* ── Løkken ────────────────────────────────────────────── */
const saetTekst=(id,t)=>{ const e=el(id); if(e.textContent!==t) e.textContent=t; };

function opdater(dt){
  if(S.koerDoegn){
    S.time += dt*2.2;
    if(S.time>=24){ S.time-=24; if(!S.koerAar) S.dato=Math.round(S.dato)%365+1; }
  }
  if(S.koerAar){
    S.dato += dt*11;
    if(S.dato>=365.5) S.dato-=365;
  }
  const dag=S.dato, lat=S.sted.lat;
  if(S.koerDoegn||S.koerAar||dt===0){ inpDato.value=Math.round(dag); inpTime.value=S.time.toFixed(2); }

  saetTekst('v-dato', datoNavn(dag));
  saetTekst('v-time', klokken(S.time));
  saetTekst('v-haeld', komma(S.haeld,1)+'°');
  inpDato.setAttribute('aria-valuetext', datoNavn(dag));
  inpTime.setAttribute('aria-valuetext', 'klokken '+klokken(S.time));
  inpHaeld.setAttribute('aria-valuetext', komma(S.haeld,1)+' grader');

  const dagl=daglaengde(lat,dag);
  saetTekst('val-hoejde', komma(solhoejde(lat,dag,S.time)/GRAD,1)+'°');
  saetTekst('val-middag', komma(middagshoejde(lat,dag)/GRAD,1)+'°');
  saetTekst('val-dagl', klokken(dagl));
  saetTekst('val-straal', komma(indstraaling(lat,dag),2));
  saetTekst('graf-titel', GRAFER[S.graf].titel);
  saetTekst('graf-note', GRAFER[S.graf].note());
  gl.setAttribute('aria-label', `${GRAFER[S.graf].titel}, ${stedNavn(S.sted)}`);
  saetTekst('n-vende', komma(S.haeld,1)+'°');
  saetTekst('n-polar', komma(90-S.haeld,1)+'°');
  saetTekst('maerkat', kortNavn(S.sted));
  saetTekst('bagside', kortNavn(S.sted)+' er på bagsiden — vis stedet');

  const [tekst,pc]=aarstidTekst(dag,dagl);
  if(el('badge-txt').textContent!==tekst){ el('badge-txt').textContent=tekst; el('badge').style.setProperty('--pc',pc); }

  tegnGraf();
  if(figur) figur.opdater();
  else if(flad) tegnFlad(el('flad'), S);
}

let sidstTid=performance.now();
function løkke(nu){
  const dt=Math.min(Math.max(nu-sidstTid,0)/1000, 0.1);
  sidstTid=nu;
  if(S.koerAar||S.koerDoegn||rest>0){ rest--; opdater(dt); }
  requestAnimationFrame(løkke);
}

laesTilstand();
opdater(0);
for(const h of ['input','change','click','keydown','pointerdown','pointermove','wheel','touchmove'])
  addEventListener(h, vaek, {capture:true, passive:true});
new ResizeObserver(()=>{ if(figur) figur.tilpas(); if(flad) maalBesked(); vaek(); }).observe(el('view'));
new ResizeObserver(vaek).observe(gl);
if(document.fonts) document.fonts.ready.then(vaek);
requestAnimationFrame(løkke);

/* ── 3D-figuren ────────────────────────────────────────── */
/* Beskeden får sin egen stribe nederst, så den ikke dækker tegningen. */
const maalBesked=()=>el('view').style.setProperty('--bund', el('besked').offsetHeight+'px');
function visFlad(besked){
  flad=true; el('flad').hidden=false; el('besked').hidden=false; el('besked').textContent=besked;
  el('view').classList.add('er-flad'); maalBesked();
  for(const id of ['btn-bane','hint','maalestok','scene']) el(id).hidden=true;
  vaek();
}
const langsom=setTimeout(()=>visFlad('Henter 3D-figuren … Den flade tegning, grafen og tallene virker imens.'), 4000);
try{
  const {byg}=await import('./scene.js');
  el('scene').hidden=false;
  figur=byg({lærred:el('scene'), visning:el('view'), S, rolig, maerkat:el('maerkat'), bagsideKnap:el('bagside')});
  clearTimeout(langsom); flad=false; el('view').classList.remove('er-flad');
  el('flad').hidden=true; el('besked').hidden=true;
  for(const id of ['btn-bane','hint','maalestok']) el(id).hidden=false;
  vaek();
}catch(fejl){
  clearTimeout(langsom); figur=null;
  console.warn('3D-figuren kunne ikke startes:', fejl);
  visFlad('3D-figuren kan ikke vises her. Den flade tegning, grafen og tallene virker som normalt.');
}
