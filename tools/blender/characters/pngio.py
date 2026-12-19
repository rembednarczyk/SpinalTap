"""PNG writer without Blender, PIL or timestamps (ADR-0132 E1): the same array gives the same bytes.

Blender writes render metadata (date, render time, file name) into its PNGs, so the tool reads the render back and
writes its own files here. 8-bit grey, RGB or RGBA, filter 0 on every row, zlib level 6 (level 9 took 2 s a 1024 px
RGBA view for 20 % fewer bytes).
"""
import struct
import zlib

import numpy as np

_COLOUR = {1: 0, 3: 2, 4: 6}  # channels -> PNG colour type (grey, RGB, RGBA)


def _chunk(kind, data):
    return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data) & 0xFFFFFFFF)


def png_bytes(a):
    """`a`: uint8 array H x W (grey) or H x W x 3 or 4, first row at the top of the image."""
    a = np.ascontiguousarray(a, dtype=np.uint8)
    if a.ndim == 2:
        a = a[:, :, None]
    h, w, c = a.shape
    raw = np.concatenate([np.zeros((h, 1), np.uint8), a.reshape(h, w * c)], axis=1).tobytes()
    head = struct.pack('>IIBBBBB', w, h, 8, _COLOUR[c], 0, 0, 0)
    return b'\x89PNG\r\n\x1a\n' + _chunk(b'IHDR', head) + _chunk(b'IDAT', zlib.compress(raw, 6)) + _chunk(b'IEND', b'')


def write_png(path, a):
    with open(path, 'wb') as f:
        f.write(png_bytes(a))
