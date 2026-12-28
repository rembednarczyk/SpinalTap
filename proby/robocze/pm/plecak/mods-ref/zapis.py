"""Odczyt pliku VRM 0.x do tablic, cięcie płaszczyznami, dołożenie modyfikacji i zapis; do tego GLB samej modyfikacji po 24 B na wierzchołek."""
import copy
import io
import json
import struct

import numpy as np
from PIL import Image

TYP = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
SZER = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
POLA = {'P': 'POSITION', 'N': 'NORMAL', 'U': 'TEXCOORD_0', 'J': 'JOINTS_0', 'W': 'WEIGHTS_0'}


PROBNIK = dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)


def spakuj(tree, blob):
    text = json.dumps(tree, ensure_ascii=False, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    blob = bytes(blob) + b'\0' * (-len(blob) % 4)
    return struct.pack('<III', 0x46546C67, 2, 28 + len(text) + len(blob)) + struct.pack('<II', len(text), 0x4E4F534A) + text + struct.pack('<II', len(blob), 0x004E4942) + blob


class Osoba:
    """Plik postaci: `prym` to lista {mat, skora, P, N, U, J, W, T}; J to numery kości w `kosci`."""

    def __init__(self, sciezka):
        b = open(sciezka, 'rb').read()
        n, = struct.unpack_from('<I', b, 12)
        self.J, self.bin = json.loads(b[20:20 + n]), b[28 + n:]
        g = self.J
        self.nazwy = [k.get('name', '') for k in g['nodes']]
        self.rodzic = {c: i for i, k in enumerate(g['nodes']) for c in k.get('children', [])}
        self.poz = {self.nazwy[i]: self._swiat(i) for i in range(len(g['nodes'])) if self.nazwy[i].startswith('J_')}
        self.obrazy = [self._widok(i['bufferView']) for i in g['images']]
        self.prym, bufor = [], {}
        for im, m in enumerate(g['meshes']):
            skin = next(k['skin'] for k in g['nodes'] if k.get('mesh') == im)
            for iq, q in enumerate(m['primitives']):
                at = q['attributes']
                klucz = tuple(sorted(at.items()))
                if klucz not in bufor:
                    bufor[klucz] = {k: self.tablica(at[v]) for k, v in POLA.items()}
                self.prym.append(dict(bufor[klucz], T=self.tablica(q['indices']).reshape(-1, 3).astype(int), mat=g['materials'][q['material']]['name'], imat=q['material'], skora=skin, gdzie=(im, iq), zmiana=False))

    def _swiat(self, i):
        v = np.zeros(3)
        while i is not None:
            v = v + self.J['nodes'][i].get('translation', [0, 0, 0])
            i = self.rodzic.get(i)
        return v

    def _widok(self, i):
        v = self.J['bufferViews'][i]
        o = v.get('byteOffset', 0)
        return self.bin[o:o + v['byteLength']]

    def tablica(self, i):
        a = self.J['accessors'][i]
        k, dt = SZER[a['type']], np.dtype(TYP[a['componentType']])
        if 'bufferView' not in a:
            return np.zeros((a['count'], k), dt)
        v = self.J['bufferViews'][a['bufferView']]
        o, s = v.get('byteOffset', 0) + a.get('byteOffset', 0), v.get('byteStride', 0) or dt.itemsize * k
        r = np.frombuffer(self.bin, np.uint8)[o + np.arange(a['count'])[:, None] * s + np.arange(dt.itemsize * k)]
        return np.frombuffer(r.tobytes(), dt).reshape(-1, k)

    def kosci(self, skora):
        return [self.nazwy[j] for j in self.J['skins'][skora]['joints']]

    def odwrotne(self, skora):
        return self.tablica(self.J['skins'][skora]['inverseBindMatrices']).reshape(-1, 4, 4).astype(float)

    def obraz(self, imat):
        t = self.J['materials'][imat]['pbrMetallicRoughness'].get('baseColorTexture')
        i = self.J['textures'][t['index']]['source'] if t else None
        return i, (Image.open(io.BytesIO(self.obrazy[i])).convert('RGBA') if t else Image.new('RGBA', (2, 2), (255,) * 4))

    def ustaw_obraz(self, i, im):
        b = io.BytesIO()
        im.save(b, 'PNG')
        self.obrazy[i] = b.getvalue()

    def karnacja(self, k):
        """Przemnaża tekstury skóry (twarz i ciało) przez kolor `k` (trzy liczby 0-1)."""
        zrobione = set()
        for q in self.prym:
            if '_SKIN' in q['mat']:
                i, im = self.obraz(q['imat'])
                if i not in zrobione:
                    zrobione.add(i)
                    a = np.asarray(im).astype(float)
                    a[..., :3] *= np.asarray(k)
                    self.ustaw_obraz(i, Image.fromarray(a.round().astype(np.uint8)))

    def tnij(self, ktore, plaszczyzny, gdzie=None):
        """Usuwa z prymitywów `ktore(nazwa materiału)` część wspólną półprzestrzeni n·x < d; brzeg jest przecięty dokładnie, bez ząbków.
        `gdzie(środki trójkątów) -> maska` zawęża cięcie (np. do jednej nogi)."""
        for q in self.prym:
            if not ktore(q['mat']):
                continue
            pol = {k: q[k].astype(float) for k in 'PNUW'}
            t = q['T']
            m = np.ones(len(t), bool) if gdzie is None else gdzie(q['P'][t].mean(1))
            for n, d in plaszczyzny:  # trójkąt cały po zewnętrznej stronie jednej płaszczyzny zostaje nietknięty
                m &= ((q['P'][t] @ np.asarray(n, float)) < d - 1e-9).any(1)
            if not m.any():
                continue
            nowe = [[] for _ in range(5)]
            for f in t[m]:
                w = [np.concatenate([pol['P'][i], pol['N'][i], pol['U'][i], self._wagi(q, i)]) for i in f]
                for n, d in plaszczyzny:
                    n = np.asarray(n, float)
                    s = [n @ v[:3] - d for v in w]
                    zew = polowa(w, s, 1)
                    for i in range(1, len(zew) - 1):
                        nowe[0] += [zew[0], zew[i], zew[i + 1]]
                    w = polowa(w, s, -1)
                    if len(w) < 3:
                        break
            self._doloz(q, t[~m], np.array(nowe[0]).reshape(-1, 8 + self._ile(q)))

    def _ile(self, q):
        return len(self.J['skins'][q['skora']]['joints'])

    def _wagi(self, q, i):
        w = np.zeros(self._ile(q))
        np.add.at(w, q['J'][i].astype(int), q['W'][i])
        return w

    def _doloz(self, q, t, w):
        if len(w):
            w = np.unique(np.round(w, 7), axis=0, return_inverse=True)
            w, inv = w[0], w[1].ravel()
            j = np.argsort(-w[:, 8:], axis=1, kind='stable')[:, :4]
            g = np.take_along_axis(w[:, 8:], j, 1)
            g /= g.sum(1, keepdims=True)
            n = w[:, 3:6] / (np.linalg.norm(w[:, 3:6], axis=1, keepdims=True) + 1e-12)
            baza = len(q['P'])
            for k, v in dict(P=w[:, :3], N=n, U=w[:, 6:8], J=j, W=g).items():
                q[k] = np.concatenate([q[k], v.astype(q[k].dtype)])
            t = np.concatenate([t, inv.reshape(-1, 3) + baza])
        q['T'], q['zmiana'] = t, True

    def dodaj(self, siatka, atlas_png, nazwa='Mech_00'):
        """Dokłada modyfikację jako jeden prymityw z jednym materiałem na szkielecie ciała."""
        skin = next(q['skora'] for q in self.prym if 'Body' in q['mat'])
        nr = [self.kosci(skin).index(k) for k in siatka['kosci']]
        j, w = cztery(siatka['W'], nr)
        g = self.J
        im = next((i for i, m in enumerate(g['materials']) if m['name'] == nazwa), None)
        if im is None:
            self.obrazy.append(atlas_png)
            g['images'].append({'name': 'atlas-modyfikacji', 'mimeType': 'image/png'})
            # Próbniki VRoid nie czytają mipmap, a plecionka bez nich mieni się z daleka: atlas ma własny, trójliniowy.
            g['samplers'].append(dict(PROBNIK))
            g['textures'].append({'source': len(g['images']) - 1, 'sampler': len(g['samplers']) - 1})
            g['materials'].append({'name': nazwa, 'pbrMetallicRoughness': {'baseColorTexture': {'index': len(g['textures']) - 1}, 'metallicFactor': 0., 'roughnessFactor': .9}, 'alphaMode': 'OPAQUE', 'doubleSided': False})
            g['extensions']['VRM']['materialProperties'].append(dict(copy.deepcopy(g['extensions']['VRM']['materialProperties'][0]), name=nazwa, textureProperties={'_MainTex': len(g['textures']) - 1}))
            im = len(g['materials']) - 1
        self.prym.append(dict(P=siatka['P'].astype('<f4'), N=siatka['N'].astype('<f4'), U=siatka['U'].astype('<f4'), J=j.astype('<u2'), W=w.astype('<f4'), T=siatka['T'], mat=nazwa, imat=im, skora=skin, gdzie=None, zmiana=True, cz=siatka['cz'], id=siatka['id']))

    def zapisz(self, sciezka):
        """Nietknięte prymitywy zostają na swoich tablicach; zmienione dostają własne, tylko z użytymi wierzchołkami."""
        g, blob = copy.deepcopy(self.J), bytearray()
        stare = g['accessors']
        g['accessors'], g['bufferViews'] = [], []
        nowe = {}

        def widok(b):
            blob.extend(b'\0' * (-len(blob) % 4))
            g['bufferViews'].append(dict(buffer=0, byteOffset=len(blob), byteLength=len(b)))
            blob.extend(b)
            return len(g['bufferViews']) - 1

        def tab(a, typ, **k):
            a = np.ascontiguousarray(a)
            d = dict(bufferView=widok(a.tobytes()), componentType={'<f4': 5126, '<u2': 5123, '<u4': 5125}[a.dtype.str], count=len(a), type=typ, **k)
            if typ == 'VEC3':
                d.update(min=[float(x) for x in a.min(0)], max=[float(x) for x in a.max(0)])
            g['accessors'].append(d)
            return len(g['accessors']) - 1

        def stara(i):
            if i not in nowe:
                a = self.tablica(i)
                d = {k: v for k, v in stare[i].items() if k not in ('bufferView', 'byteOffset', 'sparse')}
                g['accessors'].append(dict(d, bufferView=widok(np.ascontiguousarray(a).tobytes())))
                nowe[i] = len(g['accessors']) - 1
            return nowe[i]

        for m in g['meshes']:
            m['primitives_'], m['primitives'] = m['primitives'], []
        for q in self.prym:
            if not len(q['T']):
                continue
            im, iq = q['gdzie'] or (next(k['mesh'] for k in g['nodes'] if k.get('skin') == q['skora'] and 'mesh' in k), None)
            s = g['meshes'][im]['primitives_'][iq] if iq is not None else {}
            if q['zmiana']:
                u, inv = np.unique(q['T'], return_inverse=True)
                at = {'POSITION': tab(q['P'][u].astype('<f4'), 'VEC3'), 'NORMAL': tab(q['N'][u].astype('<f4'), 'VEC3'), 'TEXCOORD_0': tab(q['U'][u].astype('<f4'), 'VEC2'), 'JOINTS_0': tab(q['J'][u].astype('<u2'), 'VEC4'), 'WEIGHTS_0': tab(q['W'][u].astype('<f4'), 'VEC4')}
                d = dict(attributes=at, indices=tab(inv.ravel().astype('<u4'), 'SCALAR'), material=q['imat'], mode=4)
            else:
                d = dict(s, attributes={k: stara(v) for k, v in s['attributes'].items()}, indices=stara(s['indices']))
                if 'targets' in s:
                    d['targets'] = [{k: stara(v) for k, v in t.items()} for t in s['targets']]
            g['meshes'][im]['primitives'].append(d)
        for m in g['meshes']:
            del m['primitives_']
        for k in g['skins']:
            k['inverseBindMatrices'] = stara(k['inverseBindMatrices'])
        for i, b in enumerate(self.obrazy):
            g['images'][i]['bufferView'] = widok(b)
        g['buffers'] = [dict(byteLength=len(blob) + (-len(blob) % 4))]
        open(sciezka, 'wb').write(spakuj(g, blob))


def polowa(w, s, strona):
    """Część wielokąta po jednej stronie płaszczyzny (Sutherland i Hodgman); s: odległości rogów ze znakiem."""
    out = []
    for i, (v, a) in enumerate(zip(w, s)):
        b, n = s[(i + 1) % len(w)], w[(i + 1) % len(w)]
        if a * strona >= 0:
            out.append(v)
        if (a > 0) != (b > 0) and abs(a - b) > 1e-12 and a != 0 and b != 0:
            out.append(v + (n - v) * (a / (a - b)))
    return out


def cztery(wagi, numery):
    """Najwyżej cztery wagi na wierzchołek, w krokach 1/255, razem 1."""
    wagi = np.asarray(wagi, float)
    if wagi.shape[1] < 4:
        wagi, numery = np.pad(wagi, ((0, 0), (0, 4 - wagi.shape[1]))), list(numery) + [numery[0]] * (4 - len(numery))
    j = np.argsort(-wagi, axis=1, kind='stable')[:, :4]
    w = np.take_along_axis(wagi, j, 1)
    w = np.round(w / w.sum(1, keepdims=True) * 255)
    w[:, 0] += 255 - w.sum(1)
    return np.where(w > 0, np.asarray(numery)[j], 0), w / 255


def zapisz_glb(sciezka, m, osoba, atlas='atlas.png'):
    """Sama modyfikacja: 24 B na wierzchołek (KHR_mesh_quantization), indeksy 16 bitów, kości, na których wisi, obraz atlasu obok pliku."""
    kosci = m['kosci']
    lo, hi = m['P'].min(0), m['P'].max(0)
    skala = float((hi - lo).max()) or 1.
    p = np.round((m['P'] - lo) / skala * 65535).astype('<u2')
    j, w = cztery(m['W'], list(range(len(kosci))))
    dt = np.dtype([('p', '<u2', 4), ('n', 'i1', 4), ('u', '<u2', 2), ('j', 'u1', 4), ('w', 'u1', 4)])
    v = np.zeros(len(p), dt)
    v['p'][:, :3], v['n'][:, :3] = p, np.round(m['N'] * 127)
    v['u'], v['j'], v['w'] = np.round(np.clip(m['U'], 0, 1) * 65535), j, np.round(w * 255)
    assert dt.itemsize == 24
    # Położenia są ułamkiem pudełka, więc jego róg i skala siedzą w macierzach odwrotnych.
    ibm = np.stack([np.array([[skala, 0, 0, 0], [0, skala, 0, 0], [0, 0, skala, 0], [*(lo - osoba.poz[k]), 1]]) for k in kosci]).astype('<f4')
    blob, idx = v.tobytes(), m['T'].astype('<u2').tobytes()
    idx += b'\0' * (-len(idx) % 4)
    n = len(p)
    ac = [dict(bufferView=0, byteOffset=0, componentType=5123, normalized=True, count=n, type='VEC3', min=[int(x) / 65535 for x in p.min(0)], max=[int(x) / 65535 for x in p.max(0)])]
    ac[0].update(min=[int(x) for x in p.min(0)], max=[int(x) for x in p.max(0)])
    ac += [dict(bufferView=0, byteOffset=8, componentType=5120, normalized=True, count=n, type='VEC3'), dict(bufferView=0, byteOffset=12, componentType=5123, normalized=True, count=n, type='VEC2'),
           dict(bufferView=0, byteOffset=16, componentType=5121, count=n, type='VEC4'), dict(bufferView=0, byteOffset=20, componentType=5121, normalized=True, count=n, type='VEC4'),
           dict(bufferView=1, componentType=5123, count=m['T'].size, type='SCALAR'), dict(bufferView=2, componentType=5126, count=len(kosci), type='MAT4')]
    g = dict(asset=dict(version='2.0', generator='mods'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[len(kosci), *range(len(kosci))])],
             nodes=[dict(name=k, translation=[float(x) for x in osoba.poz[k]]) for k in kosci] + [dict(name='modyfikacja', mesh=0, skin=0)],
             skins=[dict(joints=list(range(len(kosci))), inverseBindMatrices=6)],
             meshes=[dict(name='modyfikacja', primitives=[dict(attributes=dict(POSITION=0, NORMAL=1, TEXCOORD_0=2, JOINTS_0=3, WEIGHTS_0=4), indices=5, material=0)])],
             materials=[dict(name='Mech_00', pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0., roughnessFactor=.9))],
             samplers=[dict(PROBNIK)], textures=[dict(source=0, sampler=0)], images=[dict(uri=atlas)], accessors=ac,
             bufferViews=[dict(buffer=0, byteOffset=0, byteLength=len(blob), byteStride=24), dict(buffer=0, byteOffset=len(blob), byteLength=len(idx)), dict(buffer=0, byteOffset=len(blob) + len(idx), byteLength=ibm.nbytes)])
    razem = blob + idx + ibm.tobytes()
    g['buffers'] = [dict(byteLength=len(razem))]
    b = spakuj(g, razem)
    open(sciezka, 'wb').write(b)
    return dict(bajty=len(b), siatka_b=len(blob) + m['T'].size * 2, wierzcholki=n, trojkaty=len(m['T']))
