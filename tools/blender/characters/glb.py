"""Reads and writes a VRM 0.x / GLB as arrays (ADR-0132 E3b): what is not named in the result is not written."""
import copy
import json
import struct

import numpy as np

TYPES = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
CODES = {'<i2': 5122, '<u2': 5123, '<u4': 5125, '<f4': 5126, '|u1': 5121}
WIDTH = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


class Glb:
    def __init__(self, path):
        with open(path, 'rb') as fh:
            b = fh.read()
        n, = struct.unpack_from('<I', b, 12)
        self.raw = b[20:20 + n]  # the JSON's own bytes, for a file written back unchanged
        self.json = json.loads(self.raw)
        self.bin = b[20 + n + 8:]
        self.nodes = {node.get('name'): i for i, node in enumerate(self.json['nodes'])}

    def view(self, i):
        v = self.json['bufferViews'][i]
        at = v.get('byteOffset', 0)
        return self.bin[at:at + v['byteLength']], v.get('byteStride', 0)

    def _plain(self, kind, width, count, view, offset):
        raw, stride = self.view(view)
        dt = np.dtype(TYPES[kind])
        size = dt.itemsize * width
        stride = stride or size
        b = np.frombuffer(raw, np.uint8)
        rows = offset + np.arange(count)[:, None] * stride + np.arange(size)
        return np.frombuffer(b[rows].tobytes(), dt).reshape(count, width)

    def array(self, i):
        a = self.json['accessors'][i]
        width = WIDTH[a['type']]
        if 'bufferView' in a:
            out = self._plain(a['componentType'], width, a['count'], a['bufferView'], a.get('byteOffset', 0))
        else:
            out = np.zeros((a['count'], width), TYPES[a['componentType']])
        if 'sparse' in a:
            s, out = a['sparse'], out.copy()
            where, what = s['indices'], s['values']
            rows = self._plain(where['componentType'], 1, s['count'], where['bufferView'], where.get('byteOffset', 0)).ravel()
            out[rows] = self._plain(a['componentType'], width, s['count'], what['bufferView'], what.get('byteOffset', 0))
        return out / np.float32(np.iinfo(out.dtype).max) if a.get('normalized') else out

    def limit(self, i):
        """The accessor's least and most, where it states them, read again from the data as it stands (glTF 2.0 asks for the exact ones)."""
        a = self.json['accessors'][i]
        if 'min' in a:
            a['min'], a['max'] = (f(0).tolist() for x in [self.array(i)] for f in (x.min, x.max))

    def image(self, material):
        """The bytes of a material's picture."""
        t = self.json['materials'][material]['pbrMetallicRoughness']['baseColorTexture']['index']
        return self.view(self.json['images'][self.json['textures'][t]['source']]['bufferView'])[0]


def pack(tree, blob, raw=None):
    """A file's bytes from its JSON and its buffer; `raw`, the JSON's bytes as read, stands when nothing in it changed."""
    text = raw
    if raw is None or json.loads(raw) != tree:
        text = json.dumps(tree, ensure_ascii=False, separators=(',', ':')).encode()
        text += b' ' * (-len(text) % 4)
    head = struct.pack('<III', 0x46546C67, 2, 28 + len(text) + len(blob))
    return head + struct.pack('<II', len(text), 0x4E4F534A) + text + struct.pack('<II', len(blob), 0x004E4942) + blob


class Writer:
    """A GLB put together from arrays and PNG bytes; the same input gives the same bytes."""

    def __init__(self, base):
        self.json = {k: copy.deepcopy(v) for k, v in base.items()}
        self.json.update(accessors=[], bufferViews=[], images=[], textures=[], materials=[])
        self.blob = bytearray()

    def _view(self, data):
        self.blob.extend(b'\0' * (-len(self.blob) % 4))
        self.json['bufferViews'].append({'buffer': 0, 'byteOffset': len(self.blob), 'byteLength': len(data)})
        self.blob.extend(data)
        return len(self.json['bufferViews']) - 1

    def array(self, a, kind):
        a = np.ascontiguousarray(a)
        entry = {'bufferView': self._view(a.tobytes()), 'componentType': CODES[a.dtype.str], 'count': len(a), 'type': kind}
        if kind == 'VEC3':
            entry.update(min=[float(v) for v in a.min(0)], max=[float(v) for v in a.max(0)])
        self.json['accessors'].append(entry)
        return len(self.json['accessors']) - 1

    def texture(self, name, png, sampler=0):
        self.json['images'].append({'name': name, 'mimeType': 'image/png' if png[:4] == b'\x89PNG' else 'image/jpeg', 'bufferView': self._view(png)})
        self.json['textures'].append({'source': len(self.json['images']) - 1, 'sampler': sampler})
        return len(self.json['textures']) - 1

    def material(self, name, texture, shade=None, alpha='OPAQUE', two_sided=False):
        """`shade`: the face's shadow map, in glTF's place for occlusion (channel R); today's shader does not read it."""
        m = {'name': name, 'pbrMetallicRoughness': {'baseColorTexture': {'index': texture}, 'metallicFactor': 0.0, 'roughnessFactor': 0.9},
             'alphaMode': alpha, 'doubleSided': two_sided}
        if alpha == 'MASK':
            m['alphaCutoff'] = .5
        if shade is not None:
            m['occlusionTexture'] = {'index': shade}
        self.json['materials'].append(m)
        return len(self.json['materials']) - 1

    def bytes(self):
        self.blob.extend(b'\0' * (-len(self.blob) % 4))
        self.json['buffers'] = [{'byteLength': len(self.blob)}]
        return pack(self.json, bytes(self.blob))
