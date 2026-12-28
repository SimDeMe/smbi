// 3D-hjertet: modellen (hjerte.glb fra blender/hjerte.py), de bevægelige klapper,
// lys, farver og kamera. Ved intet om opgaven; det gør hjerte-visning.js.
//
// Alle mål er figurens: x og y som i fig-hjertet.js (1000×680, y nedad), z mod beskueren.
// Lige forfra (drej 0, vip 0) falder et punkt i snitfladen (z = 0) præcis på sit (x, y).
//
// Three.js 0.169.0 (MIT) deles med cellerne i ../celle-3d/vendor.
import * as T from '../celle-3d/vendor/three.module.min.js';
import { GLTFLoader } from '../celle-3d/vendor/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../celle-3d/vendor/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from '../celle-3d/vendor/addons/RoomEnvironment.js';

const B = 1000, H = 680;
const OMDREJ = [512, 372, -40];                 // punktet, hjertet drejes om
const rum = ([x, y, z = 0]) => new T.Vector3((x - 500) / 100, (340 - y) / 100, z / 100);

// Farverne: blå for iltfattigt og rød for iltrigt blod. Bleg, til ordet sidder.
const FATTIG = { ydre: '#4472B8', indre: '#4A79C2', ende: '#8FAFDC' };
const RIG = { ydre: '#BC2A30', indre: '#CC3038', ende: '#E08A86' };
const BLEG = { ydre: '#CFC0B2', indre: '#C4B3A5', ende: '#E3D8CC' };
const BLOD = {
  hulvener: FATTIG, lungearterie: FATTIG, hoejreForkammer: FATTIG, hoejreKammer: FATTIG,
  aorta: RIG, lungevener: RIG, venstreForkammer: RIG, venstreKammer: RIG,
};
const KLAPFARVE = { sejlklapper: ['#F6E6C2', '#D9D3CB'], lommeklapper: ['#F6E6C2', '#D9D3CB'], senetraade: ['#FFF6DF', '#DAD5CE'] };
const MUSKEL = '#B3473E';

// ── Klapperne ───────────────────────────────────────────────
// Sejlklapper: ring (centrum c, akse a nedstrøms, radius r) med flige, og de spidser af
// papillærmusklerne, senetrådene går til. Samme ringe som i blender/hjerte.py.
export const SEJL = [
  { id: 'tri', c: [405, 424, -16], a: [.62, .78, 0], r: 37, l: 50, flige: 3, fase: -30,
    papil: [{ top: [462, 530, -34], fod: [494, 588, -46], r: 11 }, { top: [500, 520, -62], fod: [528, 566, -84], r: 10 }] },
  { id: 'mit', c: [636, 386, -20], a: [-.10, 1, 0], r: 35, l: 52, flige: 2, fase: 0,
    papil: [{ top: [612, 516, -30], fod: [612, 584, -50], r: 12 }, { top: [652, 506, -46], fod: [672, 566, -62], r: 12 }] },
];
// Lommeklapper: roden af lungearterien og aorta, aksen op ad karret.
export const LOMME = [
  { id: 'pul', c: [482, 288, 0], a: [.05, -1, 0], r: 22.5, h: 27 },
  { id: 'aor', c: [560, 350, -4], a: [-.16, -1, 0], r: 25, h: 29 },
];

const v3 = (a) => new T.Vector3(...a);
function basis(a) {
  const n = v3(a).normalize();
  const e1 = new T.Vector3(-n.y, n.x, 0).normalize();   // i figurplanen, på tværs af ringen
  const e2 = new T.Vector3(0, 0, -1);                   // væk fra beskueren
  return { n, e1, e2 };
}

/** Et net fra et gitter af punkter (nu × nv), gjort til en tynd skal med tykkelse. */
function skal(punkt, nu, nv, tyk) {
  const P = [], N = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(punkt(i / nu, j / nv));
  const at = (i, j) => P[Math.max(0, Math.min(nu, i)) * (nv + 1) + Math.max(0, Math.min(nv, j))];
  const du = new T.Vector3(), dv = new T.Vector3();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    du.subVectors(at(i + 1, j), at(i - 1, j)); dv.subVectors(at(i, j + 1), at(i, j - 1));
    const n = new T.Vector3().crossVectors(du, dv);
    N.push(n.lengthSq() > 1e-9 ? n.normalize() : new T.Vector3(0, 0, 1));
  }
  const pos = [], ind = [], m = (nu + 1) * (nv + 1);
  for (const s of [1, -1]) P.forEach((p, k) => {
    const t = s * tyk * (.55 + .45 * ((k % (nv + 1)) / nv));     // tykkest ved den frie kant
    pos.push((p.x + N[k].x * t - 500) / 100, (340 - p.y - N[k].y * t) / 100, (p.z + N[k].z * t) / 100);
  });
  const id = (i, j) => i * (nv + 1) + j;
  const firkant = (a, b, c, d) => ind.push(a, b, c, a, c, d);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    firkant(id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j));
    firkant(m + id(i, j), m + id(i + 1, j), m + id(i + 1, j + 1), m + id(i, j + 1));
  }
  for (let i = 0; i < nu; i++) firkant(id(i, nv), m + id(i, nv), m + id(i + 1, nv), id(i + 1, nv));
  for (let j = 0; j < nv; j++) { firkant(id(0, j), m + id(0, j), m + id(0, j + 1), id(0, j + 1)); firkant(id(nu, j), id(nu, j + 1), m + id(nu, j + 1), m + id(nu, j)); }
  return { pos, ind };
}

/** Punkt på en sejlklap: t rundt om ringen, s fra ringen (0) til den frie kant (1).
 *  Åben hænger fligene ned i kammeret; lukket mødes de langs linjerne mellem fligene. */
function sejlPunkt(K, aaben) {
  const { n, e1, e2 } = basis(K.a), c = v3(K.c), S = Math.PI / K.flige, fase = (K.fase * Math.PI) / 180;
  const over = Math.asin(Math.min(.95, -K.c[2] / K.r));          // så klappen når frem til snitfladen
  const ret = (v, r, h) => c.clone().addScaledVector(e1, Math.cos(v) * r).addScaledVector(e2, Math.sin(v) * r).addScaledVector(n, h);
  return (t, s) => {
    const v = -over + t * (Math.PI + 2 * over);
    const nr = Math.round((v - fase) / (2 * S)), midt = fase + nr * 2 * S, u = (v - midt) / S;   // flig og sted på fligen
    const l = K.l * (.46 + .54 * Math.pow(Math.cos(u * Math.PI / 2), .55));
    const aab = ret(v, K.r * (1 - .10 * s - .34 * s * s) + 1.1 * Math.sin(v * 9) * s, l * s);
    if (aaben >= 1) return aab;
    const au = Math.sqrt(u * u + .012);
    const luk = ret(v, K.r, 0).lerp(ret(midt + S * (u / au), K.r * Math.min(1, au), K.l * .46 * (1 - .75 * u * u)), s);
    luk.addScaledVector(n, -K.l * .13 * Math.sin(Math.PI * s) * (1 - u * u));
    return luk.lerp(aab, aaben);
  };
}
function lommePunkt(K, nr, aaben) {
  const { n, e1, e2 } = basis(K.a), c = v3(K.c), midt = Math.PI / 2 + (nr * 2 * Math.PI) / 3, S = Math.PI / 3;
  const ret = (v, r, h) => c.clone().addScaledVector(e1, Math.cos(v) * r).addScaledVector(e2, Math.sin(v) * r).addScaledVector(n, h);
  return (t, s) => {
    const u = t * 2 - 1, v = midt + u * S;
    const vaeg = ret(v, K.r * 1.02, K.h * (.45 * u * u + .55 * u ** 4));
    const au = Math.sqrt(u * u + .006);
    const luk = ret(midt + S * (u / au), K.r * Math.min(1.02, au), K.h * (.70 + .30 * u * u));
    const aab = ret(v, K.r * (.80 + .22 * u ** 4), K.h * (.98 + .02 * u * u));
    const p = vaeg.lerp(luk.lerp(aab, aaben), s);
    return p.addScaledVector(n, -K.h * (.30 * (1 - aaben) + .05) * Math.sin(Math.PI * s) * (1 - u * u));
  };
}

/** Et tyndt rør gennem punkter, med radius som funktion af t. */
function roerNet(pkt, radius, sider = 6) {
  const pos = [], ind = [], n = pkt.length;
  const op = new T.Vector3(.31, .22, .92), t = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3();
  pkt.forEach((p, i) => {
    t.subVectors(pkt[Math.min(n - 1, i + 1)], pkt[Math.max(0, i - 1)]).normalize();
    a.crossVectors(t, op).normalize(); b.crossVectors(t, a);
    for (let j = 0; j < sider; j++) {
      const v = (j / sider) * Math.PI * 2, r = radius(i / (n - 1), v);
      const x = p.x + (a.x * Math.cos(v) + b.x * Math.sin(v)) * r, y = p.y + (a.y * Math.cos(v) + b.y * Math.sin(v)) * r, z = p.z + (a.z * Math.cos(v) + b.z * Math.sin(v)) * r;
      pos.push((x - 500) / 100, (340 - y) / 100, z / 100);
      if (i < n - 1) { const k = i * sider, m = (j + 1) % sider; ind.push(k + j, k + m, k + sider + j, k + m, k + sider + m, k + sider + j); }
    }
  });
  return { pos, ind };
}
const saml = (net) => {
  const pos = [], ind = []; let n = 0;
  for (const g of net) { for (const p of g.pos) pos.push(p); for (const i of g.ind) ind.push(i + n); n += g.pos.length / 3; }
  return { pos, ind };
};
function laegI(mesh, { pos, ind }) {
  const g = mesh.geometry, p = g.getAttribute('position');
  if (p && p.count * 3 === pos.length) { p.array.set(pos); p.needsUpdate = true; }
  else { g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ind); }
  g.computeVertexNormals(); g.computeBoundingSphere();
}

const trådeAf = (K) => (K.flige === 3 ? [.05, .13, .24, .37, .50, .63, .76, .87, .95] : [.04, .12, .22, .33, .44, .56, .67, .78, .88, .96]);
function senetraade(K, aaben) {
  const p = sejlPunkt(K, aaben), ud = [];
  for (const t of trådeAf(K)) {
    const a = p(t, .985);
    // hver tråd går til den nærmeste papillærmuskel
    const maal = K.papil.map((q) => v3(q.top)).sort((q, r) => q.distanceTo(a) - r.distanceTo(a))[0];
    const b = maal.clone().add(new T.Vector3((t - .5) * 5, 3, Math.sin(t * 40) * 2));
    const slap = 5 * aaben, pkt = [];
    for (let i = 0; i <= 8; i++) {
      const f = i / 8, q = a.clone().lerp(b, f);
      q.x += Math.sin(f * Math.PI) * slap * (t < .5 ? .6 : -.6); q.y += Math.sin(f * Math.PI) * slap * .4;
      pkt.push(q);
    }
    ud.push(roerNet(pkt, (f) => 1.0 + .8 * Math.pow(Math.abs(f * 2 - 1), 6), 6));
    // tråden forgrener sig ved klappens kant
    for (const d of [-.025, .025]) ud.push(roerNet([p(Math.max(0, Math.min(1, t + d)), .97), pkt[1], pkt[2]], () => .75, 5));
  }
  return saml(ud);
}
function papillaer({ top, fod, r }) {
  // foden står dybt i væggen, og musklen er riflet på langs og let krummet
  const a = v3(fod), b = v3(top), pkt = [], bue = new T.Vector3(-(b.y - a.y), b.x - a.x, 0).multiplyScalar(.10);
  a.addScaledVector(v3(fod).sub(v3(top)), .25);
  for (let i = 0; i <= 18; i++) { const f = i / 18; pkt.push(a.clone().lerp(b, f).addScaledVector(bue, Math.sin(f * Math.PI))); }
  return roerNet(pkt, (f, v) => (f >= 1 ? .3 : r * (1.7 - 1.05 * Math.pow(f, .8)) * Math.sqrt(Math.max(.02, 1 - Math.pow(f, 9)))
    * (1 + .10 * Math.sin(v * 6 + f * 3) + .05 * Math.sin(v * 11 - f * 5))), 30);
}

// ── Modellen ────────────────────────────────────────────────
export async function skabHjerte() {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setClearColor(0, 0);
  renderer.toneMapping = T.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene();
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .38;
  scene.add(new T.HemisphereLight(0xffffff, 0xd9b9a6, .85));
  const sol = new T.DirectionalLight(0xfffaf2, 2.1);
  sol.position.set(-4.5, 6.5, 9);
  sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 5; sol.shadow.bias = -.002; sol.shadow.normalBias = .03;
  Object.assign(sol.shadow.camera, { left: -4.2, right: 4.2, top: 4.2, bottom: -4.2, near: 2, far: 22 });
  sol.shadow.intensity = .32;
  scene.add(sol);
  const kant = new T.DirectionalLight(0xdfeaff, .55); kant.position.set(6, 1, 3); scene.add(kant);

  // kameraet: svag perspektiv; z = 0 lige forfra dækker netop 1000×680
  const fov = 17, afst = (H / 200) / Math.tan((fov / 2) * Math.PI / 180);
  const kamera = new T.PerspectiveCamera(fov, B / H, afst - 9, afst + 9);
  kamera.position.set(0, 0, afst); kamera.updateMatrixWorld();

  const rod = new T.Group(), indhold = new T.Group(), o = rum(OMDREJ);
  rod.position.copy(o); indhold.position.copy(o).negate(); rod.add(indhold); scene.add(rod);

  const dele = [];                          // { mesh, ord, slags }
  const farve = (h) => new T.Color(h);
  // Et materiale, der kan blegne (uBleg) uden at miste sin tekstur
  function materiale(valg, medBleg) {
    const m = new T.MeshPhysicalMaterial({ metalness: 0, roughness: .5, side: T.DoubleSide, ...valg });
    if (medBleg) {
      m.userData.bleg = { value: 1 };
      m.onBeforeCompile = (s) => {
        s.uniforms.uBleg = m.userData.bleg;
        s.fragmentShader = 'uniform float uBleg;\n' + s.fragmentShader.replace('#include <color_fragment>',
          '#include <color_fragment>\nfloat lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.68,.62)*(.42+lum*2.3),uBleg);');
      };
    }
    return m;
  }
  function tilfoej(mesh, ord, slags) {
    mesh.castShadow = slags !== 'indre'; mesh.receiveShadow = true;
    indhold.add(mesh); dele.push({ mesh, ord: ord || null, slags });
    return mesh;
  }

  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(new URL('./hjerte.glb', import.meta.url).href);
  const fra = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((m) => { if (m.isMesh) fra.push(m); });
  for (const m of fra) {
    const ex = m.userData.slags ? m.userData : m.parent.userData, { ord, slags } = ex;
    let mat;
    if (slags === 'snit') {
      m.material.map.anisotropy = 4;
      mat = materiale({ map: m.material.map, roughness: .62, clearcoat: .06, clearcoatRoughness: .5 }, !!ord);
    } else if (slags === 'muskel') mat = materiale({ vertexColors: true, roughness: .40, clearcoat: .35, clearcoatRoughness: .4 });
    else if (slags === 'krans_arterie') mat = materiale({ color: '#C2303A', roughness: .38 });
    else if (slags === 'krans_vene') mat = materiale({ color: '#5377B5', roughness: .42 });
    else mat = materiale({ vertexColors: slags !== 'ende', roughness: slags === 'indre' ? .5 : .36, clearcoat: slags === 'ydre' ? .3 : 0, clearcoatRoughness: .35 });
    const n = new T.Mesh(m.geometry, mat);
    n.applyMatrix4(m.matrixWorld);
    tilfoej(n, ord, slags);
  }

  // klapper, senetråde og papillærmuskler
  const klapMat = {};
  for (const k of ['sejlklapper', 'lommeklapper', 'senetraade']) klapMat[k] = materiale({ color: KLAPFARVE[k][1], roughness: .45, sheen: .3 });
  // klapperne er skåret over af snitfladen ligesom væggen
  for (const k of ['sejlklapper', 'lommeklapper']) klapMat[k].onBeforeCompile = (s) => {
    s.vertexShader = 'varying float vSnit;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSnit=position.z;');
    s.fragmentShader = 'varying float vSnit;\n' + s.fragmentShader.replace('void main() {', 'void main() {\nif(vSnit>.012) discard;');
  };
  const nyt = (mat, ord, slags) => tilfoej(new T.Mesh(new T.BufferGeometry(), mat), ord, slags);
  const klapper = {};
  for (const K of SEJL) klapper[K.id] = { K, aaben: 1, flig: nyt(klapMat.sejlklapper, 'sejlklapper', 'klap'), traad: nyt(klapMat.senetraade, 'senetraade', 'klap') };
  for (const K of LOMME) klapper[K.id] = { K, aaben: 0, lommer: [0, 1, 2].map(() => nyt(klapMat.lommeklapper, 'lommeklapper', 'klap')) };
  const papMat = materiale({ color: MUSKEL, roughness: .42, clearcoat: .3 });
  for (const K of SEJL) laegI(nyt(papMat, null, 'muskel'), saml(K.papil.map(papillaer)));
  function byg(id) {
    const k = klapper[id];
    if (k.flig) {
      laegI(k.flig, skal(sejlPunkt(k.K, k.aaben), 72, 12, 1.5));
      laegI(k.traad, senetraade(k.K, k.aaben));
    } else k.lommer.forEach((m, nr) => laegI(m, skal(lommePunkt(k.K, nr, k.aaben), 24, 10, 1.1)));
  }
  Object.keys(klapper).forEach(byg);

  // ── Tilstand ──
  const tilstand = { drej: 0, vip: 0 };
  const loest = {};                          // ord → 0 (bleg) … 1 (farvet)
  let lys = null, hint = null;
  const tmp = new T.Color(), tmp2 = new T.Color();
  function farv() {
    for (const { mesh, ord, slags } of dele) {
      if (!ord) continue;
      const m = mesh.material, f = loest[ord] ?? 0;
      if (m.userData.bleg) m.userData.bleg.value = 1 - f;
      else {
        const [til, fra_] = KLAPFARVE[ord] ? KLAPFARVE[ord] : [BLOD[ord][slags], BLEG[slags]];
        m.color.copy(tmp.set(fra_)).lerp(tmp2.set(til), f);
      }
      m.emissive.set(ord === hint ? '#FF5A1F' : ord === lys ? '#FFB300' : '#000000');
      m.emissiveIntensity = ord === hint ? .42 : ord === lys ? .30 : 0;
    }
  }
  let skyggeNy = true;
  function tegn() {
    rod.rotation.set(tilstand.vip, tilstand.drej, 0);
    rod.updateMatrixWorld(true);
    farv();
    renderer.shadowMap.needsUpdate = skyggeNy || true; skyggeNy = false;
    renderer.render(scene, kamera);
  }
  const p = new T.Vector3();
  /** Et punkt i rummet → figurens (x, y) i den aktuelle vinkel. */
  function projicer(punkt) {
    rod.rotation.set(tilstand.vip, tilstand.drej, 0); rod.updateMatrixWorld(true);
    p.copy(rum(punkt)); indhold.localToWorld(p); p.project(kamera);
    return [(p.x + 1) * B / 2, (1 - p.y) * H / 2];
  }
  const straale = new T.Raycaster();
  return {
    laerred: renderer.domElement, tilstand, tegn, projicer, klapper,
    saetStoerrelse(b, h, tæthed) { renderer.setPixelRatio(tæthed); renderer.setSize(b, h, false); },
    saetLoest(ord, f) { loest[ord] = f; },
    fremhaev(l, h) { lys = l; hint = h; },
    saetKlap(id, aaben) { if (Math.abs(klapper[id].aaben - aaben) > 1e-4) { klapper[id].aaben = aaben; byg(id); } },
    /** Fagordet for delen under et punkt i figuren (til test). */
    ordVed(x, y) {
      straale.setFromCamera(new T.Vector2((x / B) * 2 - 1, 1 - (y / H) * 2), kamera);
      const r = straale.intersectObjects(dele.map((d) => d.mesh), false)[0];
      return r ? dele.find((d) => d.mesh === r.object).ord : null;
    },
    dispose() { renderer.dispose(); },
  };
}
