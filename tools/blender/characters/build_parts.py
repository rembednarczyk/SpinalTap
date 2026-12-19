"""Blender side of `build.py` (ADR-0132 E2): the card's parts as objects, `parts.glb` and `build.json`.

    blender -b --factory-startup --python build_parts.py -- CONFIG.json     (build.py writes the config)
"""
import json
import os
import sys
import time

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import body  # noqa: E402
import geometry  # noqa: E402
import partsobj  # noqa: E402


def main():
    cfg = json.load(open(sys.argv[sys.argv.index('--') + 1], encoding='utf-8'))
    t0 = time.perf_counter()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    with open(cfg['card'], encoding='utf-8') as fh:
        card = json.load(fh)
    style = cfg['style']
    parts = body.build(card, style)
    objs = partsobj.make(parts, scene.collection)
    t_build = time.perf_counter() - t0
    for o in objs:
        o.data.calc_loop_triangles()
    listing = [{'name': p['name'], 'part': p['id'], 'side': p['side'], 'bone': p['bone'], 'role': p['role'],
                'style': p['style'], 'verts': len(p['verts']), 'tris': len(o.data.loop_triangles),
                'volume_cm3': round(geometry.volume(p['verts'], p['faces']) * 1e6, 2)} for p, o in zip(parts, objs)]
    palette = body.load_style(style)['palette'] if style else {}
    doc = {'adr': 'ADR-0132 E2', 'card': card['id'], 'template': card['template'], 'style': style,
           'scale': card.get('scale', 1.0), 'seed': card.get('seed', card['id']), 'palette': palette,
           'parts': listing, 'tris': sum(x['tris'] for x in listing)}
    with open(os.path.join(cfg['out'], 'build.json'), 'w', encoding='utf-8') as fh:
        json.dump(doc, fh, indent=1, ensure_ascii=False)
        fh.write('\n')
    t = time.perf_counter()
    bpy.ops.export_scene.gltf(filepath=os.path.join(cfg['out'], 'parts.glb'), export_format='GLB', export_extras=True,
                              export_apply=False, export_yup=True)
    times = {'build_s': t_build, 'export_s': time.perf_counter() - t, 'total_s': time.perf_counter() - t0}
    with open(os.path.join(cfg['out'], 'times.json'), 'w', encoding='utf-8') as fh:
        json.dump({k: round(v, 2) for k, v in times.items()}, fh, indent=1)
    print('PARTS', len(listing), 'parts', doc['tris'], 'tris', style or 'none')


main()
