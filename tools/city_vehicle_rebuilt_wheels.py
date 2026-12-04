"""The wheels of a look's close-up and near versions rebuilt as solids of revolution (`city_vehicle_looks`, 4.12):
on the source's axles, radius and width the source's, their outer face a few centimetres inside the wings (in the
arches, flush with the side), straight ahead (the engine steers them), the face a drawn rim on the skin
(`city_vehicle_trims.fuchs` or the source's own, `city_vehicle_rim`). Moved out of `city_vehicle_looks` (ADR-0031,
500 lines) when the close-up's wheels got segments of their own (the 12 thousand triangles' close-up, 4.12).

Pattern: a surface of revolution sampled evenly round its axis (a lathe), the segments per version its discrete LOD
(Luebke et al., "Level of Detail for 3D Graphics", 2002), as `city_vehicle_wheel` does for the trolleybus.

Usage: from city_vehicle_looks.
"""
import numpy as np
from city_ccby import flat_normals
from city_vehicle_atlas import cell_uv, planar_uv

# Segments round a rebuilt wheel (the near versions' source, and the close-up's of 12 thousand triangles), and the share
# of its radius the rim's face takes.
WHEEL_SEGMENTS, HI_SEGMENTS = 14, 32
RIM = 0.62
# How far inside the wing a rebuilt wheel's outer face lies (source units).
WHEEL_INSET = 0.03


def wheel(axle, radius, width, outer, segments=WHEEL_SEGMENTS):
    """A wheel as a solid of revolution about an axle across x: its outer face (the rim's disc and the tyre's
    ring) at x = `outer`, the tread, its inner face. Triangles [T, 3, 3] and their parts ('rim', 'tyre-face',
    'tread', 'inner'), the faces' normals outward."""
    s = np.sign(outer - axle[0]) or 1.0
    xo, xi = outer, outer - s * width
    a = np.linspace(0, 2 * np.pi, segments, endpoint=False)
    ring = lambda x, r: np.stack([np.full_like(a, x), axle[1] + r * np.sin(a), axle[2] + r * np.cos(a)], -1)
    hub, rim_o, tyre_o, tyre_i = np.array([xo, axle[1], axle[2]]), ring(xo, radius * RIM), ring(xo, radius), ring(xi, radius)
    hub_i = np.array([xi, axle[1], axle[2]])
    tris, parts = [], []
    for k in range(segments):
        n = (k + 1) % segments
        face = [[hub, rim_o[k], rim_o[n]], [rim_o[k], tyre_o[k], tyre_o[n]], [rim_o[k], tyre_o[n], rim_o[n]]]
        tris += face + [[tyre_o[k], tyre_i[k], tyre_i[n]], [tyre_o[k], tyre_i[n], tyre_o[n]], [hub_i, tyre_i[n], tyre_i[k]]]
        parts += ['rim', 'tyre-face', 'tyre-face', 'tread', 'tread', 'inner']
    T = np.array(tris)
    # Wound so the faces look out: the outer face along s x, the inner one against it, the tread away from the axle.
    n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
    kind = np.array(parts)
    radial = (T.mean(1) - [0, axle[1], axle[2]]) * [0, 1, 1]
    facing = np.where(kind == 'tread', np.einsum('ij,ij->i', n, radial), np.where(kind == 'inner', -s * n[:, 0], s * n[:, 0]))
    T[facing < 0] = T[facing < 0][:, ::-1]
    return T, parts


def rebuilt_wheels(P, found):
    """The four wheels on the source's axles, straight ahead, their outer faces `WHEEL_INSET` inside the body's
    widest point round each wheel (in the arch, flush with the side). The narrowest tyre's width for all (the
    source's front wheels are steered: their box is wider than the tyre)."""
    width = min(f['width'] for f in found)
    flat = P.reshape(-1, 3)
    out = []
    for f in found:
        ax = np.array(f['axle'])
        r = f['radius']
        near = (np.abs(flat[:, 2] - ax[2]) < r) & (flat[:, 1] > ax[1] - 0.2 * r) & (flat[:, 1] < ax[1] + r) & (np.sign(flat[:, 0]) == np.sign(ax[0]))
        wing = float(np.abs(flat[near, 0]).max())
        outer = np.sign(ax[0]) * (wing - WHEEL_INSET)
        out.append((ax, r, width, outer))
    return out


def round_wheels(WP, WN):
    """The fitted wheels round again: a body fitted to the real car's height is stretched up (the 930's source is
    1.21 m in proportion to the hatchback's 4.1 m, the car 1.31 m), its wheels not; each wheel's height brought to
    its length about its axle, on the ground."""
    WP, WN = WP.copy(), WN.copy()
    n = len(WP) // 4
    for k in range(4):
        P, N = WP[k * n:(k + 1) * n], WN[k * n:(k + 1) * n]
        lo, hi = P.reshape(-1, 3).min(0), P.reshape(-1, 3).max(0)
        k_y = (hi[2] - lo[2]) / (hi[1] - lo[1])
        P[..., 1] = (P[..., 1] - lo[1]) * k_y
        N[..., 1] /= k_y
        N /= np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-9)
    return WP, WN


def wheel_meshes(rebuilt, opts, segments=WHEEL_SEGMENTS):
    """The rebuilt wheels' triangles, corner normals, skin UVs and palette roles: the faces on the drawn Fuchs rim
    (`cells['wheel']`, `city_vehicle_trims.fuchs`), the tread and the inner face on the tyre's flat cell; the
    tread's normals radial."""
    cells = opts['cells']
    tyre = cell_uv(np.full((1, 3, 2), 0.5), cells['tyre'][0])[0, 0]
    P, N, UV, roles = [], [], [], []
    for ax, r, w, outer in rebuilt:
        T, parts = wheel(ax, r, w, outer, segments)
        kind = np.array(parts)
        n = flat_normals(T)
        radial = (T - [0, ax[1], ax[2]]) * [0, 1, 1]
        tread = kind == 'tread'
        n[tread] = radial[tread] / np.maximum(np.linalg.norm(radial[tread], axis=-1, keepdims=True), 1e-9)
        uv = np.repeat(np.repeat(tyre[None, None], len(T), 0), 3, 1)
        face = np.isin(kind, ['rim', 'tyre-face'])
        uv[face] = planar_uv(T[face], ax, r, cells['wheel'][0])
        P.append(T)
        N.append(n)
        UV.append(uv)
        roles += ['metal' if k == 'rim' else 'tyre' for k in parts]
    return np.concatenate(P), np.concatenate(N), np.concatenate(UV), roles
