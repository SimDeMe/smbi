/* Tidevand — flad tegning til når three.js eller WebGL ikke er til rådighed.

   Jorden ses fra nord, ned på jordbanens plan. Jorden drejer mod uret, månen
   går samme vej rundt, og solen står til højre. Vandlaget tegnes med samme
   formel og samme forstørrelse som i 3D-figuren. */
import {K_SOL, P2, maaneRetning, solRetning, stedRetning, buleHoejde, vandRadius} from './model.js';

const prik=(x,z,b)=>x*b[0]+z*b[2];

export function tegnFlad(kanvas, S, t){
  const b=kanvas.clientWidth, h=kanvas.clientHeight; if(!b||!h) return;
  const dpr=Math.min(devicePixelRatio||1,2), g=kanvas.getContext('2d');
  if(kanvas.width!==Math.round(b*dpr)||kanvas.height!==Math.round(h*dpr)){
    kanvas.width=Math.round(b*dpr); kanvas.height=Math.round(h*dpr); }
  g.setTransform(dpr,0,0,dpr,0,0);
  g.fillStyle='#0B1220'; g.fillRect(0,0,b,h);

  const R=Math.min(h*0.195, b*0.17), cx=b*0.42, cy=h*0.555;
  const m=maaneRetning(t), s=solRetning(t), over=buleHoejde(S.overdriv), kS=S.medSol?K_SOL:0;
  const P=(v,r)=>[cx+v[0]*r, cy+v[2]*r];        /* x mod højre, −z opad */
  g.font='700 13px Archivo, system-ui, sans-serif'; g.textAlign='center'; g.textBaseline='middle';
  const skriv=(tekst,x,y,farve)=>{ g.lineJoin='round'; g.lineWidth=4; g.strokeStyle='#0B1220';
    g.strokeText(tekst,x,y); g.fillStyle=farve; g.fillText(tekst,x,y); };

  /* sol og måne */
  const solX=Math.min(cx+R*4.2, b-34), solY=cy+s[2]/s[0]*(solX-cx);
  g.beginPath(); g.arc(solX,solY,R*0.36,0,Math.PI*2); g.fillStyle='#FFD86B'; g.fill();
  skriv('Solen',solX,solY+R*0.36+11,'#FFD86B');
  g.strokeStyle='rgba(143,162,158,.5)'; g.lineWidth=1.5;
  g.beginPath(); g.arc(cx,cy,R*1.95,0,Math.PI*2); g.stroke();
  const [mx,my]=P(m,R*1.95);
  g.beginPath(); g.arc(mx,my,R*0.24,0,Math.PI*2); g.fillStyle='#D9D4C4'; g.fill();

  /* vandlaget */
  if(S.visBule){
    g.beginPath();
    for(let i=0;i<=180;i++){
      const a=i*Math.PI/90, x=Math.cos(a), z=Math.sin(a);
      const r=R*vandRadius(P2(prik(x,z,m))+kS*P2(prik(x,z,s)), over);
      g[i?'lineTo':'moveTo'](cx+x*r, cy+z*r);
    }
    g.closePath(); g.fillStyle='rgba(111,205,238,.55)'; g.fill();
    g.strokeStyle='#6FCDEE'; g.lineWidth=1.5; g.stroke();
  }

  /* jorden med dag og nat */
  const sv=Math.atan2(s[2],s[0]);
  g.beginPath(); g.arc(cx,cy,R,0,Math.PI*2); g.fillStyle='#17395A'; g.fill();
  g.beginPath(); g.arc(cx,cy,R,sv-Math.PI/2,sv+Math.PI/2); g.closePath(); g.fillStyle='#EDE4CE'; g.fill();

  if(S.visBule){
    const L=R*(1.18+over); g.setLineDash([7,5]); g.strokeStyle='#FFB300'; g.lineWidth=2;
    g.beginPath(); g.moveTo(...P(m,-L)); g.lineTo(...P(m,L)); g.stroke();
    g.strokeStyle='#FFF6E0'; g.lineWidth=1.5; g.setLineDash([5,4]);
    g.beginPath(); g.arc(cx,cy,R*vandRadius(0,over),0,Math.PI*2); g.stroke(); g.setLineDash([]);
  }
  g.textAlign='left'; skriv('Månen',mx+R*0.24+7,my,'#E4E0D4'); g.textAlign='center';

  /* stedet: fyldt prik på den nordlige halvkugle, ring på den sydlige,
     som ligger på undersiden set fra nord */
  const [px,py]=P(stedRetning(t,S.sted.lat,S.sted.lon),R);
  g.beginPath(); g.arc(px,py,6,0,Math.PI*2);
  if(S.sted.lat>=0){ g.fillStyle='#E8336D'; g.fill(); g.strokeStyle='#fff'; g.lineWidth=2; g.stroke(); }
  else { g.strokeStyle='#fff'; g.lineWidth=6; g.stroke(); g.strokeStyle='#E8336D'; g.lineWidth=3; g.stroke(); }
  skriv(S.sted.navn.split(',')[0], px, py+(py>cy?18:-18), '#fff');
  g.textAlign='left';
  skriv('Set fra nord', 14, h-14, '#B9C7C4');
}
