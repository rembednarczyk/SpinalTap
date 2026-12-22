"""The close-ups' glass (ADR-0131 stage 3a): in each close-up `city/vehicles/<look>-hi.glb` its panes' triangles
together, one range of the index buffer (`extras.glass`, {first, count} in indices, as the engine's sub-mesh of the
glass of stage 3b wants it), and each pane's vertex its tint `t` (the vertex attribute `_TINT`, sparse: 0 off the
glass): 0.25 ahead of the B-pillar (the windscreen and the front side windows, as a car's for its driver's view, UN
ECE R43), 0.65 behind it (the rear side windows and the rear window, privacy glass), the user's decision 4 of 18.12.

Only the index buffer's order changes: the vertices stay where they are, so the parts' ranges of vertices (the
wheels, the doors, the lamps, the pods) hold as they were and a door's pane moves with its door; the panes go just
before the inside built by the tool (`inside`, the palette's close-ups') or last. Nothing changes on screen.

The panes, per look (`LOOKS`):
- the Kozioł GT's, the trolleybus's and the civilian hovercar's: the bake's runs (`panes`, `city_vehicle_koziol_cabin`,
  `city_vehicle_palette_closeup`; the hovercar's are its gloss over the windows' line, not its role `glass-dark`,
  which covers its hood and its flanks too), replaced by `glass`;
- the 930's and the 240K's: their skin's cell of the source's `glass` (`city_vehicle_look_table`) over the windows'
  foot (the 930's fog lamps' lenses, on that cell at 0.23-0.31 m, are lamps: left on the body);
- the Merc's: its source skin's regions of `glass` (`city_vehicle_hover_table.REGIONS`, the first holding the UVs'
  middle, as the bake names its parts).
A file of the bake's runs whose panes are one range already (`glass`) keeps them; the others' are found anew from
their skin; a second pass gives the same bytes.

The B-pillar per look (`LOOKS[...]['b']`, z in the file, its front +z): a triangle whose middle is ahead of it is
the front's. It lies in a gap between panes, so no pane is split: the 930's and the 240K's behind their doors'
windows, ahead of their rear quarters'; the two-seaters' (the Kozioł GT's, the Merc's) behind their side windows,
which run from the A- to the C-pillar beside the seats' backs (the Kozioł's passenger side is one pane), ahead of the
rear window; the hovercar's at its seats' backs; the trolleybus's at the driver's partition (her windscreen and side
window the front's).

Usage: `python3 -I tools/city_vehicle_glass.py` runs the self-test on the six files; `--out DIR` rewrites them in
DIR (`packages/app/public/city/vehicles`) from themselves. The bakes put the glass in as they write
(`city_vehicle_closeups.write_close_ups`, `city_vehicle_cyber_cabin`, `city_vehicle_looks`, `city_vehicle_hover`).
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city_kit_gltf import accessor, read_glb, write_glb  # noqa: E402
from city_vehicle_glass_hidden import SLIM, slim  # noqa: E402
from city_vehicle_glass_plates import PLATED, holes_of, strip, with_plates  # noqa: E402

FRONT, REAR = 0.25, 0.65
# Per look: its B-pillar (`b`), and how its panes are found (`panes`: the bake's runs; `cell`: the skin's texels
# (x, y, w, h of 1024) over `foot` m, if given (the 930's: its fog lamps' lenses under it); `regions`: the Merc's source skin,
# behind `nose` m (z), if given: the 4 triangles of its region `glass` on the Merc's nose, 14 cm² at z 2.25 (G-1833), are
# no pane: left on the body).
LOOKS = {
    'veh-koziol': {'b': -0.72, 'panes': True},
    'veh-porsche': {'b': -0.527, 'cell': (0, 768, 256, 256), 'foot': 0.6},
    'veh-datsun': {'b': -0.475, 'cell': (320, 256, 64, 64)},
    'veh-tessen': {'b': -0.95, 'regions': True, 'nose': 2.0},
    'veh-cyber': {'b': -0.5, 'panes': True},
    'veh-trolleybus': {'b': 4.62, 'panes': True},
}
VEHICLES = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'packages', 'app', 'public', 'city', 'vehicles')


def _ranges(runs, n):
    mask = np.zeros(n, bool)
    for a, k in runs:
        mask[a:a + k] = True
    return mask


def panes_of(look, m, extras):
    """Which of the close-up's triangles are its panes (a mask over its triangles)."""
    I = m['ind'].reshape(-1, 3)
    spec = LOOKS[look]
    # The plates (`city_vehicle_glass_plates`, last) take a texel of the glass: never panes.
    if 'plates' in extras:
        cut = extras['plates']['first'] // 3
        mask = panes_of(look, {**m, 'ind': m['ind'][:cut * 3]}, {k: v for k, v in extras.items() if k != 'plates'})
        return np.concatenate([mask, np.zeros(len(I) - cut, bool)])
    # The bake's runs, once together its `glass`; the others' panes found anew from their skin each pass.
    if spec.get('panes') and 'glass' in extras:
        g = extras['glass']
        return _ranges([(g['first'] // 3, g['count'] // 3)], len(I))
    if spec.get('panes'):
        return _ranges(extras['panes'], len(I))
    u = m['uv'][I].mean(1) * 1024
    if spec.get('cell'):
        x, y, w, h = spec['cell']
        return (u[:, 0] >= x) & (u[:, 0] < x + w) & (u[:, 1] >= y) & (u[:, 1] < y + h) & (m['pos'][I][:, :, 1].mean(1) > spec.get('foot', -np.inf))
    from city_vehicle_hover_table import REGIONS
    part = np.full(len(I), '', object)
    for name, (u0, v0, u1, v1) in REGIONS[::-1]:
        part[(u[:, 0] >= u0) & (u[:, 0] < u1) & (u[:, 1] >= v0) & (u[:, 1] < v1)] = name
    return (part == 'glass') & (m['pos'][I][:, :, 2].mean(1) < spec.get('nose', np.inf))


def front_of(look, m):
    """Which triangles have their middle ahead of the look's B-pillar."""
    return m['pos'][m['ind'].reshape(-1, 3)][:, :, 2].mean(1) > LOOKS[look]['b']


def tint_of(look, m, glass):
    """Each vertex's tint: FRONT on the front's panes, REAR on the rear's, 0 off the glass."""
    I = m['ind'].reshape(-1, 3)
    front = front_of(look, m)
    tint = np.zeros(len(m['pos']), np.float32)
    tint[I[glass & ~front].reshape(-1)] = REAR
    tint[I[glass & front].reshape(-1)] = FRONT
    shared = np.intersect1d(I[glass & front], I[glass & ~front])
    if len(shared):
        raise SystemExit(f'{look}-hi: {len(shared)} vertices on panes both ahead of and behind the B-pillar')
    return tint


def with_glass(m, extras):
    """The close-up `m` (a dict as `city_vehicles.kept_models` reads it) with its panes together and their tint, and its
    extras with `glass` (and no `panes`), and the plates behind its panes (`city_vehicle_glass_plates`, made anew):
    (model, extras)."""
    m, extras = strip(m, extras)
    look = m['key'][:-len('-hi')]
    I = m['ind'].reshape(-1, 3)
    glass = panes_of(look, m, extras)
    end = extras['inside'][0] if 'inside' in extras else len(I)
    if not glass.any() or glass[end:].any():
        raise SystemExit(f"{m['key']}: no panes, or panes past its own triangles")
    t = np.arange(len(I))
    order = np.concatenate([t[:end][~glass[:end]], t[glass], t[end:]])
    first = int((~glass[:end]).sum())
    ex = {k: v for k, v in extras.items() if k not in ('panes', 'glass')}
    ex['glass'] = {'first': first * 3, 'count': int(glass.sum()) * 3}
    # The body's triangles no one sees gone (`city_vehicle_glass_hidden`, the 930's), then the plates.
    return with_plates(*slim({**m, 'ind': I[order].reshape(-1).astype(m['ind'].dtype), 'tint': tint_of(look, m, glass)}, ex))


def _file(path):
    """The close-up in its file: (model, extras, write_glb's other arguments)."""
    j, blob = read_glb(path)
    node = j['nodes'][0]
    prim = j['meshes'][node['mesh']]['primitives'][0]
    a = prim['attributes']
    m = {'key': node['name'], 'pos': accessor(j, blob, a['POSITION']).astype(np.float32), 'nor': accessor(j, blob, a['NORMAL']),
         'uv': accessor(j, blob, a['TEXCOORD_0']), 'ind': accessor(j, blob, prim['indices']).reshape(-1).astype(np.uint32),
         'uv16': j['accessors'][a['TEXCOORD_0']]['componentType'] == 5123}
    if '_TINT' in a:
        m['tint'] = accessor(j, blob, a['_TINT'])[:, 0].astype(np.float32)

    def png(im):
        v = j['bufferViews'][im['bufferView']]
        return bytes(blob[v.get('byteOffset', 0): v.get('byteOffset', 0) + v['byteLength']])
    images = j['images']
    sw = [(s['name'], s['color'], s['kind']) for s in j['asset']['extras']['swatches']]
    rest = (png(images[0]), png(images[1]), sw, j['asset']['extras']['grid'], [(im['name'], png(im)) for im in images[2:]])
    return m, node['extras'], rest


def rewrite(src, dst, glass=True):
    """The close-up at `src` written to `dst`, with its glass (`with_glass`) or as it is."""
    m, extras, (albedo, glow, sw, grid, images) = _file(src)
    if glass:
        m, extras = with_glass(m, extras)
    write_glb([m], albedo, glow, dst, {m['key']: extras}, sw, grid, images)


def check(path):
    """The self-test's checks of one file: (front panes, rear panes, vertices tinted)."""
    m, extras, rest = _file(path)
    look = m['key'][:-len('-hi')]
    I = m['ind'].reshape(-1, 3)
    g = extras['glass']
    assert 'panes' not in extras and g['first'] % 3 == 0 and g['count'] % 3 == 0 and g['count'] > 0, look
    glass = _ranges([(g['first'] // 3, g['count'] // 3)], len(I))
    # The range is the look's panes found anew, all of them and nothing else.
    found = panes_of(look, m, {k: v for k, v in extras.items() if k != 'glass'}) if not LOOKS[look].get('panes') else glass
    assert (found == glass).all(), (look, int(found.sum()), int(glass.sum()))
    # Before the inside, if any.
    assert 'inside' not in extras or g['first'] // 3 + g['count'] // 3 == extras['inside'][0], look
    # Each pane's vertex FRONT ahead of the B-pillar, REAR behind it; none off the glass.
    front = front_of(look, m)
    t = m['tint']
    assert (t[I[glass & front]] == np.float32(FRONT)).all() and (t[I[glass & ~front]] == np.float32(REAR)).all(), look
    assert set(np.flatnonzero(t)) == set(I[glass].reshape(-1).tolist()), look
    _drawn_as_glass(look, m, glass, dict(rest[4]))
    _plated(look, m, extras)
    return int((glass & front).sum()), int((glass & ~front).sum()), int((t > 0).sum())


def _plated(look, m, extras):
    """The plates (`city_vehicle_glass_plates`): last; on the looks `PLATED` no hole left behind a pane on any body
    that wears it, and each door's box (its hinge and side, `doorPart` of the engine) as it was without them; on
    the others none."""
    if look not in PLATED:
        assert 'plates' not in extras, look
        return
    # The 930's body slimmed once (`city_vehicle_glass_hidden`), the others not.
    assert ('slim' in extras) == (look in SLIM), look
    p = extras['plates']
    assert p['first'] + p['count'] == len(m['ind']) and p['count'] > 0, look
    assert not holes_of(m, extras, look), look
    bare, bare_ex = strip(m, extras)

    def box(model, ex, k):
        P = model['pos'][ex[k]['first']:ex[k]['first'] + ex[k]['count']]
        return P[:, 1].min(), P[:, 1].max(), P[:, 2].max(), np.sign(P[:, 0].sum())
    for k in ('door', 'doorRight'):
        if k in extras:
            assert np.allclose(box(m, extras, k), box(bare, bare_ex, k)), (look, k)


def _drawn_as_glass(look, m, glass, images):
    """The panes of the looks marked by their bake (`panes`) drawn as glass: the trolleybus's all of its `glass-blue`
    and nothing else, the hovercar's on `glass-dark` (its hood and flanks on it too, not panes), the Kozioł GT's on its
    skin's texels lit as they are (alpha 255) over the windows' foot (its seals and roof trims too, not panes)."""
    if look in ('veh-trolleybus', 'veh-cyber'):
        from city_vehicle_palette_closeup import triangles
        names = triangles(m)[1]
        role = names == ('glass-blue' if look == 'veh-trolleybus' else 'glass-dark')
        assert (role == glass).all() if look == 'veh-trolleybus' else (role[glass].all() and (role & ~glass).any()), look
    elif look == 'veh-koziol':
        import io
        from PIL import Image
        from city_vehicle_koziol_cabin import GLASS_FOOT
        A = np.asarray(Image.open(io.BytesIO(images['skin:veh-koziol'])).convert('RGBA'))[..., 3]
        I = m['ind'].reshape(-1, 3)
        px = np.clip((m['uv'][I].mean(1) * [A.shape[1], A.shape[0]]).astype(int), 0, [A.shape[1] - 1, A.shape[0] - 1])
        lit = (A[px[:, 1], px[:, 0]] == 255) & (m['pos'][I][:, :, 1].mean(1) > GLASS_FOOT)
        assert lit[glass].all() and (lit & ~glass).any(), look


if __name__ == '__main__':
    import tempfile
    files = sorted(f for f in os.listdir(VEHICLES) if f.endswith('-hi.glb'))
    assert [f[:-len('-hi.glb')] for f in files] == sorted(LOOKS), files
    if '--out' in sys.argv:
        out = sys.argv[sys.argv.index('--out') + 1]
        for f in files:
            rewrite(os.path.join(VEHICLES, f), os.path.join(out, f))
        sys.exit(0)
    # A pane across the B-pillar (a vertex on triangles both sides of it) is refused: its tint could not be one.
    across = {'key': 'veh-koziol-hi', 'pos': np.array([[0, 1, -1], [0, 1, 0], [0, 2, -0.6], [0, 2, -0.9]], np.float32),
              'ind': np.array([0, 1, 2, 0, 2, 3], np.uint32)}
    try:
        tint_of('veh-koziol', across, np.ones(2, bool))
        raise AssertionError('a pane across the B-pillar let through')
    except SystemExit:
        pass
    with tempfile.TemporaryDirectory() as tmp:
        for f in files:
            src = os.path.join(VEHICLES, f)
            repo = open(src, 'rb').read()
            # Two passes, the second out of the first's: the same bytes as each other and as the file in the repo.
            a, b = os.path.join(tmp, 'a-' + f), os.path.join(tmp, 'b-' + f)
            rewrite(src, a)
            rewrite(a, b)
            assert open(a, 'rb').read() == open(b, 'rb').read() == repo, f'{f}: two passes differ, or differ from the file'
            print(f, len(repo), 'B, panes front/rear', check(src))
    print('ok')
