/* Tidevand — tilstand, kontroller, aflæsninger og kurve. 3D-figuren ligger i
   scene.js og hentes til sidst; alt herinde virker uden den. */
import {STEDER, SPAEND_MAX, N_KURVE, farve, skalaT, elongation,
        beregnKurve, kurveData, forstoerrelse} from './model.js';
import {tegnFlad} from './flad.js';

const el = id => document.getElementById(id);
const rolig = matchMedia('(prefers-reduced-motion: reduce)').matches;

const S = {
  dag: 0, time: 0, overdriv: 55,
  sted: STEDER.find(s=>s.id==='esbjerg'),
  koerer: !rolig, medSol: true, visBule: true, farver: true, projektor: false
};
const tid = () => S.dag*24 + S.time;
let figur=null, flad=false;

/* Siden tegnes kun, når noget rører på sig eller lige er ændret. */
let rest=30;
const vaek=()=>{ rest=30; };

/* ── Tal og tekst ──────────────────────────────────────── */
const kortNavn = s => s.navn.split(',')[0];
const meter = v => (Math.abs(v)<1 ? v.toFixed(2) : v.toFixed(1)).replace('.',',');
const medFortegn = v => (v>=0?'+':'−')+meter(Math.abs(v));
const formatTal = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ');
function timer(t, nul){ const m=Math.round(t*60);
  return String(Math.floor(m/60)).padStart(nul?2:1,'0')+':'+String(m%60).padStart(2,'0'); }

function faseNavn(e){ // e = månens vinkel fra solen i grader, 0 = nymåne
  const d=Math.min(e, 360-e);
  if(d<30||d>150) return 'Springflod';
  if(d>60&&d<120) return 'Nipflod';
  return 'Mellem';
}

/* ── Kurven ────────────────────────────────────────────── */
const kl = el('kurve'), kg = kl.getContext('2d');
const SKRIFT='600 11px Archivo, system-ui, sans-serif', GRAA='#445654';
function tegnKurve(t){
  const bw=kl.clientWidth, bh=kl.clientHeight; if(!bw||!bh) return;
  const dpr=Math.min(devicePixelRatio||1,2);
  if(kl.width!==Math.round(bw*dpr)||kl.height!==Math.round(bh*dpr)){
    kl.width=Math.round(bw*dpr); kl.height=Math.round(bh*dpr); }
  kg.setTransform(dpr,0,0,dpr,0,0);
  kg.clearRect(0,0,bw,bh);

  const L=52, R=8, T=6, B=19, w=bw-L-R, h=bh-T-B;
  const amp=Math.max(kurveData.spaend/2*1.18, 0.05);
  const t0=kurveData.t[0], t1=kurveData.t[N_KURVE-1];
  const X=v=>L+(v-t0)/(t1-t0)*w;
  const Y=v=>T+h/2-(v/amp)*(h/2);

  kg.fillStyle='#F3FAFE'; kg.fillRect(L,T,w,h);
  kg.save(); kg.beginPath(); kg.rect(L,T,w,h); kg.clip();

  /* lodret gitter hver 6. time, regnet fra midnat */
  kg.strokeStyle='rgba(23,33,31,0.12)'; kg.lineWidth=1;
  const t6=Math.ceil(t0/6)*6;
  for(let tt=t6; tt<=t1; tt+=6){ const x=X(tt);
    kg.beginPath(); kg.moveTo(x,T); kg.lineTo(x,T+h); kg.stroke(); }

  /* nul-linje = middelvandstand */
  kg.strokeStyle='rgba(23,33,31,0.5)'; kg.setLineDash([3,3]); kg.lineWidth=1.5;
  kg.beginPath(); kg.moveTo(L,Y(0)); kg.lineTo(L+w,Y(0)); kg.stroke(); kg.setLineDash([]);

  /* selve kurven */
  const spor=()=>{ for(let i=0;i<N_KURVE;i++) kg[i?'lineTo':'moveTo'](X(kurveData.t[i]),Y(kurveData.v[i])); };
  kg.beginPath(); spor();
  kg.lineTo(X(t1),Y(0)); kg.lineTo(X(t0),Y(0)); kg.closePath();
  kg.fillStyle='rgba(14,134,200,0.22)'; kg.fill();
  kg.beginPath(); spor();
  kg.strokeStyle='#0E86C8'; kg.lineWidth=2.6; kg.lineJoin='round'; kg.stroke();

  /* nu */
  const xn=X(t), yn=Y(kurveData.nu);
  kg.strokeStyle='#FF6A3D'; kg.lineWidth=2;
  kg.beginPath(); kg.moveTo(xn,T); kg.lineTo(xn,T+h); kg.stroke();
  kg.beginPath(); kg.arc(xn,yn,5,0,Math.PI*2);
  kg.fillStyle='#FF6A3D'; kg.fill(); kg.strokeStyle='#17211F'; kg.lineWidth=1.8; kg.stroke();
  kg.font='700 12px Archivo, system-ui, sans-serif'; kg.textAlign='left';
  const tekst='nu', ty=yn<T+h/2 ? T+h-7 : T+14;
  kg.lineWidth=4; kg.strokeStyle='#F3FAFE'; kg.strokeText(tekst,xn+7,ty);
  kg.fillStyle='#A8350F'; kg.fillText(tekst,xn+7,ty);
  kg.restore();

  /* akserne */
  kg.font=SKRIFT; kg.fillStyle=GRAA; kg.textAlign='center';
  for(let tt=t6; tt<=t1; tt+=6){ const x=X(tt);
    if(x>L+12&&x<L+w-10) kg.fillText('kl. '+((Math.round(tt)%24)+24)%24, x, bh-5); }
  kg.textAlign='right';
  const yv=kurveData.spaend/2, ytal=yv.toFixed(yv<1?2:1).replace('.',',');
  kg.fillText('+'+ytal, L-5, Y(yv)+4);
  kg.fillText('0', L-5, Y(0)+4);
  kg.fillText('−'+ytal, L-5, Y(-yv)+4);
  kg.save(); kg.translate(11,T+h/2); kg.rotate(-Math.PI/2);
  kg.textAlign='center'; kg.fillText('meter', 0, 0); kg.restore();
  kg.strokeStyle='#17211F'; kg.lineWidth=1.5; kg.strokeRect(L,T,w,h);
}

/* ── Måneskiven ────────────────────────────────────────── */
const fg = el('fase').getContext('2d');
function tegnFase(belyst, voksende){
  const s=88, r=40, c=s/2;
  fg.clearRect(0,0,s,s);
  fg.fillStyle='#2A3330'; fg.beginPath(); fg.arc(c,c,r,0,Math.PI*2); fg.fill();
  fg.fillStyle='#FFF3DC';
  const k=Math.max(0,Math.min(1,belyst));
  const ex=r*Math.abs(1-2*k);
  fg.beginPath();
  if(voksende) fg.arc(c,c,r,-Math.PI/2,Math.PI/2,false);
  else         fg.arc(c,c,r, Math.PI/2,-Math.PI/2,false);
  if(voksende) fg.ellipse(c,c,ex,r,0,Math.PI/2,-Math.PI/2, k<=0.5);
  else         fg.ellipse(c,c,ex,r,0,-Math.PI/2,Math.PI/2, k<=0.5);
  fg.closePath(); fg.fill();
  fg.strokeStyle='#17211F'; fg.lineWidth=5; fg.beginPath(); fg.arc(c,c,r,0,Math.PI*2); fg.stroke();
}

/* ── Farveskalaen på figuren ───────────────────────────── */
(function legende(){
  const stops=[];
  for(let i=0;i<=40;i++){
    const t=i/40, c=farve(Math.pow(t,1/0.38)*SPAEND_MAX);
    stops.push(`rgb(${c[0]|0},${c[1]|0},${c[2]|0}) ${(t*100).toFixed(1)}%`);
  }
  el('lg-bar').style.background=`linear-gradient(90deg,${stops.join(',')})`;
  for(const v of [0,1,3,8,16]){
    const s=document.createElement('span'); s.textContent = v===16?'16 m':v;
    s.style.left=(skalaT(v)*100).toFixed(1)+'%';
    if(v===0) s.style.transform='none'; if(v===16) s.style.transform='translateX(-100%)';
    el('lg-tick').append(s);
  }
})();

/* ── Kontroller ────────────────────────────────────────── */
const valg=el('sted');
for(const [g,navn] of [['stort','Meget tidevand'],['lidt','Lidt tidevand']]){
  const gr=document.createElement('optgroup'); gr.label=navn;
  for(const s of STEDER.filter(x=>x.g===g)) gr.append(new Option(kortNavn(s)+' · '+meter(s.spaend)+' m', s.id));
  valg.append(gr);
}
valg.value=S.sted.id;
function vaelgSted(id){
  const s=STEDER.find(x=>x.id===id); if(!s) return;
  S.sted=s; valg.value=id;
}
valg.addEventListener('change', ()=>{ vaelgSted(valg.value); gemTilstand(); });

function koer(v){
  S.koerer=v;
  const b=el('btn-play');
  b.setAttribute('aria-pressed',String(v));
  b.innerHTML=`<span aria-hidden="true">${v?'❚❚':'▶'}</span> <span class="navn">${v?'Pause':'Kør tiden'}</span>`;
  b.setAttribute('aria-label', v?'Pause: Kør tiden':'Kør tiden');
}
el('btn-play').addEventListener('click', ()=>{ koer(!S.koerer); if(!S.koerer) gemTilstand(); });

const inpDag=el('inp-dag'), inpTime=el('inp-time'), inpOver=el('inp-overdriv');
/* Den, der trækker i tiden, bestemmer: afspilningen holder pause. */
inpDag.addEventListener('input', ()=>{ koer(false); S.dag=+inpDag.value; gemTilstand(); });
inpTime.addEventListener('input', ()=>{ koer(false); S.time=+inpTime.value; gemTilstand(); });
inpOver.addEventListener('input', ()=>{ S.overdriv=+inpOver.value; });
document.querySelectorAll('[data-dag]').forEach(b=>b.addEventListener('click', ()=>{
  koer(false); S.dag=+b.dataset.dag; inpDag.value=S.dag; gemTilstand(); }));
document.querySelectorAll('[data-kl]').forEach(b=>b.addEventListener('click', ()=>{
  koer(false); S.time=+b.dataset.kl; inpTime.value=S.time; gemTilstand(); }));

function trykknap(id, fn){
  const b=el(id);
  b.addEventListener('click', ()=>{
    const ny=b.getAttribute('aria-pressed')!=='true';
    b.setAttribute('aria-pressed', String(ny)); fn(ny);
  });
}
trykknap('btn-sol', v=>{ S.medSol=v; sigTilstand(); });
trykknap('btn-projektor', v=>{ S.projektor=v; document.body.dataset.projektor=v?'1':'0'; });
el('valg-bule').addEventListener('change', e=>{ S.visBule=e.target.checked; });
el('valg-farver').addEventListener('change', e=>{ S.farver=e.target.checked; el('skala').hidden=!S.farver||flad; });

/* Menuen «Vis» lukkes med Esc og ved klik udenfor. */
const vis=el('vis');
addEventListener('pointerdown', e=>{ if(vis.open&&!vis.contains(e.target)) vis.open=false; });
vis.addEventListener('keydown', e=>{ if(e.key==='Escape'&&vis.open){ vis.open=false; vis.querySelector('summary').focus(); } });

/* ── Tilstand i adressen ───────────────────────────────── */
let gemTimer=null;
function gemTilstand(){
  vaek(); clearTimeout(gemTimer);
  gemTimer=setTimeout(()=>{
    history.replaceState(null,'',`#sted=${S.sted.id}&dag=${S.dag}&time=${S.time.toFixed(2)}`);
    sigTilstand();
  },400);
}
function laesTilstand(){
  const q=new URLSearchParams(location.search);
  const h=new URLSearchParams(location.hash.replace(/^#/,''));
  const hent=k=>h.get(k) ?? q.get(k);
  const tal=(k,min,max)=>{ const v=parseFloat(hent(k)); return isFinite(v)?Math.max(min,Math.min(max,v)):null; };
  vaelgSted(hent('sted'));
  const dag=tal('dag',0,29), time=tal('time',0,24);
  if(dag!==null) S.dag=Math.round(dag);
  if(time!==null) S.time=time;
  /* Et link til et bestemt tidspunkt skal vise det og ikke løbe videre. */
  koer(S.koerer && dag===null && time===null);
  if(q.get('projektor')==='1'||q.get('mode')==='teach') el('btn-projektor').click();
}

/* ── Skærmlæsere: først når hånden er sluppet ──────────── */
function sigTilstand(){
  beregnKurve(tid(), S.sted, S.medSol);
  const {nu,spaend,naeste}=kurveData;
  el('live').textContent = `${S.sted.navn}, dag ${S.dag} klokken ${timer(S.time,true)}: `
    + `vandstand ${meter(Math.abs(nu))} meter ${nu>=0?'over':'under'} middel. Tidevandsspænd i dag ${meter(spaend)} meter. `
    + (S.medSol?faseNavn(elongation(tid())):'Kun månens træk')+'. '
    + (isFinite(naeste)?`Næste højvande om ${komma1(naeste)} timer.`:'');
}
const komma1=v=>v.toFixed(1).replace('.',',');

/* ── Løkken ────────────────────────────────────────────── */
const saetTekst=(id,t)=>{ const e=el(id); if(e.textContent!==t) e.textContent=t; };

function opdater(dt){
  if(S.koerer){
    let t=tid()+dt*1.25;
    const maks=30*24;
    if(t>=maks) t-=maks;
    S.dag=Math.floor(t/24); S.time=t-S.dag*24;
  }
  if(S.koerer||dt===0){ inpDag.value=S.dag; inpTime.value=S.time.toFixed(2); }
  const t=tid();

  saetTekst('v-dag', 'Dag '+S.dag);
  saetTekst('v-time', timer(S.time,true));
  saetTekst('v-overdriv', '× '+formatTal(forstoerrelse(S.overdriv)));
  inpDag.setAttribute('aria-valuetext','dag '+S.dag+' efter nymåne');
  inpTime.setAttribute('aria-valuetext','klokken '+timer(S.time,true));

  beregnKurve(t, S.sted, S.medSol);
  const elong=elongation(t), navn=S.medSol ? faseNavn(elong) : 'Kun månen';
  saetTekst('val-niv', medFortegn(kurveData.nu));
  saetTekst('val-spaend', meter(kurveData.spaend));
  saetTekst('val-naeste', isFinite(kurveData.naeste)?timer(kurveData.naeste):'–');
  saetTekst('val-fase', navn);
  tegnFase((1-Math.cos(elong*Math.PI/180))/2, elong<180);
  saetTekst('kurve-titel', 'Vandstand ved '+kortNavn(S.sted));
  saetTekst('maerkat', kortNavn(S.sted));
  tegnKurve(t);

  /* forklaringen på figuren */
  let tekst, pc;
  if(!S.medSol){ tekst='Kun månens træk — spring- og nipflod er slået fra'; pc='var(--slate)'; }
  else if(navn==='Springflod'){ tekst='Springflod — sol og måne trækker samme vej'; pc='var(--pink)'; }
  else if(navn==='Nipflod'){ tekst='Nipflod — solen trækker på tværs af månen'; pc='var(--teal)'; }
  else { tekst='På vej mellem spring- og nipflod'; pc='var(--amber)'; }
  if(el('badge-txt').textContent!==tekst){ el('badge-txt').textContent=tekst; el('badge').style.setProperty('--pc',pc); }

  if(figur) figur.opdater(t);
  else if(flad) tegnFlad(el('flad'), S, t);
}

let sidstTid=performance.now();
function løkke(nu){
  const dt=Math.min(Math.max(nu-sidstTid,0)/1000, 0.1);
  sidstTid=nu;
  if(S.koerer||rest>0){ rest--; opdater(dt); }
  requestAnimationFrame(løkke);
}

laesTilstand();
opdater(0);
for(const h of ['input','change','click','keydown','pointerdown','pointermove','wheel','touchmove'])
  addEventListener(h, vaek, {capture:true, passive:true});
new ResizeObserver(()=>{ if(figur) figur.tilpas(); if(flad) maalBesked(); vaek(); }).observe(el('view'));
new ResizeObserver(vaek).observe(kl);
if(document.fonts) document.fonts.ready.then(vaek);
requestAnimationFrame(løkke);

/* ── 3D-figuren ────────────────────────────────────────── */
/* Beskeden får sin egen stribe nederst, så den ikke dækker tegningen. */
const maalBesked=()=>el('view').style.setProperty('--bund', el('besked').offsetHeight+'px');
function visFlad(besked){
  flad=true; el('flad').hidden=false; el('besked').hidden=false; el('besked').textContent=besked;
  el('view').classList.add('er-flad'); maalBesked();
  for(const id of ['skala','farver-l','hint','maalestok','scene','maerkat']) el(id).hidden=true;
  vaek();
}
const langsom=setTimeout(()=>visFlad('Henter 3D-figuren … Den flade tegning, kurven og tallene virker imens.'), 4000);
try{
  const {byg}=await import('./scene.js');
  el('scene').hidden=false;
  figur=byg({lærred:el('scene'), visning:el('view'), S, maerkat:el('maerkat')});
  clearTimeout(langsom); flad=false; el('view').classList.remove('er-flad');
  el('flad').hidden=true; el('besked').hidden=true;
  for(const id of ['farver-l','hint','maalestok','maerkat']) el(id).hidden=false;
  el('skala').hidden=!S.farver;
  vaek();
}catch(fejl){
  clearTimeout(langsom); figur=null;
  console.warn('3D-figuren kunne ikke startes:', fejl);
  visFlad('3D-figuren kan ikke vises her. Den flade tegning, kurven og tallene virker som normalt.');
}
