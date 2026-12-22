/* Tidevand — 3D-figuren (three.js). Hentes dynamisk af side.js; kan three.js
   eller WebGL ikke bruges, fejler importen eller byg(), og side.js viser den
   flade tegning i flad.js i stedet. */
import * as THREE from 'three';
import {tegnLand} from './kyst.js';
import {EPS, INK, K_SOL, P2, farve, spin, kropPos, solRetning, maaneRetning,
        buleHoejde, vandRadius} from './model.js';

/* Ankerpunkter til det skematiske farvekort over havet.
   [lat, lon, springtidsspænd i meter] */
const ANKRE = [
  /* stort tidevand */
  [45.3,-64.3,16],[59.5,-68.0,13],[51.4,-3.5,12],[48.7,-1.6,13],[50.3,-1.0,4.5],
  [54.2,7.9,3.2],[53.5,5.0,2.2],[51.5,3.0,4.0],[57.0,-2.5,3.5],[53.5,-3.5,7.0],
  [-18.0,122.2,9.5],[-15.5,124.5,9],[-20.5,118.0,6],[-12.5,136.5,3.5],
  [39.0,124.5,7],[37.0,122.0,4.5],[31.5,121.8,4],[35.5,126.3,6],
  [62.0,157.0,11],[59.0,154.0,6],[54.5,140.0,2.5],
  [-51.6,-68.5,12],[-47.8,-65.8,7],[-42.5,-64.5,5],[-54.0,-66.0,6],
  [60.5,-151.5,9],[58.0,-153.5,3.5],[55.0,-133.0,4],[49.0,-124.5,3.5],
  [0.5,-49.5,6],[-2.5,-44.0,6.5],[5.5,-53.0,2.5],
  [22.3,91.5,4.5],[21.0,88.5,4],[23.5,68.5,3.5],[20.5,72.0,4],
  [45.0,-66.5,7],[43.5,-70.0,3],[40.5,-74.0,1.5],
  [-4.0,39.5,3.2],[-15.5,40.5,3.5],[-6.0,12.5,1.6],
  /* mellem/åbent hav */
  [35.0,-40.0,0.9],[10.0,-30.0,0.9],[-25.0,-20.0,1.1],[-35.0,15.0,1.5],
  [-30.0,80.0,1.3],[0.0,75.0,1.1],[-45.0,120.0,1.2],[-40.0,-120.0,1.0],
  [0.0,-160.0,0.7],[20.0,-158.0,0.5],[30.0,170.0,0.8],[-20.0,175.0,1.0],
  [60.0,-30.0,1.4],[70.0,10.0,1.6],[75.0,-140.0,0.4],[85.0,0.0,0.3],
  [-65.0,-60.0,1.0],[-70.0,120.0,0.8],
  /* lidt tidevand: indhave */
  [36.5,14.0,0.28],[38.5,5.0,0.28],[34.5,25.0,0.22],[40.5,18.5,0.3],
  [43.3,5.4,0.28],[36.0,-2.0,0.7],[45.4,12.3,0.95],[41.0,29.0,0.15],
  [43.0,34.0,0.10],[45.5,37.5,0.10],[41.5,50.0,0.05],
  [58.0,20.0,0.06],[60.5,19.0,0.05],[55.0,15.5,0.07],[65.0,23.0,0.06],
  [56.0,11.0,0.25],[55.7,12.7,0.15],[57.5,10.8,0.30],
  [18.0,-75.0,0.35],[25.0,-79.0,0.7],[13.0,-65.0,0.35],
  [-17.5,-149.5,0.35],[-8.0,160.0,0.9],[26.0,-90.0,0.45],[28.5,-85.0,0.5],
  [25.5,52.0,0.9],[15.0,42.0,0.6],[28.0,-112.0,1.5]
];

/* ── Teksturer ─────────────────────────────────────────── */
const TEX_W=2048, TEX_H=1024, FELT_W=360, FELT_H=180;

function nyCanvas(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }

/* Landmaske i lav opløsning, så vi ved hvilke pixels der er hav. */
function byggMaske(){
  const c=nyCanvas(FELT_W,FELT_H), g=c.getContext('2d');
  g.fillStyle='#000'; g.fillRect(0,0,FELT_W,FELT_H);
  g.fillStyle='#fff';
  tegnLand(g, FELT_W, FELT_H, false);
  return g.getImageData(0,0,FELT_W,FELT_H).data;
}

/* Skematisk felt over tidevandets størrelse: gaussisk vægtet
   middel af ankerpunkterne oven på en baggrundsværdi. */
function byggFelt(){
  const sigma=0.13, w0=0.30, v0=0.9;
  const A = ANKRE.map(([la,lo,v])=>{
    const p=la*Math.PI/180, l=lo*Math.PI/180;
    return {x:Math.cos(p)*Math.cos(l), y:Math.cos(p)*Math.sin(l), z:Math.sin(p), v};
  });
  const felt=new Float32Array(FELT_W*FELT_H);
  for(let j=0;j<FELT_H;j++){
    const lat=(90-(j+0.5)*180/FELT_H)*Math.PI/180;
    const cl=Math.cos(lat), sl=Math.sin(lat);
    for(let i=0;i<FELT_W;i++){
      const lon=(-180+(i+0.5)*360/FELT_W)*Math.PI/180;
      const x=cl*Math.cos(lon), y=cl*Math.sin(lon), z=sl;
      let sw=w0, sv=w0*v0;
      for(const a of A){
        let d=x*a.x+y*a.y+z*a.z; d=Math.acos(Math.min(1,Math.max(-1,d)));
        if(d>0.55) continue;
        const wgt=Math.exp(-(d*d)/(sigma*sigma));
        sw+=wgt; sv+=wgt*a.v;
      }
      felt[j*FELT_W+i]=sv/sw;
    }
  }
  return felt;
}

function byggTekstur(medFarver){
  const maske=byggMaske(), felt=medFarver?byggFelt():null;
  const lav=nyCanvas(FELT_W,FELT_H), lg=lav.getContext('2d');
  const im=lg.createImageData(FELT_W,FELT_H), d=im.data;
  for(let k=0;k<FELT_W*FELT_H;k++){
    let r,gg,b;
    if(medFarver){ [r,gg,b]=farve(felt[k]); }
    else { r=23; gg=86; b=132; }
    d[k*4]=r; d[k*4+1]=gg; d[k*4+2]=b; d[k*4+3]=255;
  }
  lg.putImageData(im,0,0);

  const c=nyCanvas(TEX_W,TEX_H), g=c.getContext('2d');
  g.imageSmoothingEnabled=true; g.imageSmoothingQuality='high';
  g.drawImage(lav,0,0,TEX_W,TEX_H);

  /* Bredde- og længdegrader, så man kan se kloden dreje. */
  g.strokeStyle='rgba(255,255,255,0.16)'; g.lineWidth=2;
  for(let la=-60;la<=60;la+=30){ const y=(90-la)/180*TEX_H;
    g.beginPath(); g.moveTo(0,y); g.lineTo(TEX_W,y); g.stroke(); }
  for(let lo=-180;lo<180;lo+=30){ const x=(lo+180)/360*TEX_W;
    g.beginPath(); g.moveTo(x,0); g.lineTo(x,TEX_H); g.stroke(); }
  g.strokeStyle='rgba(255,255,255,0.34)'; g.lineWidth=3;
  g.beginPath(); g.moveTo(0,TEX_H/2); g.lineTo(TEX_W,TEX_H/2); g.stroke();

  g.fillStyle='#F4EEDF'; g.strokeStyle='#17211F'; g.lineWidth=3; g.lineJoin='round';
  tegnLand(g,TEX_W,TEX_H,true);

  const t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=4;
  return t;
}

export function byg({lærred, visning, S, maerkat}){
  const renderer = new THREE.WebGLRenderer({canvas:lærred, antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1, 2));
  renderer.setClearColor(0x0B1220, 1);

  const scene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(38, 1.5, 0.1, 200);
  const Q_AKSE = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0,1,0), new THREE.Vector3(Math.sin(EPS),Math.cos(EPS),0));

  const texFarver = byggTekstur(true);
  const texSimpel = byggTekstur(false);

  const jordPivot = new THREE.Object3D();
  jordPivot.quaternion.copy(Q_AKSE);
  scene.add(jordPivot);

  const jord = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 64),
    new THREE.MeshStandardMaterial({map:texFarver, roughness:1, metalness:0})
  );
  jordPivot.add(jord);

  /* Jordaksen, så omdrejningen kan ses. */
  const akseLinje = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,-1.35,0), new THREE.Vector3(0,1.35,0)]),
    new THREE.LineBasicMaterial({color:0xFFF6E0, transparent:true, opacity:0.45})
  );
  jordPivot.add(akseLinje);

  /* Vandlaget. Tykkelsen er den overdrevne tidevandsbule. */
  const BULE_SEG = 128;
  const vandGeo = new THREE.SphereGeometry(1, BULE_SEG, BULE_SEG/2);
  const vandBasis = vandGeo.attributes.position.array.slice();
  const vand = new THREE.Mesh(vandGeo, new THREE.MeshStandardMaterial({
    color:0x6FCDEE, transparent:true, opacity:0.40, roughness:0.2, metalness:0,
    emissive:0x1B5E86, emissiveIntensity:0.32,
    depthWrite:false, side:THREE.DoubleSide
  }));
  scene.add(vand);

  /* Stiplet cirkel i middelvandstand, vendt mod kameraet:
     så kan man se, hvor meget bulen stikker udenfor. */
  const midtRing = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(
      Array.from({length:129},(_,i)=>{ const a=i/128*Math.PI*2;
        return new THREE.Vector3(Math.cos(a),Math.sin(a),0); })),
    new THREE.LineDashedMaterial({color:0xFFF6E0, dashSize:0.07, gapSize:0.05, transparent:true, opacity:0.8})
  );
  midtRing.computeLineDistances();
  scene.add(midtRing);

  /* Aksen gennem de to buler — pointen med hele modellen. */
  const buleGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]);
  const buleLinje = new THREE.Line(buleGeo, new THREE.LineDashedMaterial({
    color:0xFFB300, dashSize:0.09, gapSize:0.06, transparent:true, opacity:0.85
  }));
  scene.add(buleLinje);

  /* Månen */
  const MAANE_AFST = 2.35;
  const maane = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 40, 26),
    new THREE.MeshStandardMaterial({color:0xC9C4B4, roughness:1, metalness:0})
  );
  scene.add(maane);
  const maaneBane = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(
      Array.from({length:129},(_,i)=>{ const a=i/128*Math.PI*2;
        return new THREE.Vector3(Math.cos(a),Math.sin(a)*Math.sin(INK),-Math.sin(a)*Math.cos(INK)).multiplyScalar(MAANE_AFST); })
    ),
    new THREE.LineBasicMaterial({color:0x8FA29E, transparent:true, opacity:0.35})
  );
  scene.add(maaneBane);

  /* Solen — langt væk, men på ingen måde i størrelsesforhold. */
  const SOL_AFST = 5.0;
  const sol = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 32, 20),
    new THREE.MeshBasicMaterial({color:0xFFD86B})
  );
  scene.add(sol);
  const solGlød = new THREE.Sprite(new THREE.SpriteMaterial({
    map: (()=>{ const c=nyCanvas(128,128), g=c.getContext('2d');
      const gr=g.createRadialGradient(64,64,4,64,64,64);
      gr.addColorStop(0,'rgba(255,224,140,0.95)'); gr.addColorStop(0.35,'rgba(255,190,60,0.35)');
      gr.addColorStop(1,'rgba(255,180,0,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128);
      const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; })(),
    transparent:true, depthWrite:false
  }));
  solGlød.scale.set(2.8,2.8,1);
  scene.add(solGlød);

  const solLys = new THREE.DirectionalLight(0xFFF3DC, 2.6);
  scene.add(solLys);
  scene.add(new THREE.AmbientLight(0x35507A, 0.75));

  /* Stjerner */
  {
    const n=520, pos=new Float32Array(n*3);
    for(let i=0;i<n;i++){
      const u=Math.random()*2-1, a=Math.random()*Math.PI*2, r=Math.sqrt(1-u*u)*46;
      pos[i*3]=Math.cos(a)*r; pos[i*3+1]=Math.sin(a)*r; pos[i*3+2]=u*46;
    }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3));
    scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xBFD3E8,size:0.22,sizeAttenuation:true,transparent:true,opacity:0.75})));
  }

  /* Stedmærket sidder fast på kloden og drejer med. */
  const mærke = new THREE.Group();
  const mærkeKugle = new THREE.Mesh(
    new THREE.SphereGeometry(0.035,18,12),
    new THREE.MeshBasicMaterial({color:0xE8336D})
  );
  mærkeKugle.position.y=0.13;
  const mærkeStang = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008,0.008,0.13,8),
    new THREE.MeshBasicMaterial({color:0xE8336D})
  );
  mærkeStang.position.y=0.065;
  mærke.add(mærkeKugle, mærkeStang);
  jord.add(mærke);

  /* ── Kamera: egen lille orbit-styring ─────────────────── */
  const cam = {az: 0.34, el: 0.28, dist: 4.7};
  let urørt=true;               // indtil eleven selv har drejet eller zoomet
  function opdaterKamera(){
    cam.el = Math.max(-1.35, Math.min(1.35, cam.el));
    cam.dist = Math.max(2.4, Math.min(9, cam.dist));
    kamera.position.set(
      cam.dist*Math.cos(cam.el)*Math.sin(cam.az),
      cam.dist*Math.sin(cam.el),
      cam.dist*Math.cos(cam.el)*Math.cos(cam.az)
    );
    kamera.lookAt(0,0,0);
  }
  opdaterKamera();

  (function styring(){
    let trækker=false, sidst=null, pinch=null;
    const hint=document.getElementById('hint');
    const skjulHint=()=>{ urørt=false; hint&&hint.classList.add('gone'); };

    lærred.addEventListener('pointerdown', e=>{
      if(e.pointerType==='touch'&&e.isPrimary===false) return;
      trækker=true; sidst={x:e.clientX,y:e.clientY};
      lærred.setPointerCapture(e.pointerId); lærred.classList.add('dragging'); skjulHint();
    });
    lærred.addEventListener('pointermove', e=>{
      if(!trækker||!sidst) return;
      cam.az -= (e.clientX-sidst.x)*0.006;
      cam.el += (e.clientY-sidst.y)*0.006;
      sidst={x:e.clientX,y:e.clientY}; opdaterKamera();
    });
    const slip=e=>{ trækker=false; sidst=null; lærred.classList.remove('dragging');
      try{lærred.releasePointerCapture(e.pointerId);}catch(_){} };
    lærred.addEventListener('pointerup',slip);
    lærred.addEventListener('pointercancel',slip);
    lærred.addEventListener('wheel', e=>{ e.preventDefault(); skjulHint();
      cam.dist *= (1 + Math.sign(e.deltaY)*0.09); opdaterKamera(); }, {passive:false});

    lærred.addEventListener('touchstart', e=>{ if(e.touches.length===2){
      pinch=Math.hypot(e.touches[0].clientX-e.touches[1].clientX, e.touches[0].clientY-e.touches[1].clientY); }},{passive:true});
    lærred.addEventListener('touchmove', e=>{ if(e.touches.length===2&&pinch){
      const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX, e.touches[0].clientY-e.touches[1].clientY);
      cam.dist *= pinch/d; pinch=d; opdaterKamera(); e.preventDefault(); }},{passive:false});
    lærred.addEventListener('touchend', ()=>{ pinch=null; });

    lærred.addEventListener('keydown', e=>{
      const k=e.key; let brugt=true;
      if(k==='ArrowLeft') cam.az+=0.09;
      else if(k==='ArrowRight') cam.az-=0.09;
      else if(k==='ArrowUp') cam.el+=0.07;
      else if(k==='ArrowDown') cam.el-=0.07;
      else if(k==='+'||k==='=') cam.dist*=0.9;
      else if(k==='-') cam.dist*=1.1;
      else brugt=false;
      if(brugt){ e.preventDefault(); skjulHint(); opdaterKamera(); }
    });
  })();

  function tilpas(){
    const b=visning.clientWidth, h=visning.clientHeight;
    if(b<=0||h<=0) return;
    renderer.setSize(b, h, false);
    kamera.aspect=b/h; kamera.updateProjectionMatrix();
    /* Månen skal med i billedet fra starten, også når figuren er smal. */
    if(urørt){ cam.dist=Math.max(4.7, Math.min(7.5, 8.2/kamera.aspect)); opdaterKamera(); }
  }
  tilpas();

  /* ── Mærkater på figuren ───────────────────────────────── */
  function nyMærkat(tekst, bg, klasse){
    const d=document.createElement('div');
    d.className='ovl '+klasse; d.style.background=bg; d.textContent=tekst;
    visning.appendChild(d); return d;
  }
  const mSol = nyMærkat('Solen', '#FFD86B', 'ovl-sol');
  const mMaane = nyMærkat('Månen', '#E4E0D4', 'ovl-maane');
  /* De to buler får hver sit mærkat — det er hele pointen. */
  const mBule1 = nyMærkat('Højvande', '#FFB300', 'ovl-bule');
  const mBule2 = nyMærkat('Højvande', '#FFB300', 'ovl-bule');

  const _c1=new THREE.Vector3(), _c2=new THREE.Vector3();
  function bagJorden(P){
    _c1.copy(P).sub(kamera.position);            // kamera → punkt
    const l2=_c1.lengthSq();
    let sK = l2>0 ? -kamera.position.dot(_c1)/l2 : 0;
    sK = Math.max(0, Math.min(1, sK));
    _c2.copy(kamera.position).addScaledVector(_c1, sK);
    return _c2.length() < 1.0;
  }

  function placerMærkat(d, P, kant, navn, klemY){
    const v = P.clone().project(kamera);
    const w = visning.clientWidth, h = visning.clientHeight;
    let x = (v.x*0.5+0.5)*w, y = (-v.y*0.5+0.5)*h;
    if(v.z>1){ x = w-x; y = h-y; }          // bag kameraet
    const kx = Math.max(kant, Math.min(w-kant, x));
    let ky = Math.max(kant, Math.min(h-kant, y));
    if(kx!==x) ky = h*klemY;
    /* Ligger legemet uden for billedet, peger mærkatet derhen. */
    const tekst = kx<x ? navn+' →' : (kx>x ? '← '+navn : navn);
    if(d.textContent!==tekst) d.textContent=tekst;
    d.style.left = kx+'px';
    d.style.top  = ky+'px';
  }

  const mDir=new THREE.Vector3(), sDir=new THREE.Vector3(), tmp=new THREE.Vector3();
  const vandPos=vandGeo.attributes.position;
  let sidsteVand='';

  function opdater(t){
    /* himmellegemer */
    mDir.set(...maaneRetning(t)); sDir.set(...solRetning(t));
    maane.position.copy(mDir).multiplyScalar(MAANE_AFST);
    sol.position.copy(sDir).multiplyScalar(SOL_AFST);
    solGlød.position.copy(sol.position);
    solLys.position.copy(sDir).multiplyScalar(30);
    jord.rotation.y = spin(t);
    jord.material.map = S.farver?texFarver:texSimpel;

    /* det valgte sted */
    const p0=tmp.set(...kropPos(S.sted.lat, S.sted.lon));
    mærke.position.copy(p0);
    mærke.quaternion.setFromUnitVectors(_op, p0);

    /* vandlaget: tykkelsen følger ligevægtstidevandet */
    const over=buleHoejde(S.overdriv), noegle=t+'|'+over+S.medSol;
    vand.visible=buleLinje.visible=midtRing.visible=S.visBule;
    if(S.visBule && noegle!==sidsteVand){
      sidsteVand=noegle;
      const kS=S.medSol?K_SOL:0;
      for(let i=0;i<vandPos.count;i++){
        const bx=vandBasis[i*3], by=vandBasis[i*3+1], bz=vandBasis[i*3+2];
        const r=vandRadius(P2(bx*mDir.x+by*mDir.y+bz*mDir.z) + kS*P2(bx*sDir.x+by*sDir.y+bz*sDir.z), over);
        vandPos.setXYZ(i, bx*r, by*r, bz*r);
      }
      vandPos.needsUpdate=true;
      vandGeo.computeVertexNormals();

      /* aksen gennem jorden mod månen — og ud gennem de to buler */
      const p=buleGeo.attributes.position, L=1.02+over+0.16;
      p.setXYZ(0, -mDir.x*L, -mDir.y*L, -mDir.z*L);
      p.setXYZ(1,  mDir.x*L,  mDir.y*L,  mDir.z*L);
      p.needsUpdate=true; buleGeo.computeBoundingSphere(); buleLinje.computeLineDistances();
    }
    /* stiplet cirkel i middelvandstand, altid vendt mod kameraet */
    midtRing.scale.setScalar(vandRadius(0, over));
    midtRing.quaternion.copy(kamera.quaternion);
    scene.updateMatrixWorld();

    /* mærkaterne */
    placerMærkat(mSol, sol.position, 38, 'Solen', 0.62);
    placerMærkat(mMaane, maane.position, 38, 'Månen', 0.38);
    mMaane.style.opacity = bagJorden(maane.position) ? '0.42' : '1';
    for(const [d,f] of [[mBule1,1],[mBule2,-1]]){
      if(!S.visBule){ d.style.opacity='0'; continue; }
      tmp.copy(mDir).multiplyScalar(f*(1.014+over));
      /* Bulen på bagsiden vises svagt — den er der jo stadig. */
      d.style.opacity = bagJorden(tmp) ? '0.42' : '1';
      tmp.project(kamera);
      saetPaa(d, tmp);
    }
    mærkeKugle.getWorldPosition(tmp);
    const bag = _c1.copy(kamera.position).sub(tmp).dot(tmp) < 0;
    maerkat.style.opacity = bag?'0':'1';
    if(!bag) saetPaa(maerkat, tmp.project(kamera), -20);

    renderer.render(scene, kamera);
  }
  const _op=new THREE.Vector3(0,1,0);
  function saetPaa(d, v, dy=0){
    d.style.left=((v.x*0.5+0.5)*visning.clientWidth)+'px';
    d.style.top =((-v.y*0.5+0.5)*visning.clientHeight+dy)+'px';
  }

  return {opdater, tilpas};
}
