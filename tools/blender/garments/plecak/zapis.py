"""Odczyt pliku VRM 0.x do tablic i zapis plecaka: jeden plik GLB z obrazkiem w środku, siatka na każde ciało i wersję odległości."""
import json
import struct

import numpy as np

A = np.asarray
TYP = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
SZER = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
POLA = {'P': 'POSITION', 'J': 'JOINTS_0', 'W': 'WEIGHTS_0'}
# Plecionka bez mipmap mieni się z daleka: próbnik jest trójliniowy, brzegi obcięte (paski kolorów leżą jeden pod drugim).
PROBNIK = dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)


class Osoba:
    """Plik postaci: `prym` to lista {mat, skora, P, J, W, T}; J to numery kości w `kosci(skora)`, `poz` ich miejsca w spoczynku."""

    def __init__(self, sciezka):
        with open(sciezka, 'rb') as f:
            b = f.read()
        n, = struct.unpack_from('<I', b, 12)
        g = self.g = json.loads(b[20:20 + n])
        self.bin = b[28 + n:]
        self.nazwy = [k.get('name', '') for k in g['nodes']]
        self.rodzic = {c: i for i, k in enumerate(g['nodes']) for c in k.get('children', [])}
        self.poz = {self.nazwy[i]: self._swiat(i) for i in range(len(g['nodes'])) if self.nazwy[i].startswith('J_')}
        self.prym, bufor = [], {}
        for im, m in enumerate(g['meshes']):
            skora = next(k['skin'] for k in g['nodes'] if k.get('mesh') == im)
            for q in m['primitives']:
                at = q['attributes']
                klucz = tuple(at[v] for v in POLA.values())
                if klucz not in bufor:
                    bufor[klucz] = {k: self.tablica(at[v]) for k, v in POLA.items()}
                self.prym.append(dict(bufor[klucz], T=self.tablica(q['indices']).reshape(-1, 3).astype(int), mat=g['materials'][q['material']]['name'], skora=skora))

    def _swiat(self, i):
        v = np.zeros(3)
        while i is not None:
            v = v + self.g['nodes'][i].get('translation', [0, 0, 0])
            i = self.rodzic.get(i)
        return v

    def tablica(self, i):
        a = self.g['accessors'][i]
        k, dt = SZER[a['type']], np.dtype(TYP[a['componentType']])
        v = self.g['bufferViews'][a['bufferView']]
        o, s = v.get('byteOffset', 0) + a.get('byteOffset', 0), v.get('byteStride', 0) or dt.itemsize * k
        r = np.frombuffer(self.bin, np.uint8)[o + np.arange(a['count'])[:, None] * s + np.arange(dt.itemsize * k)]
        return np.frombuffer(r.tobytes(), dt).reshape(-1, k)

    def kosci(self, skora):
        return [self.nazwy[j] for j in self.g['skins'][skora]['joints']]


def cztery(wagi):
    """Najwyżej cztery kości na punkt, wagi w krokach 1/255, razem 255."""
    wagi = np.pad(wagi, ((0, 0), (0, max(0, 4 - wagi.shape[1]))))
    j = np.argsort(-wagi, axis=1, kind='stable')[:, :4]
    w = np.take_along_axis(wagi, j, 1)
    w = np.round(w / w.sum(1, keepdims=True) * 255)
    w[:, 0] += 255 - w.sum(1)
    return np.where(w > 0, j, 0), w


# Punkt siatki, 28 B: miejsce w metrach, normalna, miejsce na obrazku, kości i ich wagi.
PUNKT = np.dtype([('p', '<f4', 3), ('n', 'i1', 4), ('u', '<u2', 2), ('j', 'u1', 4), ('w', 'u1', 4)])
POLE = {'POSITION': ('p', 5126, 'VEC3', False), 'NORMAL': ('n', 5120, 'VEC3', True), 'TEXCOORD_0': ('u', 5123, 'VEC2', True), 'JOINTS_0': ('j', 5121, 'VEC4', False), 'WEIGHTS_0': ('w', 5121, 'VEC4', True)}


def plik(ciala, png):
    """GLB: `ciala` {ciało: (osoba, [siatka wersji 0, 1, …])}; siatki `<ciało>-L<n>`, jeden szkielet na ciało, jeden materiał."""
    g = dict(asset=dict(version='2.0', generator='tools/blender/garments/plecak'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'],
             scene=0, scenes=[dict(nodes=[])], nodes=[], skins=[], meshes=[], accessors=[], bufferViews=[],
             materials=[dict(name='Backpack_CLOTH', pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0., roughnessFactor=.9))],
             samplers=[PROBNIK], textures=[dict(source=0, sampler=0)])
    blob = bytearray()

    def widok(b, **k):
        g['bufferViews'].append(dict(buffer=0, byteOffset=len(blob), byteLength=len(b), **k))
        blob.extend(b + b'\0' * (-len(b) % 4))
        return len(g['bufferViews']) - 1

    def wezel(**k):
        g['nodes'].append(k)
        return len(g['nodes']) - 1

    for nazwa, (osoba, wersje) in ciala.items():
        kosci = sorted({k for m in wersje for k in m['kosci']})
        # Kości leżą obok siebie pod korzeniem, który też jest na liście (numer 0, bez wag): inaczej silnik dopisuje go sam i przesuwa numery.
        ibm = np.tile(np.eye(4), (len(kosci) + 1, 1, 1))
        ibm[1:, 3, :3] = [-osoba.poz[k] for k in kosci]
        g['accessors'].append(dict(bufferView=widok(ibm.astype('<f4').tobytes()), componentType=5126, count=len(ibm), type='MAT4'))
        ibm_nr = len(g['accessors']) - 1
        joints = [wezel(name=k, translation=[float(x) for x in osoba.poz[k]]) for k in kosci]
        korzen = wezel(name=nazwa, children=joints)
        g['scenes'][0]['nodes'].append(korzen)
        g['skins'].append(dict(joints=[korzen, *joints], skeleton=korzen, inverseBindMatrices=ibm_nr))
        for n, m in enumerate(wersje):
            wagi = np.zeros((len(m['P']), len(kosci) + 1))
            wagi[:, [kosci.index(k) + 1 for k in m['kosci']]] = m['W']
            v = np.zeros(len(m['P']), PUNKT)
            v['p'], v['n'][:, :3], v['u'] = m['P'], np.round(m['N'] * 127), np.round(np.clip(m['U'], 0, 1) * 65535)
            v['j'], v['w'] = cztery(wagi)
            bv, at = widok(v.tobytes(), byteStride=PUNKT.itemsize), {}
            for pole, (k, typ, ile, unorm) in POLE.items():
                granice = dict(min=[float(x) for x in v['p'].min(0)], max=[float(x) for x in v['p'].max(0)]) if k == 'p' else {}
                at[pole] = len(g['accessors'])
                g['accessors'].append(dict(bufferView=bv, byteOffset=PUNKT.fields[k][1], componentType=typ, normalized=unorm, count=len(v), type=ile, **granice))
            g['accessors'].append(dict(bufferView=widok(m['T'].astype('<u2').tobytes()), componentType=5123, count=m['T'].size, type='SCALAR'))
            g['meshes'].append(dict(name='%s-L%d' % (nazwa, n), primitives=[dict(attributes=at, indices=len(g['accessors']) - 1, material=0)]))
            g['scenes'][0]['nodes'].append(wezel(name='%s-L%d' % (nazwa, n), mesh=len(g['meshes']) - 1, skin=len(g['skins']) - 1))
    g['images'] = [dict(name='plecak', mimeType='image/png', bufferView=widok(png))]
    g['buffers'] = [dict(byteLength=len(blob))]
    text = json.dumps(g, ensure_ascii=False, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    return struct.pack('<III', 0x46546C67, 2, 28 + len(text) + len(blob)) + struct.pack('<II', len(text), 0x4E4F534A) + text + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob)
