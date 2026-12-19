"""The six views of a `views.svg` (ADR-0132 pkt 4) as six standalone SVG files, one a view, for Blender's import.

A view is a group `<g id="front|back|left|right|top|bottom">` anywhere in the file; its shapes are in the view's own
square of 2000 x 2000 units (1 unit = 1 mm of the cube's face, the floor on row 1950). The group may carry a
`transform="translate(x, y)"` that lays the six squares out on one sheet: it is dropped here, nothing else is allowed
on it. Shapes are drawn by their fill; Blender's importer ignores strokes.
"""
import re
import xml.etree.ElementTree as ET

from metrics import ORDER

SVG = 'http://www.w3.org/2000/svg'
FRAME_MM = 2000
ET.register_namespace('', SVG)
_TRANSLATE = re.compile(r'^\s*translate\(\s*-?[\d.]+(\s*[,\s]\s*-?[\d.]+)?\s*\)\s*$')


def split(text):
    """{view: svg text}; raises ValueError naming what is wrong (missing view, foreign transform, empty group)."""
    root = ET.fromstring(text)
    groups = {g.get('id'): g for g in root.iter('{%s}g' % SVG) if g.get('id') in ORDER}
    missing = [v for v in ORDER if v not in groups]
    if missing:
        raise ValueError('views.svg: brak grup ' + ', '.join(missing))
    out = {}
    for v in ORDER:
        g = groups[v]
        t = g.get('transform')
        if t is not None and not _TRANSLATE.match(t):
            raise ValueError(f'views.svg: grupa {v} ma transform inny niż translate: {t}')
        if not len(g):
            raise ValueError(f'views.svg: grupa {v} jest pusta')
        svg = ET.Element('{%s}svg' % SVG, {'width': str(FRAME_MM), 'height': str(FRAME_MM),
                                           'viewBox': f'0 0 {FRAME_MM} {FRAME_MM}'})
        svg.extend(list(g))
        out[v] = ET.tostring(svg, encoding='unicode')
    return out
