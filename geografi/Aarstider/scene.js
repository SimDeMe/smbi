/* Årstider — 3D-figuren (three.js). Hentes dynamisk af side.js; kan three.js
   eller WebGL ikke bruges, fejler importen eller byg(), og side.js viser den
   flade tegning i flad.js i stedet. */
import * as THREE from 'three';
import {tegnLand} from './kyst.js';
import {GRAD, AAR, DAG_PERIHEL, bane, spinVinkel} from './model.js';

/* ── Tekstur ───────────────────────────────────────────── */
const TEX_W=2048, TEX_H=1024;
function nyCanvas(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }

function byggTekstur(){
  const c=nyCanvas(TEX_W,TEX_H), g=c.getContext('2d');
  /* havet: lidt lysere mod ækvator, så kloden ikke bliver flad */
  const grad=g.createLinearGradient(0,0,0,TEX_H);
  grad.addColorStop(0,'#0E3D5E'); grad.addColorStop(0.5,'#166B9C'); grad.addColorStop(1,'#0E3D5E');
  g.fillStyle=grad; g.fillRect(0,0,TEX_W,TEX_H);

  /* gradnet hver 15° — man skal kunne se kloden dreje */
  g.strokeStyle='rgba(255,255,255,0.13)'; g.lineWidth=2;
  for(let la=-75;la<=75;la+=15){ const y=(90-la)/180*TEX_H;
    g.beginPath(); g.moveTo(0,y); g.lineTo(TEX_W,y); g.stroke(); }
  for(let lo=-180;lo<180;lo+=15){ const x=(lo+180)/360*TEX_W;
    g.beginPath(); g.moveTo(x,0); g.lineTo(x,TEX_H); g.stroke(); }

  g.fillStyle='#EDE4CE'; g.strokeStyle='#17211F'; g.lineWidth=3; g.lineJoin='round';
  tegnLand(g,TEX_W,TEX_H,true);

  const t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4;
  return t;
}

/* Punkt på jorden i klodens eget system — samme konvention som
   SphereGeometry's uv-afbildning. */
function kropPos(lat,lon,ud){
  const p=lat*GRAD, phi=Math.PI+lon*GRAD;
  return ud.set(-Math.cos(phi)*Math.cos(p), Math.sin(p), Math.sin(phi)*Math.cos(p));
}

export function byg({lærred, visning, S, maerkat, bagsideKnap, rolig}){
  const renderer = new THREE.WebGLRenderer({canvas:lærred, antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1, 2));
  renderer.setClearColor(0x0B1220, 1);

  const scene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(38, 1.6, 0.05, 400);
  const BANE_R = 11;            // banens radius i klodens radier — ikke i skala
  const texJord = byggTekstur();

  /* ── Solen ─────────────────────────────────────────────── */
  const sol = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 40, 26),
    new THREE.MeshBasicMaterial({color:0xFFD25B})
  );
  scene.add(sol);
  const solGlød = new THREE.Sprite(new THREE.SpriteMaterial({
    map:(()=>{ const c=nyCanvas(128,128), g=c.getContext('2d');
      const gr=g.createRadialGradient(64,64,6,64,64,64);
      gr.addColorStop(0,'rgba(255,226,140,0.95)'); gr.addColorStop(0.32,'rgba(255,190,60,0.4)');
      gr.addColorStop(1,'rgba(255,180,0,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128);
      const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; })(),
    transparent:true, depthWrite:false
  }));
  solGlød.scale.set(9,9,1);
  scene.add(solGlød);

  const solLys = new THREE.DirectionalLight(0xFFF3DC, 2.9);
  scene.add(solLys);
  scene.add(new THREE.AmbientLight(0x33507C, 0.62));

  /* ── Banen ─────────────────────────────────────────────── */
  const baneLinje = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(
      Array.from({length:361},(_,i)=>{ const b=bane(i*AAR/360);
        return new THREE.Vector3(Math.cos(b.lam),0,-Math.sin(b.lam)).multiplyScalar(b.r*BANE_R); })),
    new THREE.LineBasicMaterial({color:0x8FA29E, transparent:true, opacity:0.5})
  );
  scene.add(baneLinje);

  /* Perihel og aphel — hele pointen om, at afstanden ikke
     forklarer årstiderne. */
  function banePunkt(dag, farve){
    const b=bane(dag);
    const m=new THREE.Mesh(new THREE.SphereGeometry(0.16,14,10),
            new THREE.MeshBasicMaterial({color:farve}));
    m.position.set(Math.cos(b.lam),0,-Math.sin(b.lam)).multiplyScalar(b.r*BANE_R);
    m.visible=false; scene.add(m); return m;
  }
  const perihel = banePunkt(DAG_PERIHEL, 0xE8336D);
  const aphel   = banePunkt(DAG_PERIHEL+AAR/2, 0x0E86C8);

  /* ── Jorden ────────────────────────────────────────────── */
  const jordGruppe = new THREE.Object3D();      // flytter sig i banen
  scene.add(jordGruppe);
  const jordPivot = new THREE.Object3D();       // holder aksens hældning
  jordGruppe.add(jordPivot);

  const jord = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 64),
    new THREE.MeshStandardMaterial({map:texJord, roughness:1, metalness:0})
  );
  jordPivot.add(jord);

  const akseLinje = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,-1.45,0), new THREE.Vector3(0,1.45,0)]),
    new THREE.LineBasicMaterial({color:0xFFF6E0, transparent:true, opacity:0.55})
  );
  jordPivot.add(akseLinje);

  /* Breddecirkler. De flytter sig, når hældningen ændres —
     ækvator står fast, de fire andre følger aksen. */
  function breddeRing(farve, bredde){
    const g=new THREE.BufferGeometry().setFromPoints(
      Array.from({length:129},(_,i)=>new THREE.Vector3(Math.cos(i/128*Math.PI*2),0,Math.sin(i/128*Math.PI*2))));
    const l=new THREE.LineLoop(g, new THREE.LineBasicMaterial({color:farve, transparent:true, opacity:0.95}));
    l.userData.bredde=bredde; jordPivot.add(l); return l;
  }
  const RINGENE = [
    breddeRing(0xE8336D,'aekvator'),
    breddeRing(0xFF6A3D,'vende+'), breddeRing(0xFF6A3D,'vende-'),
    breddeRing(0x7A4FD6,'polar+'), breddeRing(0x7A4FD6,'polar-')
  ];
  function placerRinge(){
    const v = S.haeld, sæt = {aekvator:0, 'vende+':v, 'vende-':-v, 'polar+':90-v, 'polar-':-(90-v)};
    for(const r of RINGENE){
      const p = sæt[r.userData.bredde]*GRAD;
      r.scale.setScalar(Math.cos(p)*1.004);
      r.position.y = Math.sin(p)*1.004;
    }
  }

  /* Det valgte sted: en prik, der drejer med kloden. */
  const stedPrik = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 16, 12),
    new THREE.MeshBasicMaterial({color:0xFFD25B})
  );
  const stedKant = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 16, 12),
    new THREE.MeshBasicMaterial({color:0x17211F, side:THREE.BackSide})
  );
  stedPrik.add(stedKant);
  jord.add(stedPrik);

  /* ── Stjerner ──────────────────────────────────────────── */
  {
    const n=600, pos=new Float32Array(n*3);
    for(let i=0;i<n;i++){
      const u=Math.random()*2-1, a=Math.random()*Math.PI*2, r=Math.sqrt(1-u*u)*140;
      pos[i*3]=Math.cos(a)*r; pos[i*3+1]=u*140; pos[i*3+2]=Math.sin(a)*r;
    }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3));
    scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xBFD3E8,size:0.5,sizeAttenuation:true,transparent:true,opacity:0.7})));
  }

  /* ── Kamera: lille orbit-styring med et mål, der kan flytte sig
        mellem klode og sol ─────────────────────────────── */
  const cam = {az: 0.55, el: 0.42, dist: 4.3};
  let maal = null;              // {az,el}, når kameraet selv drejer hen til noget
  const camMaal = new THREE.Vector3(), camMaalOenske = new THREE.Vector3();
  function opdaterKamera(){
    cam.el = Math.max(-1.35, Math.min(1.35, cam.el));
    cam.dist = Math.max(2.2, Math.min(60, cam.dist));
    kamera.position.set(
      cam.dist*Math.cos(cam.el)*Math.sin(cam.az),
      cam.dist*Math.sin(cam.el),
      cam.dist*Math.cos(cam.el)*Math.cos(cam.az)
    ).add(camMaal);
    kamera.lookAt(camMaal);
  }
  const kortVinkel = v => Math.atan2(Math.sin(v), Math.cos(v));

  (function styring(){
    let trækker=false, sidst=null, pinch=null;
    const hint=document.getElementById('hint');
    const skjulHint=()=>{ maal=null; hint&&hint.classList.add('gone'); };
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
  }
  tilpas();

  /* Ligger punktet bag kloden set fra kameraet? */
  const _a=new THREE.Vector3(), _b=new THREE.Vector3(), _c=new THREE.Vector3();
  function bagKloden(P){
    _a.copy(kamera.position).sub(jordGruppe.position);   // kamera i klodens system
    _b.copy(P).sub(jordGruppe.position);                 // punktet i klodens system
    _c.copy(_b).sub(_a);
    const l2=_c.lengthSq();
    let s = l2>0 ? -_a.dot(_c)/l2 : 0;
    s = Math.max(0, Math.min(1, s));
    return _c.multiplyScalar(s).add(_a).length() < 0.999;
  }

  const _op=new THREE.Vector3(0,1,0), akse=new THREE.Vector3();
  const pos=new THREE.Vector3(), tmp=new THREE.Vector3();
  let foerste=true, skjult=false;

  function opdater(){
    /* ── himmelmekanik ── */
    const b=bane(S.dato);
    pos.set(Math.cos(b.lam),0,-Math.sin(b.lam));
    jordGruppe.position.copy(pos).multiplyScalar(b.r*BANE_R);
    solLys.position.copy(pos).multiplyScalar(-300);
    jordPivot.quaternion.setFromUnitVectors(_op, akse.set(Math.sin(S.haeld*GRAD),Math.cos(S.haeld*GRAD),0));
    jord.rotation.y = spinVinkel(S.dato, S.time, S.sted.lon);
    placerRinge();
    for(const r of RINGENE) r.visible=S.ringe;
    kropPos(S.sted.lat, S.sted.lon, stedPrik.position);

    /* ── kameraet ── */
    if(S.baneview) camMaalOenske.set(0,0,0); else camMaalOenske.copy(jordGruppe.position);
    if(foerste||rolig){ camMaal.copy(camMaalOenske); foerste=false; }
    else camMaal.lerp(camMaalOenske, 0.25);
    if(maal){
      const da=kortVinkel(maal.az-cam.az), de=maal.el-cam.el, f=rolig?1:0.16;
      cam.az+=da*f; cam.el+=de*f;
      if(Math.abs(da)+Math.abs(de)<0.004) maal=null;
    }
    opdaterKamera();
    scene.updateMatrixWorld();

    /* ── mærkat på stedet ── */
    stedPrik.getWorldPosition(tmp);
    skjult = bagKloden(tmp);
    const vis = !S.baneview && !skjult;
    maerkat.style.opacity = vis?'1':'0';
    if(vis){
      tmp.project(kamera);
      maerkat.style.left=((tmp.x*0.5+0.5)*visning.clientWidth)+'px';
      maerkat.style.top =((-tmp.y*0.5+0.5)*visning.clientHeight-21)+'px';
    }
    bagsideKnap.hidden = S.baneview || !skjult || S.koerAar || S.koerDoegn || !!maal;

    renderer.render(scene, kamera);
  }

  return {
    opdater, tilpas,
    /* Zoom ud til hele banen. Kloden forstørres, så den overhovedet kan ses
       ved siden af banen: figuren er en lærebogstegning, ikke en målestok. */
    saetBane(v){
      maal=null;
      cam.dist = v ? Math.max(33, 42/kamera.aspect) : 4.3;
      cam.el   = v ? 0.80 : 0.42;
      perihel.visible = aphel.visible = v;
      jordPivot.scale.setScalar(v ? 2.6 : 1);
    },
    /* Drej kameraet, så det valgte sted kan ses, men stadig skråt fra siden. */
    visSted(){
      jord.updateWorldMatrix(true,true);
      stedPrik.getWorldPosition(tmp).sub(jordGruppe.position);
      maal={az:Math.atan2(tmp.x,tmp.z)-0.6, el:S.sted.lat<-30?-0.3:0.42};
      if(bagsideKnap===document.activeElement) lærred.focus();
    },
    drejTil(az){ if(!S.baneview) maal={az, el:0.42}; }
  };
}
