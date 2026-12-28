# Hjertet skåret igennem, set forfra: bygges fra bunden og gemmes som .blend og .glb.
#
#   B=/Applications/Blender.app/Contents/MacOS/Blender
#   $B -b --factory-startup --python biologi/byg-hjertet/blender/hjerte.py -- <mappe> [voxel]
#
# Hjertet er beskrevet som afstandsfelter: et ydre felt (hjertevæg + karrenes yderside)
# og et indre felt (hulrum + karrenes lysning). Fladerne trækkes ud af felterne med
# OpenVDB, deles i fagord og skæres skarpt over med snitfladen. Derfor hænger væg,
# hulrum og kar altid glat sammen.
#
# Koordinater i dette script er FIGURENS: x og y som i fig-hjertet.js (1000×680, y nedad)
# og z mod beskueren i samme enhed. Så passer modellen med SVG-laget uden omregning.
# I GLB'en er 100 figurenheder = 1, origo i (500, 340), y opad.
#
# Klapper, senetråde og papillærmuskler er ikke her: de bevæger sig og bygges i ../hjerte-3d.js.
import bpy, sys, os, time
import numpy as np
import openvdb as vdb
from concurrent.futures import ThreadPoolExecutor

TRAADE = ThreadPoolExecutor(max(2, (os.cpu_count() or 4) - 2))      # numpy slipper GIL'en, så felterne regnes parallelt

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
UD = argv[0] if argv else '/tmp'
VOXEL = float(argv[1]) if len(argv) > 1 else 3.0
os.makedirs(UD, exist_ok=True)
t0 = time.time()
STOR = 400.0


def log(*a):
    print(f'HJERTE [{time.time() - t0:5.1f}s]', *a, flush=True)


# ── Små byggesten ───────────────────────────────────────────
def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def trin(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def ellipsoide(P, c, r, retning=None):
    """r = (langs, tværs, dybde). retning = længdeaksen i figurplanen (x, y)."""
    q = P - np.array(c, np.float32)
    if retning is not None:
        l = np.hypot(*retning); ux, uy = retning[0] / l, retning[1] / l
        q = np.stack([q[:, 0] * ux + q[:, 1] * uy, -q[:, 0] * uy + q[:, 1] * ux, q[:, 2]], 1)
    r = np.array(r, np.float32)
    k0 = np.linalg.norm(q / r, axis=1)
    k1 = np.linalg.norm(q / (r * r), axis=1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def kurve(pkt, n=14):
    """Catmull-Rom gennem [x, y, z, radius]."""
    p = np.array(pkt, float)
    if len(p) == 2:
        return np.linspace(p[0], p[1], 8)
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    ud = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        for t in np.linspace(0, 1, n, endpoint=False):
            ud.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    ud.append(p[-1])
    return np.array(ud)


def roer(P, K, plus=0.0, naer=60.0):
    """Afstand til et rør langs kurven K (med radius i 4. kolonne)."""
    d = np.full(len(P), STOR, np.float32)
    lo = K[:, :3].min(0) - K[:, 3].max() - naer
    hi = K[:, :3].max(0) + K[:, 3].max() + naer
    m = np.all((P > lo) & (P < hi), axis=1)
    if not m.any():
        return d
    Q = P[m]
    bedst = np.full(len(Q), STOR, np.float32)
    for a, b in zip(K[:-1], K[1:]):
        ab = (b[:3] - a[:3]).astype(np.float32)
        l2 = max(float(ab @ ab), 1e-6)
        t = np.clip(((Q - a[:3].astype(np.float32)) @ ab) / l2, 0, 1)
        v = Q - a[:3].astype(np.float32) - t[:, None] * ab
        bedst = np.minimum(bedst, np.sqrt((v * v).sum(1)) - (a[3] + (b[3] - a[3]) * t))
    d[m] = bedst - plus
    return d


def stoej(P, skala, fro=0):
    """Glat 3D-værdistøj i [-1, 1]."""
    Q = P / skala + 57.3 * (fro + 1)
    i = np.floor(Q).astype(np.int64); f = Q - i
    f = f * f * (3 - 2 * f)

    def h(dx, dy, dz):
        n = ((i[:, 0] + dx) * 73856093) ^ ((i[:, 1] + dy) * 19349663) ^ ((i[:, 2] + dz) * 83492791) ^ (fro * 2654435)
        n = (n ^ (n >> 13)) * 1274126177 & 0x7fffffff
        return ((n ^ (n >> 16)) & 0xffff) / 32767.5 - 1
    x, y, z = f.T
    a = h(0, 0, 0) * (1 - x) + h(1, 0, 0) * x
    b = h(0, 1, 0) * (1 - x) + h(1, 1, 0) * x
    c = h(0, 0, 1) * (1 - x) + h(1, 0, 1) * x
    d = h(0, 1, 1) * (1 - x) + h(1, 1, 1) * x
    return (a * (1 - y) + b * y) * (1 - z) + (c * (1 - y) + d * y) * z


# ── Hjertets mål ────────────────────────────────────────────
# Klapringene: centrum, akse (nedstrøms) og radius. Bruges også i hjerte-3d.js.
TRIK = dict(c=(405, 424, -16), a=(.62, .78, 0), r=36)
MITR = dict(c=(636, 386, -20), a=(-.10, 1, 0), r=34)

# Karrene: [x, y, z, indre radius]. Første punkt er roden inde i hjertet, sidste er enden.
VAEG = 5.0
KAR = {
    'hulvene_oe': ('hulvener', [[368, 330, -16, 22], [370, 290, -14, 22], [372, 235, -13, 21.5], [373, 130, -15, 21], [372, 26, -18, 21]]),
    'hulvene_n': ('hulvener', [[346, 410, -18, 22], [342, 450, -16, 22], [336, 520, -14, 21], [334, 600, -16, 21], [334, 674, -18, 21]]),
    'la_stamme': ('lungearterie', [[482, 296, 0, 22], [483, 272, 1, 22], [488, 240, 7, 21.5], [510, 206, 21, 21], [546, 182, 27, 20], [590, 173, 20, 19]]),
    'la_venstre': ('lungearterie', [[584, 174, 20, 18], [640, 167, 12, 17.5], [700, 167, 2, 17], [766, 173, -6, 17]]),
    'la_hoejre': ('lungearterie', [[600, 174, 14, 17], [594, 184, -28, 17], [570, 190, -72, 17], [520, 192, -90, 17], [440, 191, -90, 17], [350, 191, -80, 17], [262, 193, -62, 17]]),
    'aorta': ('aorta', [[560, 356, -4, 24], [556, 330, -5, 25], [553, 296, -14, 24], [552, 240, -28, 22], [552, 170, -34, 22], [566, 110, -38, 22], [606, 78, -46, 21],
                        [650, 92, -60, 20], [672, 140, -78, 19], [676, 210, -104, 18.5], [666, 310, -146, 18], [630, 420, -168, 18], [580, 540, -172, 17], [540, 676, -160, 17]]),
    'aorta_1': ('aorta', [[578, 96, -42, 10], [571, 60, -40, 10], [562, 24, -36, 10]]),
    'aorta_2': ('aorta', [[610, 80, -46, 8], [611, 50, -46, 8], [610, 20, -46, 8]]),
    'aorta_3': ('aorta', [[642, 88, -56, 8.5], [650, 56, -58, 8.5], [660, 24, -60, 8.5]]),
    'lv_1': ('lungevener', [[668, 304, -36, 12], [700, 297, -36, 12], [735, 287, -32, 12], [772, 283, -28, 12]]),
    'lv_2': ('lungevener', [[668, 332, -36, 12], [700, 336, -36, 12], [735, 345, -32, 12], [772, 350, -28, 12]]),
    'lv_3': ('lungevener', [[640, 304, -84, 11], [590, 296, -112, 11], [500, 288, -124, 11], [400, 286, -124, 11], [310, 282, -108, 11], [250, 278, -92, 11]]),
    'lv_4': ('lungevener', [[640, 330, -88, 11], [590, 338, -116, 11], [500, 344, -128, 11], [400, 346, -128, 11], [310, 344, -112, 11], [250, 342, -96, 11]]),
}
KURVER = {k: kurve(v[1]) for k, v in KAR.items()}

# Kranspulsårer og hjertevener på ydersiden: ledepunkter, der trækkes ind på overfladen.
KRANS = {
    'rca': ('arterie', 4.6, [[382, 462, 0], [380, 470, -40], [392, 470, -85], [440, 452, -125], [510, 440, -135], [566, 440, -135]]),
    'pda': ('arterie', 3.8, [[512, 440, -135], [540, 500, -140], [590, 580, -120], [640, 640, -85]]),
    'marg': ('arterie', 3.4, [[384, 474, -30], [396, 540, -34], [440, 606, -40], [510, 640, -40]]),
    'cx': ('arterie', 4.2, [[728, 398, 0], [722, 402, -45], [690, 404, -100], [630, 412, -135]]),
    'om': ('arterie', 3.4, [[726, 402, -30], [742, 470, -40], [736, 560, -44], [704, 632, -36]]),
    'om2': ('arterie', 2.8, [[700, 404, -90], [716, 480, -90], [704, 570, -84], [676, 630, -70]]),
    'sinus': ('vene', 6.0, [[714, 392, -62], [676, 392, -112], [610, 402, -138], [520, 424, -142], [440, 440, -128]]),
    'v1': ('vene', 3.8, [[524, 430, -138], [556, 500, -142], [606, 580, -118], [652, 636, -80]]),
    'v2': ('vene', 3.2, [[690, 394, -100], [700, 480, -102], [686, 570, -96], [660, 628, -76]]),
}


# ── Felterne ────────────────────────────────────────────────
def ring(P, R, plus=0.0, laengde=27.0):
    """En kort cylinder gennem en klapring."""
    a = np.array(R['a'], np.float32); a = a / np.linalg.norm(a)
    q = P - np.array(R['c'], np.float32)
    h = q @ a
    rad = np.sqrt(np.maximum((q * q).sum(1) - h * h, 0))
    return np.maximum(rad - (R['r'] + plus), np.abs(h) - laengde)


def akse(P, R):
    a = np.array(R['a'], np.float32); a = a / np.linalg.norm(a)
    return (P - np.array(R['c'], np.float32)) @ a


RVOT = kurve([[470, 500, -22, 44], [470, 420, -18, 34], [474, 350, -8, 27], [481, 292, 0, 23]])
LVOT = kurve([[606, 462, -22, 38], [582, 410, -14, 30], [563, 364, -6, 25]])


def hulrum(P):
    """Afstand til hjertets hulrum: (højre side, venstre side). Bjælkeværket ligger i kamrene."""
    v = np.stack([stoej(P, 26, 3), stoej(P, 26, 4), stoej(P, 26, 5)], 1).astype(np.float32) * 7
    Q = P + v
    # højre kammer: bred halvmåne, der bøjer op i udløbet
    hk = ellipsoide(P, (470, 520, -26), (104, 60, 74), (.62, .78))
    ribber = np.abs(np.sin((Q[:, 0] * .80 - Q[:, 1] * .60) * .150 + 1.4 * np.sin(Q[:, 2] * .055)))
    dyb = trin(420, 520, P[:, 1])
    hk = hk + dyb * (6.5 * (1 - ribber) ** 2 + 1.6 * stoej(P, 11, 1))
    hk = smin(hk, roer(P, RVOT), 24)
    # højre forkammer med kamformede muskler i den frie væg
    hf = ellipsoide(P, (354, 356, -20), (90, 63, 76), (.12, 1))
    kam = np.abs(np.sin(Q[:, 1] * .17 + .8 * np.sin(Q[:, 2] * .05)))
    hf = hf + 3.4 * (1 - kam) ** 3 * trin(372, 318, P[:, 0])
    hoejre = smin(smin(hf, ring(P, TRIK), 12), hk, 12)
    # venstre kammer: slankt og kegleformet med finere bjælker mod spidsen
    vk = ellipsoide(P, (628, 508, -24), (112, 49, 60), (.34, .94))
    fine = np.abs(np.sin((Q[:, 0] * .94 - Q[:, 1] * .34) * .215 + 1.2 * np.sin(Q[:, 2] * .08)))
    vk = vk + trin(450, 560, P[:, 1]) * (4.6 * (1 - fine) ** 2 + 1.2 * stoej(P, 9, 2))
    vk = smin(vk, roer(P, LVOT), 18)
    vf = ellipsoide(P, (655, 321, -36), (66, 53, 60), (1, .06))
    venstre = smin(smin(vf, ring(P, MITR), 12), vk, 12)
    return hoejre, venstre


def hjertekrop(P):
    """Hjertets yderside uden kar: forkamre, kammermuskel og roden af de store arterier."""
    kamre = ellipsoide(P, (616, 512, -26), (166, 106, 114), (.36, .93))
    hk = ellipsoide(P, (478, 514, -28), (134, 88, 100), (.62, .78))
    ud = smin(kamre, hk, 62)
    ud = smin(ud, roer(P, RVOT, 13), 26)
    hf = ellipsoide(P, (353, 356, -22), (107, 79, 92), (.12, 1))
    vf = ellipsoide(P, (655, 321, -38), (81, 68, 76), (1, .06))
    rod = roer(P, LVOT, 14)
    ud = smin(ud, smin(hf, smin(vf, rod, 20), 18), 20)      # lille k: furen mellem forkamre og kamre står tydeligt
    # bindevævet om klapringene, så forkammer og kammer hænger sammen hele vejen rundt
    ud = smin(ud, smin(ring(P, TRIK, 13, 22), ring(P, MITR, 15, 22), 6), 16)
    return ud + 1.5 * stoej(P, 46, 7)


def karfelter(P, plus):
    """{fagord: afstand} for karrene; grene på samme kar flyder sammen."""
    ud = {}
    for navn, (ord_, _) in KAR.items():
        d = roer(P, KURVER[navn], plus)
        ud[ord_] = smin(ud[ord_], d, 7) if ord_ in ud and navn[:2] in ('la', 'ao') else (np.minimum(ud[ord_], d) if ord_ in ud else d)
    return ud


def indre(P):
    h, v = hulrum(P)
    d = np.minimum(h, v)
    k = karfelter(P, 0)
    for o in k.values():
        d = smin(d, o, 6)
    return d


def ydre(P):
    d = hjertekrop(P)
    k = karfelter(P, VAEG)
    for o in k.values():
        d = smin(d, o, 9)
    return d


# Snitfladen: z = 0 gennem hjertet. Over hjertet løfter den sig, så karrene er hele.
def snit(P):
    x, y = P[:, 0], P[:, 1]
    op = trin(240, 214, y)
    ned = trin(470, 496, y) * trin(384, 374, x)
    return 130 * np.maximum(op, ned)


def f_snit(P):
    return P[:, 2] - snit(P)


def ender(P):
    """Skærer karrene af ved deres ende: positiv uden for enden."""
    d = np.full(len(P), -STOR, np.float32)
    for navn in KAR:
        if navn in ('la_stamme',):
            continue
        K = KURVER[navn]
        e = K[-1, :3]; r = K[-1] - K[-2]; r = r[:3] / np.linalg.norm(r[:3])
        q = P - e.astype(np.float32)
        naer = (q * q).sum(1) < (K[-1, 3] * 2.2 + VAEG) ** 2
        d[naer] = np.maximum(d[naer], (q[naer] @ r.astype(np.float32)))
    return d


def i_bidder(f, P, n=30000):
    return np.concatenate(list(TRAADE.map(lambda i: f(P[i:i + n]), range(0, len(P), n)))) if len(P) else np.zeros(0, np.float32)


# ── Fra felt til flade ──────────────────────────────────────
LO, HI = np.array([222., 4., -204.]), np.array([790., 690., 76.])


def flade(f, navn):
    n = np.ceil((HI - LO) / VOXEL).astype(int) + 1
    xs, ys, zs = [LO[i] + VOXEL * np.arange(n[i]) for i in range(3)]
    A = np.empty(n, np.float32)
    Y, Z = np.meshgrid(ys, zs, indexing='ij')

    def skive(i):
        P = np.stack([np.full(Y.size, xs[i]), Y.ravel(), Z.ravel()], 1).astype(np.float32)
        A[i] = f(P).reshape(Y.shape)
    list(TRAADE.map(skive, range(len(xs))))
    A = np.clip(A, -4 * VOXEL, 4 * VOXEL)
    g = vdb.FloatGrid(4 * VOXEL)
    g.copyFromArray(A)
    pkt, tri, fir = g.convertToPolygons(isovalue=0.0, adaptivity=0.0)
    F = np.vstack([tri.reshape(-1, 3), fir[:, [0, 1, 2]], fir[:, [0, 2, 3]]]).astype(np.int64)
    V = (pkt * VOXEL + LO).astype(np.float32)
    for _ in range(2):                                   # skub punkterne helt ind på fladen
        d = i_bidder(f, V); N, L = normaler(f, V, True)
        V = V - N * np.clip(d / np.maximum(L, .3), -VOXEL, VOXEL)[:, None]
    # ens retning: normalerne peger ud af feltet
    c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    if (c * normaler(f, V)[F[:, 0]]).sum() < 0:
        F = F[:, ::-1]
    log(navn, len(V), 'punkter', len(F), 'trekanter')
    return V, F


def normaler(f, V, med_laengde=False, e=.8):
    G = np.stack([i_bidder(f, V + np.eye(3, dtype=np.float32)[k] * e) - i_bidder(f, V - np.eye(3, dtype=np.float32)[k] * e) for k in range(3)], 1)
    L = np.linalg.norm(G, axis=1)
    N = G / np.maximum(L, 1e-9)[:, None]
    return (N, L / (2 * e)) if med_laengde else N


def del_(V, F, s):
    """Del et net skarpt langs s = 0. Returnerer (s < 0, s >= 0) som to net."""
    s = np.where(np.abs(s) < 1e-4, 1e-4, s)
    neg = s[F] < 0; k = neg.sum(1)
    ind, ude = [F[k == 3]], [F[k == 0]]
    nye = []; n0 = len(V)
    kant = {}
    for antal, (ene, par) in ((1, (ind, ude)), (2, (ude, ind))):
        T = F[k == antal]; m = neg[k == antal]
        if not len(T):
            continue
        i = np.argmax(m if antal == 1 else ~m, axis=1)      # det ene hjørne, der er alene
        r = np.arange(len(T))
        a, b, c = T[r, i], T[r, (i + 1) % 3], T[r, (i + 2) % 3]

        def midt(p, q):
            nonlocal n0
            lo, hi = np.minimum(p, q), np.maximum(p, q)
            u, inv = np.unique(np.stack([lo, hi], 1), axis=0, return_inverse=True)
            inv = inv.ravel()
            t = s[u[:, 0]] / (s[u[:, 0]] - s[u[:, 1]])
            nye.append(V[u[:, 0]] + (V[u[:, 1]] - V[u[:, 0]]) * t[:, None])
            ud = n0 + inv; n0 += len(u)
            return ud
        ab, ac = midt(a, b), midt(a, c)
        ene.append(np.stack([a, ab, ac], 1))
        par.append(np.stack([ab, b, c], 1)); par.append(np.stack([ab, c, ac], 1))
    W = np.vstack([V] + nye).astype(np.float32)
    # svejs de nye punkter, der ligger samme sted
    n = np.round(W * 200).astype(np.int64)
    _, foerste, inv = np.unique(n, axis=0, return_index=True, return_inverse=True)
    inv = inv.ravel()

    def pak(dele):
        G = foerste[inv[np.vstack(dele)]]
        G = G[(G[:, 0] != G[:, 1]) & (G[:, 1] != G[:, 2]) & (G[:, 0] != G[:, 2])]
        u, i = np.unique(G, return_inverse=True)
        return W[u], i.reshape(-1, 3)
    return pak(ind), pak(ude)


def klip(net, f, behold_neg=True):
    a, b = del_(*net, i_bidder(f, net[0]))
    return a if behold_neg else b


# ── Udseende ────────────────────────────────────────────────
def skygge(V, N, f, retning, skala=1.0):
    """Hvor lukket der er om punktet (fra feltet selv): 1 = frit, 0 = i en krog."""
    o = np.zeros(len(V), np.float32); w = 1.0; tot = 0
    for h in (5, 12, 24, 42):
        h = h * skala
        d = retning * i_bidder(f, (V + N * h).astype(np.float32))
        o += w * np.clip((h - d) / h, 0, 1); tot += w; w *= .72
    return np.clip(1 - o / tot, 0, 1)


DELE = []


def gem(navn, ord_, slags, V, F, N, farve, uv=None):
    if len(F) < 4:
        log('tom del', navn); return
    DELE.append(dict(navn=navn, ord=ord_, slags=slags, V=V, F=F, N=N, farve=np.clip(farve, 0, 1), uv=uv))
    log('del', navn, len(F))


log('voxel', VOXEL)
IND = flade(indre, 'indre')
YD = flade(ydre, 'ydre')

# De indre flader: normalen peger ind i hulrummet
IND = klip(klip(IND, f_snit), ender)
YD = klip(klip(YD, f_snit), ender)

# Indre flade → hulrum og kar
ORDKAR = ['hulvener', 'lungearterie', 'aorta', 'lungevener']
RODPLAN = {   # hvor karret begynder (punkt, retning ud ad karret)
    'lungearterie': ((482, 284, 0), (.05, -1, 0)), 'aorta': ((560, 346, -4), (-.16, -1, 0)),
}


def tilhoer_kar(o, plus):
    def f(P):
        k = karfelter(P, plus)
        andre = [k[a] for a in ORDKAR if a != o]
        if plus:
            andre.append(hjertekrop(P))
        else:
            andre += list(hulrum(P))
        s = k[o] - np.minimum.reduce(andre)
        if o in RODPLAN and not plus:
            p, r = RODPLAN[o]
            q = -((P - np.array(p, np.float32)) @ np.array(r, np.float32))
            taet = np.abs(q) < 60
            s = np.where(taet & (k[o] < 12), q, s)
        return s
    return f


def faerdig_indre(navn, ord_, net):
    V, F = net
    if not len(F):
        return
    N = normaler(indre, V)
    ao = skygge(V, -N, indre, -1)
    c = .38 + .62 * ao
    gem(navn, ord_, 'indre', V, F[:, ::-1], -N, np.stack([c, c, c], 1))


rest = IND
for o in ORDKAR:
    a, rest = del_(*rest, i_bidder(tilhoer_kar(o, 0), rest[0]))
    faerdig_indre('Indre_' + o, o, a)


def side(P):
    h, v = hulrum(P)
    return h - v


H, Vs = del_(*rest, i_bidder(side, rest[0]))
a, b = del_(*H, akse(H[0], TRIK)); faerdig_indre('Hoejre_forkammer', 'hoejreForkammer', a); faerdig_indre('Hoejre_kammer', 'hoejreKammer', b)
a, b = del_(*Vs, akse(Vs[0], MITR)); faerdig_indre('Venstre_forkammer', 'venstreForkammer', a); faerdig_indre('Venstre_kammer', 'venstreKammer', b)

# Ydre flade → kar og hjertets yderside
rest = YD
for o in ORDKAR:
    a, rest = del_(*rest, i_bidder(tilhoer_kar(o, VAEG), rest[0]))
    V, F = a
    N = normaler(ydre, V)
    c = .42 + .58 * skygge(V, N, ydre, 1) + .035 * stoej(V, 14, 8)
    gem('Ydre_' + o, o, 'ydre', V, F, N, np.stack([c, c, c], 1))


def lin(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


# hjertets yderside: rød muskel med gult fedt i furerne og langs kranspulsårerne
V, F = rest
N = normaler(ydre, V)
ao = skygge(V, N, ydre, 1)


def paa_overfladen(pkt, r):
    K = kurve([p + [r] for p in pkt], 10)
    Q = K[:, :3].astype(np.float32)
    for _ in range(14):
        d = ydre(Q); G, L = normaler(ydre, Q, True)
        Q = Q - G * np.clip(d / np.maximum(L, .4), -14, 14)[:, None]
    K = K.copy(); K[:, :3] = Q + normaler(ydre, Q) * r * .25
    K[:, 3] = r * np.linspace(1, .55, len(K))
    return K


KRANSK = {k: (slags, paa_overfladen(p, r)) for k, (slags, r, p) in KRANS.items()}
fedt = np.zeros(len(V), np.float32)
for slags, K in KRANSK.values():
    fedt = np.maximum(fedt, trin(17, 3, roer(V, K)))
fure = trin(24, 4, np.abs(ellipsoide(V, (353, 356, -22), (107, 79, 92), (.12, 1)))) * trin(400, 440, V[:, 1]) * .8
bas = trin(300, 250, V[:, 1]) * .35
fedt = np.clip(np.maximum(np.maximum(fedt, fure), bas) + .30 * stoej(V, 18, 9) - .12, 0, 1)
fibre = .5 + .5 * np.sin((V[:, 0] * .8 + V[:, 1] * .5) * .55 + 3 * stoej(V, 30, 10))
mus = lin('#A23A31') * (1 - .13 * fibre[:, None]) + lin('#C4574A') * .16 * (stoej(V, 40, 11)[:, None])
f = mus * (1 - fedt[:, None]) + lin('#DDB06E') * .92 * fedt[:, None]
gem('Hjertevaeg_yderside', '', 'muskel', V, F, N, f * (.40 + .60 * ao)[:, None])

# kranspulsårer og vener som rør
for navn, (slags, K) in KRANSK.items():
    R = 10; c = K[:, :3]; t = np.gradient(c, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]
    n = normaler(ydre, c.astype(np.float32)); n -= (n * t).sum(1)[:, None] * t; n /= np.linalg.norm(n, axis=1)[:, None]
    b = np.cross(t, n); v = np.linspace(0, 2 * np.pi, R, endpoint=False)
    NN = np.cos(v)[None, :, None] * n[:, None] + np.sin(v)[None, :, None] * b[:, None]
    VV = (c[:, None] + NN * K[:, 3][:, None, None]).reshape(-1, 3); NN = NN.reshape(-1, 3)
    F = []
    for i in range(len(c) - 1):
        for j in range(R):
            p, q = i * R + j, i * R + (j + 1) % R
            F += [[p, q, p + R], [q, q + R, p + R]]
    F = np.array(F)
    g = np.cross(VV[F[:, 1]] - VV[F[:, 0]], VV[F[:, 2]] - VV[F[:, 0]])
    if (g * NN[F[:, 0]]).sum() < 0: F = F[:, ::-1]
    net = klip((VV.astype(np.float32), F), f_snit)
    # normalen fra nærmeste punkt på kurven
    d2 = ((net[0][:, None] - c[None]) ** 2).sum(2); i = d2.argmin(1)
    M = net[0] - c[i]; M /= np.maximum(np.linalg.norm(M, axis=1), 1e-6)[:, None]
    gem('Krans_' + navn, '', 'krans_' + slags, net[0], net[1], M, np.ones((len(net[0]), 3)))

# ── Snitfladen ──────────────────────────────────────────────
# Et trekantnet i figurplanen, løftet op på snitfladen og klippet til væggen
# (inden for det ydre felt, uden for det indre). Samme felter som fladerne, så kanterne mødes.
h = VOXEL * 1.15
xs = np.arange(LO[0], HI[0], h); ys = np.arange(150, 690, h)
X, Y = np.meshgrid(xs, ys, indexing='ij'); X = X + (np.arange(len(ys)) % 2) * h / 2
P = np.stack([X.ravel(), Y.ravel(), np.zeros(X.size)], 1).astype(np.float32)
P[:, 2] = snit(P)
nx, ny = X.shape; I = np.arange(nx * ny).reshape(nx, ny)
a, b, c, d = I[:-1, :-1].ravel(), I[1:, :-1].ravel(), I[1:, 1:].ravel(), I[:-1, 1:].ravel()
lige = (np.tile(np.arange(ny - 1), nx - 1) % 2) == 0
F = np.vstack([np.where(lige[:, None], np.stack([a, b, d], 1), np.stack([a, b, c], 1)),
               np.where(lige[:, None], np.stack([b, c, d], 1), np.stack([a, c, d], 1))])
groft = i_bidder(ydre, P)
F = F[(np.abs(groft[F]) < 60).any(1) | (groft[F] < 0).any(1)]
u, i = np.unique(F, return_inverse=True)
CAP = (P[u], i.reshape(-1, 3))


def paa_snit(f):
    def g(P):
        Q = P.copy(); Q[:, 2] = snit(P); return f(Q)
    return g


CAP = klip(klip(CAP, paa_snit(ydre)), paa_snit(indre), False)
CAP[0][:, 2] = snit(CAP[0])
log('snit', len(CAP[1]))

# skillevæggen: muskelen mellem de to kamre, målt på forskellen mellem hulrummene
SKIL_TOP, SKIL_BUND = (536, 372), (590, 622)


def f_skille(P):
    h, v = hulrum(P)
    mellem = np.maximum(h, v) - 50                                   # tæt på begge hulrum
    y = P[:, 1] - SKIL_TOP[1] + .15 * (P[:, 0] - SKIL_TOP[0])
    bund = (P[:, 1] - SKIL_BUND[1]) * .92 - (P[:, 0] - SKIL_BUND[0]) * .40
    yder = hjertekrop(P) + 14
    return np.maximum.reduce([mellem, -y, bund, yder])


def snitnormal(V):
    e = .5
    gx = (snit(V + [e, 0, 0]) - snit(V - [e, 0, 0])) / (2 * e); gy = (snit(V + [0, e, 0]) - snit(V - [0, e, 0])) / (2 * e)
    N = np.stack([-gx, -gy, np.ones(len(V))], 1); return N / np.linalg.norm(N, axis=1)[:, None]


UVLO, UVHI = np.array([250., 150.]), np.array([770., 690.])


def gem_snit(navn, ord_, net):
    V, F = net
    N = snitnormal(V)
    g = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    if (g * N[F[:, 0]]).sum() < 0: F = F[:, ::-1]
    uv = (V[:, :2] - UVLO) / (UVHI - UVLO); uv[:, 1] = 1 - uv[:, 1]
    gem(navn, ord_, 'snit', V, F, N, np.ones((len(V), 3)), uv)


a, b = del_(*CAP, i_bidder(f_skille, CAP[0]))
gem_snit('Skillevaeg_snit', 'skillevaeg', a)
gem_snit('Hjertevaeg_snit', '', b)

# snitfladens tekstur: muskelfibre, lys hinde ved hulrummet, fedt under ydersiden
S = 2.4
tb, th = [int(v) for v in ((UVHI - UVLO) * S)]
X, Y = np.meshgrid(UVLO[0] + (np.arange(tb) + .5) / S, UVHI[1] - (np.arange(th) + .5) / S, indexing='xy')
P = np.stack([X.ravel(), Y.ravel(), np.zeros(X.size)], 1).astype(np.float32); P[:, 2] = snit(P)
dy_ = -i_bidder(ydre, P); dind = i_bidder(indre, P)
hv = [i_bidder(lambda Q, k=k: hulrum(Q)[k], P) for k in (0, 1)]
krop = -i_bidder(hjertekrop, P)
# fibrene løber rundt om kammeret: støj, der er strakt langs væggen
def fibre2(cx, cy, d, fro):
    v = np.arctan2(P[:, 1] - cy, P[:, 0] - cx)
    q = np.stack([d * .62 + 2 * stoej(P, 30, 20), np.cos(v) * 7, np.sin(v) * 7], 1).astype(np.float32)
    return .6 * stoej(q, 1.5, fro) + .4 * stoej(q * [2.2, 1.7, 1.7], 1.5, fro + 1)
w = trin(-14, 14, hv[0] - hv[1])
fib = np.clip(1.25 * (fibre2(628, 508, hv[1], 21) * w + fibre2(470, 500, hv[0], 23) * (1 - w)), -1, 1)
grund = lin('#A8443B')[None] * (1 + .34 * fib + .16 * stoej(P, 36, 25))[:, None]
moerk = trin(.25, .8, fib)[:, None]
grund = grund * (1 - .18 * moerk) + lin('#D28A78') * .16 * trin(.25, .8, -fib)[:, None]
hinde = trin(3.4, .6, dind)[:, None]
grund = grund * (1 - .75 * hinde) + lin('#DE9C8A') * .75 * hinde
# fedtet er tykt i furen mellem forkamre og kamre og ellers kun en tynd stribe
afur = np.minimum(np.abs(akse(P, TRIK) + 6), np.abs(akse(P, MITR) + 6)); tyk = 2.2 + 5.5 * trin(40, 6, afur)
fedtlag = trin(tyk + 1.6, tyk - 1.0, dy_ + 2.0 * stoej(P, 13, 26))[:, None]
grund = grund * (1 - fedtlag) + (lin('#DDB06A') * (1 + .10 * stoej(P, 5, 27))[:, None]) * fedtlag
# karvæggen, hvor aorta og lungearterien er skåret op: lys og sej
kv = np.minimum.reduce(list(karfelter(P, VAEG + 1).values()))
karvaeg = (trin(1.5, -1.5, kv) * trin(5, -3, krop - 26))[:, None]
grund = grund * (1 - .8 * karvaeg) + lin('#E9BDA9') * .8 * karvaeg
# klapringene er bindevæv
for R in (TRIK, MITR):
    fib_r = (trin(12, 3, np.abs(akse(P, R))) * trin(15, 4, np.abs(ring(P, R, 0, 60))))[:, None]
    grund = grund * (1 - .7 * fib_r) + lin('#EBCDB2') * .7 * fib_r
sr = np.clip(grund, 0, 1); sr = np.where(sr <= .0031308, sr * 12.92, 1.055 * sr ** (1 / 2.4) - .055)
bil = bpy.data.images.new('Hjerte_Snit', tb, th, alpha=False)
bil.colorspace_settings.name = 'sRGB'
bil.pixels.foreach_set(np.hstack([sr, np.ones((len(sr), 1))]).astype(np.float32).ravel())
bil.filepath_raw = os.path.join(UD, 'hjerte-snit.png'); bil.file_format = 'PNG'; bil.save(); bil.pack()
log('tekstur', tb, th)

# ── Karrenes ender: ringen mellem yder- og inderside ────────
for navn, (ord_, _) in KAR.items():
    if navn == 'la_stamme':
        continue
    K = KURVER[navn]; e = K[-1, :3]; r = K[-1, :3] - K[-2, :3]; r /= np.linalg.norm(r)
    u = np.cross(r, [0, 0, 1.]); u /= np.linalg.norm(u); w = np.cross(r, u); n = 40
    v = np.linspace(0, 2 * np.pi, n, endpoint=False)
    cirk = np.cos(v)[:, None] * u + np.sin(v)[:, None] * w
    VV = np.vstack([e + cirk * (K[-1, 3] - .4), e + cirk * (K[-1, 3] + VAEG + .3)]).astype(np.float32)
    F = np.array([t for j in range(n) for t in ([j, n + j, (j + 1) % n], [(j + 1) % n, n + j, n + (j + 1) % n])])
    g = np.cross(VV[F[0][1]] - VV[F[0][0]], VV[F[0][2]] - VV[F[0][0]])
    if g @ r < 0: F = F[:, ::-1]
    gem('Ende_' + navn, ord_, 'ende', VV, F, np.tile(r, (2 * n, 1)), np.ones((2 * n, 3)))

# ── Til Blender og ud ───────────────────────────────────────
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
sam = bpy.data.collections.new('Hjerte'); bpy.context.scene.collection.children.link(sam)
MAT = {}


def materiale(slags):
    if slags in MAT:
        return MAT[slags]
    m = bpy.data.materials.new('H_' + slags); m.use_nodes = True
    nt = m.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); bs.inputs['Roughness'].default_value = .45
    m.use_backface_culling = False
    if slags == 'snit':
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bil; nt.links.new(t.outputs['Color'], bs.inputs['Base Color'])
    else:
        t = nt.nodes.new('ShaderNodeVertexColor'); t.layer_name = 'Farve'; nt.links.new(t.outputs['Color'], bs.inputs['Base Color'])
    MAT[slags] = m
    return m


def til_blender(V):   # figur → Blender (x, y ind i billedet, z op)
    return np.stack([(V[:, 0] - 500) / 100, -V[:, 2] / 100, (340 - V[:, 1]) / 100], 1)


antal = 0
for d in DELE:
    me = bpy.data.meshes.new(d['navn'])
    # spejlingen (y nedad → op) vender trekanterne; byt to hjørner
    F = d['F'][:, ::-1]
    me.from_pydata(til_blender(d['V']).tolist(), [], F.tolist())
    N = np.stack([d['N'][:, 0], -d['N'][:, 2], -d['N'][:, 1]], 1)
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    me.normals_split_custom_set_from_vertices(N.tolist())
    if d['slags'] != 'snit':
        f = me.color_attributes.new('Farve', 'FLOAT_COLOR', 'POINT')
        f.data.foreach_set('color', np.hstack([d['farve'], np.ones((len(d['farve']), 1))]).astype(np.float32).ravel())
    if d['uv'] is not None:
        uv = me.uv_layers.new(name='UV'); li = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li)
        uv.data.foreach_set('uv', d['uv'][li].astype(np.float32).ravel())
    me.materials.append(materiale(d['slags']))
    o = bpy.data.objects.new(d['navn'], me); o['ord'] = d['ord']; o['slags'] = d['slags']; sam.objects.link(o)
    antal += len(F)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(UD, 'Hjerte.blend'))
bpy.ops.object.select_all(action='SELECT')
fil = os.path.join(UD, 'hjerte-raa.glb')
bpy.ops.export_scene.gltf(filepath=fil, export_format='GLB', use_selection=True, export_extras=True, export_yup=True,
                          export_materials='EXPORT', export_image_format='JPEG', export_image_quality=86, export_cameras=False, export_lights=False)
log('FÆRDIG', antal, 'trekanter', os.path.getsize(fil) // 1024, 'kB')
