"""Bygger den anden udgave af fordøjelsesmodellen ud fra BodyParts3D.

Brug:  python3 byg.py <sti til anatomy-studio> <ud-mappe>
Skriver <ud-mappe>/raa.glb og <ud-mappe>/forloeb.json. Se ../LÆS-MIG.md.

Koordinater som i ../../fordoejelse: 1 enhed = 1 cm, nul ca. ved navlen,
+x er personens venstre side, +y opad, +z fortil.
"""
import gzip, heapq, json, struct, sys
from pathlib import Path
import numpy as np

kilde, ud = Path(sys.argv[1]) / 'public' / 'models', Path(sys.argv[2])
atlas = json.loads((kilde / 'atlas.json').read_text())
DELE = {p['id']: p for p in atlas['parts']}
NAVL = 100.0                       # cm fra BodyParts3D's nulpunkt (gulvet) til navlen
_blokke = {}


def net(pid):
    """Læs et mesh: (punkter i cm, normaler, trekanter)."""
    p = DELE[pid]
    c = p['chunk']
    if c not in _blokke:
        _blokke[c] = gzip.decompress((kilde / Path(atlas['chunks'][c]['gzip']).name).read_bytes())
    b, n = _blokke[c], p['vertexCount']
    P = np.frombuffer(b, '<f4', n * 3, p['positions']).reshape(-1, 3) * 100.0 - [0, NAVL, 0]
    N = np.frombuffer(b, '<i2', n * 3, p['normals']).reshape(-1, 3) / 32767.0
    I = np.frombuffer(b, '<u4', p['indexCount'], p['indices']).reshape(-1, 3)
    return P.astype(np.float64), N.astype(np.float64), I.astype(np.int64)


def saml(ids):
    Ps, Ns, Is, k = [], [], [], 0
    for i in ids:
        P, N, I = net(i)
        Ps.append(P); Ns.append(N); Is.append(I + k); k += len(P)
    return np.vstack(Ps), np.vstack(Ns), np.vstack(Is)


def normaler(P, I):
    N = np.zeros_like(P)
    f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
    for k in range(3):
        np.add.at(N, I[:, k], f)
    return N / np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]


def med_navn(navn):
    return [p['id'] for p in atlas['parts'] if p['name'] == navn]


def alle(*navne):
    r = []
    for n in navne:
        f = med_navn(n)
        assert f, n
        r += f
    return r


# ---------------------------------------------------------------- hvad hører til hvad
TAENDER = [p['id'] for p in atlas['parts'] if p['name'].endswith(' tooth')]
TYNDTARM = [p['id'] for p in atlas['parts']
            if p['name'].split(' part of ')[-1] in ('jejunum', 'ileum') and ' part of ' in p['name']]
LEVER = [p['id'] for p in atlas['parts']
         if (p['name'].startswith('Hepatovenous segment') or p['name'] == 'Caudate lobe of liver')]

# nodenavn: (del, vist navn, farve (lineær RGB), mesh-id'er)
TUNGE_F, GANE_F = (0.55, 0.08, 0.10), (0.69, 0.23, 0.25)
SPYT_F, SVAELG_F, SNOER_F = (0.77, 0.46, 0.25), (0.57, 0.18, 0.15), (0.39, 0.07, 0.05)
BRUSK_F, LUFT_F = (0.65, 0.67, 0.58), (0.76, 0.62, 0.54)
NET = {
    'Tunge': ('tunge', None, TUNGE_F, alle('Tongue')),
    'Taender': ('taender', None, (0.90, 0.84, 0.69), TAENDER),
    'Gane': ('gane', None, GANE_F, alle('Left palatine bone', 'Right palatine bone')),
    'Gummer': ('gane', None, GANE_F, alle('Gingiva of upper jaw', 'Gingiva of lower jaw')),
    'Bloed_gane': ('gane', None, GANE_F, alle('Uvular muscle', 'Left levator veli palatini', 'Right levator veli palatini',
                                              'Left tensor veli palatini', 'Right tensor veli palatini')),
    'Underkaebespytkirtel': ('spytkirtel', 'Underkæbespytkirtel', SPYT_F,
                             alle('Left submandibular gland', 'Right submandibular gland')),
    'Undertungespytkirtel': ('spytkirtel', 'Undertungespytkirtel', SPYT_F,
                             alle('Left sublingual gland', 'Right sublingual gland')),
    'Svaelgsnoerer': ('svaelg', 'Svælgsnører', SNOER_F, alle(*[f'{s} {n} pharyngeal constrictor'
                      for s in ('Left', 'Right') for n in ('superior', 'middle', 'inferior')], 'Pharyngeal raphe')),
    'Svaelgloeftere': ('svaelg', 'Svælgets længdemuskler', SVAELG_F, alle(*[f'{s} {n}'
                       for s in ('Left', 'Right') for n in ('palatopharyngeus', 'salpingopharyngeus', 'stylopharyngeus')])),
    'Spiseroer': ('spiseroer', None, (0.55, 0.16, 0.12), alle('Esophagus')),
    'Mavesaek': ('mavesaek', None, (0.69, 0.23, 0.19), alle('Stomach')),
    'Tolvfingertarm': ('tolvfingertarm', None, (0.72, 0.32, 0.20), alle('Duodenum')),
    'Tyndtarm': ('tyndtarm', None, (0.77, 0.28, 0.21), TYNDTARM),
    'Tyktarm': ('tyktarm', None, (0.62, 0.35, 0.21), alle('Ascending colon', 'Transverse colon', 'Descending colon',
                'Ileocecal junction', 'Taenia libera', 'Taenia mesocolica', 'Taenia omentalis')),
    'Blindtarmsvedhaeng': ('vedhaeng', None, (0.58, 0.30, 0.19), alle('Appendix')),
    'Endetarm': ('endetarm', None, (0.49, 0.18, 0.14), alle('Rectum', 'External anal sphincter')),
    'Lever': ('lever', None, (0.20, 0.02, 0.02), LEVER),
    'Galdeblaere': ('galdeblaere', None, (0.11, 0.27, 0.05), alle('Gallbladder')),
    'Galdegange': ('galdegang', None, (0.18, 0.35, 0.05),
                   alle('Common hepatic duct', 'Cystic duct', 'Left hepatic duct', 'Right hepatic duct')),
    'Bugspytkirtel': ('bugspytkirtel', None, (0.81, 0.54, 0.20), alle('Parenchyma of pancreas')),
    'Strubelaag': ('strubelaag', None, (0.72, 0.35, 0.30), alle('Epiglottis')),
    'Skjoldbrusk': ('luftvej', 'Skjoldbrusk (adamsæblet)', BRUSK_F, alle('Thyroid cartilage')),
    'Ringbrusk': ('luftvej', 'Ringbrusk', BRUSK_F, med_navn('Cricoid cartilage')[:1]),
    'Tudbrusk': ('luftvej', 'Tudbrusk', BRUSK_F, alle('Left arytenoid cartilage', 'Right arytenoid cartilage')),
    'Tungeben': ('luftvej', 'Tungeben', (0.85, 0.76, 0.56), med_navn('Hyoid bone')[:1]),
    'Luftroer': ('luftvej', 'Luftrør og bronkier', LUFT_F,
                 alle('Trachea', 'Left main bronchus', 'Right main bronchus proper')),
    'Krop': ('krop', None, (0.81, 0.58, 0.43), alle('Skin')),
}

def klip(poly, akse, grænse, over):
    """Den del af en mangekant, der ligger over (eller under) en plan."""
    r = []
    for a, b in zip(poly, poly[1:] + poly[:1]):
        da, db = ((v[akse] - grænse) * (1 if over else -1) for v in (a, b))
        if da >= 0:
            r.append(a)
        if (da >= 0) != (db >= 0):
            r.append(a + (b - a) * (da / (da - db)))
    return r


def beskær(P, N, I):
    V = np.hstack([P, N])
    nye = []
    for t in I:
        hel = [V[i] for i in t]
        under = klip(klip(klip(klip(hel, 1, 40, False), 1, -17, True), 0, 19.5, False), 0, -19.5, True)
        for poly in (klip(hel, 1, 40, True), under):
            for k in range(1, len(poly) - 1):
                nye += [poly[0], poly[k], poly[k + 1]]
    U, om = np.unique(np.round(np.array(nye), 4), axis=0, return_inverse=True)
    return U[:, :3], U[:, 3:], om.ravel().reshape(-1, 3)


meshes = []
for navn, (dl, vist, farve, ids) in NET.items():
    P, N, I = saml(ids)
    if dl == 'krop':               # kun hoved og krop: skær benene, armene og kønsdelene væk
        P, N, I = beskær(P, N, I)
    meshes.append(dict(navn=navn, dl=dl, vist=vist, farve=farve, P=P, N=N, I=I))

# Ørespytkirtlen findes ikke i BodyParts3D: lånt fra smbi's egen Blender-model
for navn, o in json.loads((Path(__file__).parent / 'oerespytkirtel.json').read_text()).items():
    P, I = np.array(o['pos']).reshape(-1, 3), np.array(o['tris']).reshape(-1, 3)
    gang = navn.startswith('Spytgang')
    meshes.append(dict(navn=navn, dl='spytkirtel', vist=o['navn'] or 'Ørespytkirtel',
                       farve=(0.81, 0.62, 0.38) if gang else SPYT_F, P=P, N=normaler(P, I), I=I))

# ---------------------------------------------------------------- synkning (formnøglen «synk»)
for m in meshes:
    P = m['P']
    if m['navn'] == 'Strubelaag':  # vipper bagover og ned om sin nederste kant
        nede = P[P[:, 1] < P[:, 1].min() + 0.4].mean(0)
        a = np.radians(-95)
        R = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
        m['synk'] = (P - nede) @ R.T + nede - P
    if m['navn'] == 'Bloed_gane':  # de nederste dele løftes op mod svælgets bagvæg
        v = np.clip((P[:, 1].max() - P[:, 1]) / np.ptp(P[:, 1]), 0, 1)
        m['synk'] = v[:, None] * np.array([0, 0.8, -0.7])


# ---------------------------------------------------------------- madens vej
def midtlinje(ids, fra, til, trin=1.2):
    """Midtlinjen gennem et rør: afstand målt langs overfladen fra punktet «fra»,
    delt i bånd; hvert bånds midtpunkt er et punkt på linjen."""
    P, _, I = saml(ids)
    _, nr = np.unique(np.round(P, 3), axis=0, return_inverse=True)
    nr = nr.ravel()
    Q = np.zeros((nr.max() + 1, 3)); Q[nr] = P
    naboer = [set() for _ in Q]
    for t in nr[I]:
        for a, b in ((0, 1), (1, 2), (2, 0)):
            naboer[t[a]].add(t[b]); naboer[t[b]].add(t[a])
    start, slut = (int(np.argmin(np.linalg.norm(Q - p, axis=1))) for p in (fra, til))
    d = np.full(len(Q), np.inf); d[start] = 0
    kø = [(0.0, start)]
    while kø:
        x, i = heapq.heappop(kø)
        if x > d[i]:
            continue
        for j in naboer[i]:
            y = x + np.linalg.norm(Q[i] - Q[j])
            if y < d[j]:
                d[j] = y
                heapq.heappush(kø, (y, j))
    assert np.isfinite(d[slut]), 'røret hænger ikke sammen'
    n = max(3, int(d[slut] / trin))
    kanter = np.linspace(0, d[slut], n + 1)
    pkt = []
    for a, b in zip(kanter[:-1], kanter[1:]):
        v = Q[(d >= a) & (d <= b)]
        if len(v):
            pkt.append((v.min(0) + v.max(0)) / 2)
    return pkt


def tyndtarmens_vej(start):
    """Kæd tyndtarmens stykker sammen: næste stykke er det, der rører det forrige."""
    pkt = {i: net(i)[0] for i in TYNDTARM}
    rest = set(TYNDTARM)
    nu = min(rest, key=lambda i: np.linalg.norm(pkt[i] - start, axis=1).min())
    vej = [np.array(start)]
    while True:
        rest.discard(nu)
        if not rest:
            vej.append(pkt[nu].mean(0))
            return vej

        def afstand(j):
            d = np.linalg.norm(pkt[nu][:, None] - pkt[j][None], axis=2)
            return np.sort(d.min(1))[:6].mean()
        gruppe = lambda i: (0 if 'jejunum' in DELE[i]['name'] else 1,
                            ['Proximal', 'Middle', 'Distal'].index(DELE[i]['name'].split()[0]))
        næste_gruppe = min(gruppe(j) for j in rest)
        nxt = min((j for j in rest if gruppe(j) == næste_gruppe), key=afstand)
        d = np.linalg.norm(pkt[nu][:, None] - pkt[nxt][None], axis=2).min(1)
        vej += [pkt[nu].mean(0), pkt[nu][d <= np.sort(d)[min(7, len(d) - 1)]].mean(0)]
        nu = nxt


def glat(pkt, pr=6, runder=2):
    """Udjævn punkterne og lav en tæt Catmull-Rom-kurve."""
    p = [np.array(x, float) for x in pkt]
    for _ in range(runder):
        p = [p[0]] + [(p[i - 1] + 2 * p[i] + p[i + 1]) / 4 for i in range(1, len(p) - 1)] + [p[-1]]
    p = [p[0]] + p + [p[-1]]
    r = []
    for i in range(1, len(p) - 2):
        a, b, c, e = p[i - 1:i + 3]
        for t in np.linspace(0, 1, pr, endpoint=False):
            r.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3))
    r.append(p[-2])
    return r


oes = midtlinje(alle('Esophagus'), (0, 47, -1), (3, 19, 1), 2.0)
# mavesækken er en sæk, ikke et jævnt rør: punkterne er sat i hånden ud fra netten
mave = [oes[-1], (3.2, 20.0, 2.6), (5.8, 19.4, 3.4), (7.2, 17.6, 3.8), (6.4, 15.6, 4.8), (4.0, 14.4, 5.6),
        (1.0, 14.2, 5.8), (-2.2, 14.3, 5.0)]
duo = midtlinje(alle('Duodenum'), mave[-1], (3, 11, 1), 1.8)
tynd = tyndtarmens_vej(duo[-1])
colon_op = midtlinje(alle('Ascending colon'), (-6.5, -3, 2.5), (-12, 14, 2), 2.5)
colon_tv = midtlinje(alle('Transverse colon'), colon_op[-1], (9, 14, 2), 2.5)
colon_ned = midtlinje(alle('Descending colon'), colon_tv[-1], (-1.5, -8, -3), 2.5)
rektum = midtlinje(alle('Rectum'), (0.4, -4.8, -5), (0.5, -15.5, -6), 1.5)

mund = [(0, 53.6, 8.0), (0, 53.9, 6.0), (0, 54.6, 4.0), (0, 54.4, 2.0), (0, 53.6, 0.4)]
svaelg = [mund[-1], (0, 52.0, -0.4), (0, 50.2, -1.0), (0, 48.6, -1.1), tuple(oes[0])]
forløb = [('mund', mund), ('svaelg', svaelg), ('spiseroer', oes), ('mavesaek', mave), ('tolvfingertarm', duo),
          ('tyndtarm', tynd), ('tyktarm', [tynd[-1], (-6.5, -2.5, 2.5)] + colon_op + colon_tv + colon_ned + [rektum[0]]),
          ('endetarm', rektum + [(0.3, -17, -7.5)])]
ud.mkdir(parents=True, exist_ok=True)
(ud / 'forloeb.json').write_text(json.dumps({'dele': [
    {'del': d, 'punkter': [[round(float(v), 2) for v in p] for p in glat(pk)]} for d, pk in forløb]}))

# ---------------------------------------------------------------- skriv GLB
G = {'asset': {'version': '2.0', 'generator': 'smbi byg.py',
               'copyright': 'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International'},
     'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'materials': [], 'accessors': [], 'bufferViews': []}
blob = bytearray()


def tilgang(a, typ, mål, grænser=False):
    komp = 5125 if a.dtype == np.uint32 else 5126
    G['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': a.nbytes, 'target': mål})
    blob.extend(a.tobytes())
    r = {'bufferView': len(G['bufferViews']) - 1, 'componentType': komp,
         'count': a.size if typ == 'SCALAR' else len(a), 'type': typ}
    if grænser:
        r['min'], r['max'] = a.min(0).tolist(), a.max(0).tolist()
    G['accessors'].append(r)
    return len(G['accessors']) - 1


for m in meshes:
    pr = {'attributes': {'POSITION': tilgang(m['P'].astype('<f4'), 'VEC3', 34962, True),
                         'NORMAL': tilgang(m['N'].astype('<f4'), 'VEC3', 34962)},
          'indices': tilgang(m['I'].ravel().astype(np.uint32), 'SCALAR', 34963), 'material': len(G['materials'])}
    mesh = {'name': m['navn'], 'primitives': [pr]}
    if 'synk' in m:
        pr['targets'] = [{'POSITION': tilgang(m['synk'].astype('<f4'), 'VEC3', 34962, True)}]
        mesh['weights'] = [0]
        mesh['extras'] = {'targetNames': ['synk']}
    mat = {'name': m['navn'], 'pbrMetallicRoughness': {'baseColorFactor': [*m['farve'], 1],
                                                       'metallicFactor': 0, 'roughnessFactor': 0.6}}
    if m['dl'] == 'krop':
        mat['pbrMetallicRoughness']['baseColorFactor'][3] = 0.14
        mat['alphaMode'] = 'BLEND'
    G['materials'].append(mat)
    ekstra = {'del': m['dl']}
    if m['vist']:
        ekstra['navn'] = m['vist']
    G['meshes'].append(mesh)
    G['scenes'][0]['nodes'].append(len(G['nodes']))
    G['nodes'].append({'name': m['navn'], 'mesh': len(G['meshes']) - 1, 'extras': ekstra})
G['buffers'] = [{'byteLength': len(blob)}]
j = json.dumps(G, separators=(',', ':')).encode()
j += b' ' * (-len(j) % 4)
blob += b'\0' * (-len(blob) % 4)
(ud / 'raa.glb').write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob))
                             + struct.pack('<I4s', len(j), b'JSON') + j
                             + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob))
print(len(meshes), 'dele,', sum(len(m['I']) for m in meshes), 'trekanter')
