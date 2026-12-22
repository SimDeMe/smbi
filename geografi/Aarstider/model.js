/* Årstider — himmelmekanik og solhøjde. Ren regning uden three.js, så graf
   og tal virker, også når 3D-figuren ikke kan hentes.

   Ekliptika ligger i XZ-planet, +Y er ekliptikas nordpol. Solen står i
   origo, og jorden løber i en ægte Kepler-ellipse. Jordaksen står FAST i
   rummet og hælder mod +X. Det er hele forklaringen på årstiderne. */

export const GRAD = Math.PI/180;
export const AAR = 365.2422;
export const DAG_PERIHEL = 4;  // jorden tættest på solen ca. 4. januar
const EXC = 0.0167;            // banens excentricitet
const OMEGA = 13.93*GRAD;      // perihelets længde i vores nulpunkt
const S0 = 1361;               // solarkonstanten, W/m²
const H_OPGANG = -0.833*GRAD;  // solens centrum ved op- og nedgang (brydning)
const klem = x => Math.max(-1, Math.min(1, x));

let EPS = 23.44*GRAD;          // jordaksens hældning
export function saetHaeldning(gr){ EPS = gr*GRAD; }

/* Kepler: middelanomali → længde i banen og afstand (i middelafstande) */
export function bane(dag){
  const M = 2*Math.PI*((dag - DAG_PERIHEL)/AAR);
  let E = M;
  for(let i=0;i<6;i++) E = E - (E - EXC*Math.sin(E) - M)/(1 - EXC*Math.cos(E));
  const nu = 2*Math.atan2(Math.sqrt(1+EXC)*Math.sin(E/2), Math.sqrt(1-EXC)*Math.cos(E/2));
  return {lam: nu + OMEGA, r: 1 - EXC*Math.cos(E)};
}

/* Jordens plads er (cos λ, 0, −sin λ)·r, så solen ses i retningen
   (−cos λ, 0, sin λ). Prikproduktet med aksen (sin ε, cos ε, 0) giver
   deklinationen: den breddegrad, solen står lodret over. */
export function deklination(dag){
  return Math.asin(klem(-Math.cos(bane(dag).lam)*Math.sin(EPS)));
}

/* Solens plads langs ækvator i det faste system. Herfra kan timevinklen
   regnes ud for et hvilket som helst sted. */
export function alfaSol(dag){
  const l = bane(dag).lam;
  return Math.atan2(-Math.sin(l), -Math.cos(l)*Math.cos(EPS));
}

/* Klodens drejning, sat så klokken 12 er lokal middag på det valgte sted. */
export const spinVinkel = (dag,time,lon)=> alfaSol(dag) + (time-12)*15*GRAD - lon*GRAD;

/* sin h = sin φ · sin δ + cos φ · cos δ · cos H */
export function solhoejde(lat, dag, time){
  const d = deklination(dag), p = lat*GRAD, H = (time-12)*15*GRAD;
  return Math.asin(klem(Math.sin(p)*Math.sin(d) + Math.cos(p)*Math.cos(d)*Math.cos(H)));
}

/* Middagshøjden: h = 90° − |φ − δ|. Negativ, når det er polarnat. */
export function middagshoejde(lat, dag){
  return Math.PI/2 - Math.abs(lat*GRAD - deklination(dag));
}

/* Halv daglængde som timevinkel. Uden for ±1 er der midnatssol
   eller polarnat, og så findes der ingen op- og nedgang. */
function halvDag(lat, dag){
  const d = deklination(dag), p = lat*GRAD;
  const c = (Math.sin(H_OPGANG) - Math.sin(p)*Math.sin(d)) / (Math.cos(p)*Math.cos(d));
  if(!isFinite(c)) return Math.sin(d)*Math.sin(p) > 0 ? Math.PI : 0;
  if(c <= -1) return Math.PI;   // midnatssol
  if(c >=  1) return 0;         // polarnat
  return Math.acos(c);
}
export const daglaengde = (lat,dag)=> halvDag(lat,dag)/Math.PI*24;

/* Indstråling pr. døgn på en vandret flade i toppen af atmosfæren,
   kWh pr. m². Afstanden til solen tæller med. */
export function indstraaling(lat, dag){
  const d = deklination(dag), p = lat*GRAD, H0 = halvDag(lat,dag), b = bane(dag);
  const q = (S0/Math.PI)/(b.r*b.r) *
            (H0*Math.sin(p)*Math.sin(d) + Math.cos(p)*Math.cos(d)*Math.sin(H0));
  return Math.max(0, q)*24/1000;
}

/* ── Steder ────────────────────────────────────────────── */
export const STEDER = [
  {id:'nordpol',  navn:'Nordpolen',            lat: 90.0, lon:   0.0, g:'nord'},
  {id:'longyear', navn:'Longyearbyen, Svalbard',lat:78.2, lon:  15.6, g:'nord'},
  {id:'tromsoe',  navn:'Tromsø, Norge',        lat: 69.7, lon:  18.9, g:'nord'},
  {id:'kbh',      navn:'København',            lat: 55.7, lon:  12.6, g:'nord'},
  {id:'rom',      navn:'Rom, Italien',         lat: 41.9, lon:  12.5, g:'nord'},
  {id:'kairo',    navn:'Kairo, Egypten',       lat: 30.0, lon:  31.2, g:'nord'},
  {id:'chiayi',   navn:'Chiayi, Taiwan',       lat: 23.5, lon: 120.4, g:'nord'},
  {id:'quito',    navn:'Quito, Ecuador',       lat: -0.2, lon: -78.5, g:'syd'},
  {id:'nairobi',  navn:'Nairobi, Kenya',       lat: -1.3, lon:  36.8, g:'syd'},
  {id:'saopaulo', navn:'São Paulo, Brasilien', lat:-23.5, lon: -46.6, g:'syd'},
  {id:'sydney',   navn:'Sydney, Australien',   lat:-33.9, lon: 151.2, g:'syd'},
  {id:'ushuaia',  navn:'Ushuaia, Argentina',   lat:-54.8, lon: -68.3, g:'syd'},
  {id:'sydpol',   navn:'Sydpolen',             lat:-90.0, lon:   0.0, g:'syd'}
];

/* ── Datoer ────────────────────────────────────────────── */
const MDR = ['januar','februar','marts','april','maj','juni',
             'juli','august','september','oktober','november','december'];
const MDR_LGD = [31,28,31,30,31,30,31,31,30,31,30,31];
export const MDR_KORT = ['J','F','M','A','M','J','J','A','S','O','N','D'];
export const MDR_START = (()=>{ const a=[]; let s=1;
  for(const l of MDR_LGD){ a.push(s); s+=l; } return a; })();
export function datoNavn(dag){
  let d=Math.max(1,Math.min(365,Math.round(dag))), m=0;
  while(d > MDR_LGD[m]){ d-=MDR_LGD[m]; m++; }
  return d+'. '+MDR[m];
}
