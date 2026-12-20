"""The close-ups of vehicle-props.glb in files of their own (ADR-0131, the user's decision of 18.12): after the Kozioł
GT's cabin the props file stood at 98.8% of its limit (1 619 180 of 1 638 400 B), the limit stays, so each close-up
`<key>-hi` goes with its skin to `packages/app/public/city/vehicles/<key>-hi.glb`, as the looks' of 4.12
(`city_vehicle_looks`), and its near model names that file (`extras.closeUp`). The engine loads it when a car of
the look comes within reach of a close-up and lets it go when none is near (`CloseUpFiles`): the game's start loads
the props file only, smaller by the close-up.

Usage: from city_vehicles; `python3 -I tools/city_vehicle_closeups.py` runs the self-test: two bakes out of the
files in the repo (their sources away: the models kept from the files) give the same bytes as each other and as the
files, vehicle-props.glb has no `-hi` node and no skin left, and every close-up is in its own file, named by its
near model.
"""
import os
import sys
import zlib

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city_kit_gltf import png_bytes, read_glb, write_glb  # noqa: E402
from city_kit_palette import GRID, SWATCHES  # noqa: E402
from city_vehicle_glass import with_glass  # noqa: E402


def close_up_path(out_dir, key):
    """A close-up's own file, `<out_dir>/vehicles/<key>.glb` (`key` ends in `-hi`)."""
    return os.path.join(out_dir, 'vehicles', f'{key}.glb')


def write_close_ups(out, extras, images, out_dir, albedo, glow):
    """Each close-up of `out` in a file of its own with its skin, its near model naming it (`closeUp`); returns the
    models and the images left for the props file."""
    moved = []
    for m in out:
        if not m['key'].endswith('-hi'):
            continue
        base = m['key'][:-len('-hi')]
        moved.append(base)
        # Its panes together and their tint (ADR-0131 stage 3a).
        m, extras[m['key']] = with_glass(m, extras[m['key']])
        extras[base]['closeUp'] = m['key']
        dst = close_up_path(out_dir, m['key'])
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        skins = [(n, b) for n, b in images if n.split(':')[-1] == base]
        write_glb([m], png_bytes(albedo), png_bytes(glow), dst, {m['key']: extras[m['key']]}, SWATCHES, GRID, skins)
        print(dst, f'{os.path.getsize(dst) // 1024} KB', 'crc', format(zlib.crc32(open(dst, 'rb').read()), '08x'))
    left = [m for m in out if not m['key'].endswith('-hi')]
    return left, [(n, b) for n, b in images if n.split(':')[-1] not in moved]


def _files(out_dir):
    """The props file's bytes and its close-ups' by name."""
    hi_dir = os.path.join(out_dir, 'vehicles')
    names = sorted(f for f in os.listdir(hi_dir) if f.endswith('-hi.glb')) if os.path.isdir(hi_dir) else []
    return open(os.path.join(out_dir, 'vehicle-props.glb'), 'rb').read(), {f: open(os.path.join(hi_dir, f), 'rb').read() for f in names}


if __name__ == '__main__':
    import shutil
    import tempfile
    from city_vehicles import build_vehicles

    city = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'packages', 'app', 'public', 'city')
    j, _ = read_glb(os.path.join(city, 'vehicle-props.glb'))
    # The close-ups the props file's near models name, in the repo's files.
    named = sorted(n['extras']['closeUp'] for n in j['nodes'] if 'closeUp' in n.get('extras', {}))
    repo = (open(os.path.join(city, 'vehicle-props.glb'), 'rb').read(), {f'{k}.glb': open(close_up_path(city, k), 'rb').read() for k in named})
    with tempfile.TemporaryDirectory() as tmp:
        src, runs = os.path.join(tmp, 'src'), []
        os.makedirs(src)
        for run in ('a', 'b'):
            out = os.path.join(tmp, run)
            os.makedirs(os.path.join(out, 'vehicles'))
            # The first bake out of the repo's files, the second out of the first's.
            prev = city if run == 'a' else os.path.join(tmp, 'a')
            shutil.copy(os.path.join(prev, 'vehicle-props.glb'), out)
            for k in named:
                shutil.copy(close_up_path(prev, k), close_up_path(out, k))
            build_vehicles(src, out)
            runs.append(_files(out))
    assert runs[0] == runs[1], 'two bakes differ'
    assert runs[0] == repo, 'the bake differs from the files in the repo'
    j, _ = read_glb(os.path.join(city, 'vehicle-props.glb'))
    nodes = {n['name']: n for n in j['nodes']}
    assert not [k for k in nodes if k.endswith('-hi')], 'a close-up left in vehicle-props.glb'
    assert not [im['name'] for im in j.get('images', []) if im['name'].startswith(('skin:', 'skin-glow:'))], 'a skin left in vehicle-props.glb'
    assert named == ['veh-koziol-hi', 'veh-trolleybus-hi'], named
    for k in named:
        hj, _ = read_glb(close_up_path(city, k))
        assert [n['name'] for n in hj['nodes']] == [k], k
        base = k[:-len('-hi')]
        # On a skin of its own, or on the palette (the trolleybus's, ADR-0131 stage 2): no skin, its inside's range.
        skin = 'skin' in hj['nodes'][0]['extras']
        assert sorted(im['name'] for im in hj['images'] if ':' in im['name']) == ([f'skin-glow:{base}', f'skin:{base}'] if skin else []), k
        assert skin or 'inside' in hj['nodes'][0]['extras'], k
    print('ok', len(repo[0]), 'B vehicle-props.glb,', ', '.join(f'{f} {len(b)} B' for f, b in repo[1].items()))
