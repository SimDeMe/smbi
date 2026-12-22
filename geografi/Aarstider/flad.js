/* Årstider — flad tegning til når three.js eller WebGL ikke er til rådighed.

   Kloden ses vinkelret på både sollyset og jordaksen. Så ligger skillelinjen
   mellem dag og nat lodret, breddekredsene er rette streger, og aksen hælder
   præcis deklinationen δ mod solen. Stedets afstand ind på dagsiden er sin h. */
import {GRAD, deklination} from './model.js';

export function tegnFlad(kanvas, S){
  const b=kanvas.clientWidth, h=kanvas.clientHeight; if(!b||!h) return;
  const dpr=Math.min(devicePixelRatio||1,2), g=kanvas.getContext('2d');
  if(kanvas.width!==Math.round(b*dpr)||kanvas.height!==Math.round(h*dpr)){
    kanvas.width=Math.round(b*dpr); kanvas.height=Math.round(h*dpr); }
  g.setTransform(dpr,0,0,dpr,0,0);
  g.fillStyle='#0B1220'; g.fillRect(0,0,b,h);

  const R=Math.min(h*0.31, b*0.27), cx=b*0.44, cy=h*0.5;
  const d=deklination(S.dato), sd=Math.sin(d), cd=Math.cos(d);
  /* (u langs ækvator mod solen, v langs aksen) → skærm; solen er til højre */
  const P=(u,v)=>[cx+R*(v*sd+u*cd), cy-R*(v*cd-u*sd)];

  /* sollyset */
  g.strokeStyle='#FFB300'; g.fillStyle='#FFB300'; g.lineWidth=2;
  for(let i=-2;i<=2;i++){
    const y=cy+i*R*0.45, x1=cx+R+24, x0=Math.max(x1+20,Math.min(b-8,x1+R*0.9));
    g.beginPath(); g.moveTo(x0,y); g.lineTo(x1+7,y); g.stroke();
    g.beginPath(); g.moveTo(x1,y); g.lineTo(x1+9,y-5); g.lineTo(x1+9,y+5); g.fill();
  }
  g.font='700 13px Archivo, system-ui, sans-serif'; g.textAlign='left';
  g.fillText('Sollys', cx+R+34, cy-R*0.9-10);

  /* dag og nat */
  g.beginPath(); g.arc(cx,cy,R,0,Math.PI*2); g.fillStyle='#12304A'; g.fill();
  g.beginPath(); g.arc(cx,cy,R,-Math.PI/2,Math.PI/2); g.closePath(); g.fillStyle='#3F9CD0'; g.fill();

  /* aksen */
  g.strokeStyle='#FFF6E0'; g.lineWidth=2; g.setLineDash([]);
  for(const [v0,v1] of [[1,1.22],[-1,-1.22]]){
    g.beginPath(); g.moveTo(...P(0,v0)); g.lineTo(...P(0,v1)); g.stroke(); }
  g.fillStyle='#FFF6E0'; g.textAlign='center'; g.textBaseline='middle';
  g.fillText('N',...P(0,1.33)); g.fillText('S',...P(0,-1.33));

  const kreds=(lat,farve,bredde)=>{ const p=lat*GRAD;
    g.strokeStyle=farve; g.lineWidth=bredde;
    g.beginPath(); g.moveTo(...P(-Math.cos(p),Math.sin(p))); g.lineTo(...P(Math.cos(p),Math.sin(p))); g.stroke(); };
  if(S.ringe){
    kreds(0,'#E8336D',2.5);
    for(const s of [1,-1]){ kreds(s*S.haeld,'#FF6A3D',2); kreds(s*(90-S.haeld),'#B89BFF',2); }
  }

  /* stedet, dér hvor det er i døgnet lige nu */
  g.setLineDash([4,4]); kreds(S.sted.lat,'rgba(255,246,224,.75)',1.5); g.setLineDash([]);
  const p=S.sted.lat*GRAD, H=(S.time-12)*15*GRAD, [x,y]=P(Math.cos(p)*Math.cos(H),Math.sin(p));
  g.beginPath(); g.arc(x,y,6,0,Math.PI*2); g.fillStyle='#FFD25B'; g.fill();
  g.strokeStyle='#17211F'; g.lineWidth=2; g.stroke();
  const navn=S.sted.navn.split(',')[0];
  g.lineWidth=4; g.strokeStyle='#0B1220'; g.fillStyle='#fff'; g.lineJoin='round';
  g.strokeText(navn,x,y-16); g.fillText(navn,x,y-16);
  g.textBaseline='alphabetic';
}
