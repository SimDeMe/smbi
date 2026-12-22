/* Tidevand — steder, himmelmekanik og vandstand. Ren regning uden three.js,
   så graf og tal virker, også når 3D-figuren ikke kan hentes.

   Ekliptika ligger i XZ-planet, så +Y er "op" både for banerne og for
   kameraet. Jordaksen hælder mod +X. Tiden t er timer fra nymåne. */

export const GRAD = Math.PI/180;
const wE = 360/23.9345;        // jordens omdrejning, siderisk (°/time)
const wM = 360/(27.32166*24);  // månens omløb (°/time)
const wS = 360/(365.2422*24);  // jordens omløb om solen (°/time)
export const EPS = 23.44*GRAD; // jordaksens hældning
export const INK = 5.14*GRAD;  // månebanens hældning
const SPIN0 = 180*GRAD;        // t=0 er midnat ved 0-meridianen, så uret er UTC
export const K_SOL = 0.46;     // solens tidevandskraft i forhold til månens
export const MDOEGN = 360/(wE-wM);    // 24,84 timer
const R_JORD_M = 6371000;      // jordradius i meter (scenens kugle har radius 1)
const EKTE_BULE_M = 0.5;       // den rigtige ligevægtsbules højde, jf. teksten under figuren
const MULT_MIN = 100000, MULT_MAX = 2000000;   // "bulen forstørret"-skyderens yderpunkter

/* Retninger som [x, y, z] med længden 1 */
export const solRetning = t => { const a=wS*t*GRAD; return [Math.cos(a), 0, -Math.sin(a)]; };
export const maaneRetning = t => { const a=wM*t*GRAD;
  return [Math.cos(a), Math.sin(a)*Math.sin(INK), -Math.sin(a)*Math.cos(INK)]; };
export const spin = t => SPIN0 + wE*t*GRAD;
/* Månens vinkel fra solen: 0° = nymåne, 180° = fuldmåne */
export const elongation = t => ((wM-wS)*t % 360 + 360) % 360;

/* Punkt på jorden i klodens eget system — samme konvention som
   three.js' SphereGeometry, så mærket lander dér, hvor teksturen viser stedet. */
export function kropPos(lat,lon){
  const p=lat*GRAD, phi=Math.PI+lon*GRAD;
  return [-Math.cos(phi)*Math.cos(p), Math.sin(p), Math.sin(phi)*Math.cos(p)];
}

/* Samme to drejninger som kloden i scene.js: først om egen akse, så hældes aksen. */
export function stedRetning(t,lat,lon){
  const [x,y,z]=kropPos(lat,lon), a=spin(t), c=Math.cos(a), s=Math.sin(a);
  const x1=x*c+z*s, z1=z*c-x*s;
  return [x1*Math.cos(EPS)+y*Math.sin(EPS), y*Math.cos(EPS)-x1*Math.sin(EPS), z1];
}

export const P2 = x => (3*x*x-1)/2;
const prik=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

/* Ligevægtstidevandet: summen af månens og solens bidrag. */
export function eta(t,lat,lon,medSol){
  const d=stedRetning(t,lat,lon);
  let e = P2(prik(d,maaneRetning(t)));
  if(medSol) e += K_SOL*P2(prik(d,solRetning(t)));
  return e;
}

/* Vandstanden på ét sted.

   Den rene ligevægtsbule duer ikke til en vandstandskurve: står
   månen skråt over ækvator, bliver tidevandet på vore bredder
   næsten ÉT højvande i døgnet. Sådan opfører virkelige kyster
   sig ikke — kontinentalsoklerne forstærker de halvdaglige
   svingninger (M2, S2) langt kraftigere end de daglige (K1, O1),
   og derfor er tidevandet i Nordsøen udpræget halvdagligt.

   Vi deler derfor eta op: den daglige del skifter fortegn, når
   man går en halv omgang rundt om jorden, den halvdaglige gør
   ikke. Så kan den daglige del dæmpes med én faktor. Det, der
   bliver tilbage af den, er døgnuligheden — de to højvande i
   samme døgn er stadig ikke lige høje. */
const D_DAEMP = 0.07;
export function etaSted(t,lat,lon,medSol){
  const a=eta(t,lat,lon,medSol), b=eta(t,lat,lon+180,medSol);
  return (a+b)/2 + D_DAEMP*(a-b)/2;
}

/* Referencespænd: hvor meget etaSted svinger over et månedøgn
   ved springtid på den breddegrad. Bruges til at skalere op til
   stedets faktisk målte spænd. */
export function refSpaend(lat,lon,medSol){
  let lo=1e9,hi=-1e9;
  for(let i=0;i<=240;i++){
    const e=etaSted(i/240*MDOEGN,lat,lon,medSol);
    if(e<lo)lo=e; if(e>hi)hi=e;
  }
  return Math.max(hi-lo,1e-4);
}

/* Bulens forstørrelse ud fra skyderen (0–100), og vandlagets tykkelse i
   klodens radier. e er ligevægtstidevandet i den retning. */
export const forstoerrelse = s => MULT_MIN + (s/100)*(MULT_MAX-MULT_MIN);
export const buleHoejde = s => forstoerrelse(s)*EKTE_BULE_M/R_JORD_M;
export const vandRadius = (e,over)=> 1.014 + over*(e/(1+K_SOL)+0.5)/1.5;

/* ── Vandstandskurven ──────────────────────────────────── */
export const N_KURVE = 200;
const FOR_UD = 14.5;           // timer frem i kurvevinduet

const refCache = {};
function faktor(sted){
  if(refCache[sted.id]===undefined)
    refCache[sted.id] = sted.spaend / refSpaend(sted.lat, sted.lon, true);
  return refCache[sted.id];
}

export const kurveData = {t:new Float64Array(N_KURVE), v:new Float64Array(N_KURVE), nu:0, spaend:0, naeste:0};

export function beregnKurve(t, st, medSol){
  const f=faktor(st);
  const t0=t-MDOEGN/2, t1=t+FOR_UD, dt=(t1-t0)/(N_KURVE-1);
  let sum=0;
  for(let i=0;i<N_KURVE;i++){
    const ti=t0+i*dt;
    kurveData.t[i]=ti;
    kurveData.v[i]=etaSted(ti,st.lat,st.lon,medSol);
    sum+=kurveData.v[i];
  }
  const middel=sum/N_KURVE;
  for(let i=0;i<N_KURVE;i++) kurveData.v[i]=(kurveData.v[i]-middel)*f;

  /* spænd over ét månedøgn omkring nu */
  let lo=1e9,hi=-1e9;
  for(let i=0;i<N_KURVE;i++){
    if(kurveData.t[i]<t-MDOEGN/2-0.01||kurveData.t[i]>t+MDOEGN/2) continue;
    if(kurveData.v[i]<lo)lo=kurveData.v[i];
    if(kurveData.v[i]>hi)hi=kurveData.v[i];
  }
  kurveData.spaend=hi-lo;

  /* vandstand netop nu */
  const inu=(t-t0)/dt;
  const i0=Math.max(0,Math.min(N_KURVE-2,Math.floor(inu))), fr=inu-i0;
  kurveData.nu=kurveData.v[i0]*(1-fr)+kurveData.v[i0+1]*fr;

  /* næste højvande: første toppunkt efter nu, forfinet parabolsk */
  kurveData.naeste=NaN;
  for(let i=Math.max(1,Math.ceil(inu));i<N_KURVE-1;i++){
    const a=kurveData.v[i-1], b=kurveData.v[i], c=kurveData.v[i+1];
    if(b>=a && b>c){
      const n=(a-c)/(2*(a-2*b+c))||0;
      kurveData.naeste=(kurveData.t[i]+n*dt)-t;
      if(kurveData.naeste>0.001) break;
      kurveData.naeste=NaN;
    }
  }
}

/* ── Steder ────────────────────────────────────────────── */
/* Steder med målt springtidsspænd (meter, afrundet).
   Tallene er observerede middelspringtidsspænd — ikke noget
   modellen regner ud. Se forbeholdet nederst på siden. */
export const STEDER = [
  {id:'fundy',   navn:'Fundybugten, Canada',    lat: 45.3, lon: -64.3, spaend:16.0, g:'stort'},
  {id:'bristol', navn:'Bristol Channel, England',lat: 51.5, lon:  -3.0, spaend:12.5, g:'stort'},
  {id:'msm',     navn:'Mont-Saint-Michel, Frankrig',lat:48.6,lon:-1.5, spaend:13.0, g:'stort'},
  {id:'broome',  navn:'Broome, NV-Australien',  lat:-18.0, lon: 122.2, spaend: 9.5, g:'stort'},
  {id:'esbjerg', navn:'Esbjerg, Vadehavet',     lat: 55.5, lon:   8.4, spaend: 1.5, g:'lidt'},
  {id:'venedig', navn:'Venedig, Adriaterhavet', lat: 45.4, lon:  12.3, spaend: 1.0, g:'lidt'},
  {id:'marseille',navn:'Marseille, Middelhavet',lat: 43.3, lon:   5.4, spaend: 0.30,g:'lidt'},
  {id:'tahiti',  navn:'Tahiti, Stillehavet',    lat:-17.5, lon:-149.5, spaend: 0.35,g:'lidt'},
  {id:'kbh',     navn:'København, Øresund',     lat: 55.7, lon:  12.7, spaend: 0.15,g:'lidt'},
  {id:'stockholm',navn:'Stockholm, Østersøen',  lat: 59.3, lon:  18.6, spaend: 0.08,g:'lidt'}
];

/* ── Farveskala for tidevandets størrelse ──────────────── */
const FARVESKALA = [
  [0.00,[ 12, 32, 58]],
  [0.11,[ 22, 72,120]],
  [0.22,[ 35,110,160]],
  [0.33,[ 50,150,185]],
  [0.41,[ 64,185,175]],
  [0.53,[110,205,120]],
  [0.69,[200,210, 60]],
  [0.84,[255,170, 10]],
  [1.00,[232, 51,109]]
];
export const SPAEND_MAX = 16;
/* Ikke-lineær skala, så de små forskelle nede omkring
   Middelhavet og Østersøen stadig kan ses. */
export const skalaT = v => Math.pow(Math.min(Math.max(v,0),SPAEND_MAX)/SPAEND_MAX, 0.38);

export function farve(v){
  const t = skalaT(v);
  for(let i=1;i<FARVESKALA.length;i++){
    if(t<=FARVESKALA[i][0]||i===FARVESKALA.length-1){
      const [t0,c0]=FARVESKALA[i-1], [t1,c1]=FARVESKALA[i];
      const f=(t-t0)/(t1-t0||1);
      return [c0[0]+(c1[0]-c0[0])*f, c0[1]+(c1[1]-c0[1])*f, c0[2]+(c1[2]-c0[2])*f];
    }
  }
  return FARVESKALA[FARVESKALA.length-1][1];
}
