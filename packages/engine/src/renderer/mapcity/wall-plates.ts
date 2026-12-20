import type { ViewDescriptor } from "@seki/core";
import { gamePropsOf } from "@seki/sim";
import { chunksNearBox } from "./map-reach";
import { type P2, boundsOf } from "./polygon";

/**
 * The game's neons on the map's walls and the gaps they leave in the trim bands (G-1668): a neon of
 * the game hangs a few centimetres off its wall, nearer than the string course and the cornice stick
 * out (`trimBands`, up to 0.42 m), so a band run past it cut the plate (KLINIKA's top under the
 * string course, KARAOKE's middle). The band breaks round the plate instead, a shopfront's fascia
 * set into the course, wherever the game hangs one, so no neon needs placing round the map's trim.
 */

/** A flat plate on a wall in world metres: its bottom edge from `a` to `b`, its bottom and top (world y). */
export interface WallPlate {
  readonly a: P2;
  readonly b: P2;
  readonly bottom: number;
  readonly top: number;
}

/** A stretch of a band's face left out: on its outline's edge `edge`, metres `from`..`to` along the band's outer edge. */
export interface BandGap {
  readonly edge: number;
  readonly from: number;
  readonly to: number;
}

/** How far past a plate's ends the band stops (m): clear of its edge, not flush with it. */
export const PLATE_CLEAR = 0.03;

/** How far off an outline's bounds a neon's plate is read as its walls' (m): past the farthest band (the cornice's 0.42 m). */
export const REACH = 0.6;

type Neon = Extract<ViewDescriptor, { kind: "neon" }>;

/** Each facing's run across a neon's plane (the renderer's `FACING_YAW`: a plane faces south unrotated). */
const ACROSS: Readonly<Record<NonNullable<Neon["facing"]>, readonly [number, number]>> = { "z-": [1, 0], "z+": [1, 0], "x-": [0, 1], "x+": [0, 1] };

/** A neon's plate as `buildNeon` draws it: through its centre, as wide as the longer of its sizes across, across the way it faces. */
export const neonWallPlate = (v: Neon, c: { readonly x: number; readonly y: number; readonly z: number }): WallPlate => {
  const thinX = v.size.x <= v.size.z && v.size.x <= v.size.y;
  const w = (thinX ? v.size.z : v.size.x) / 2;
  const [ux, uz] = ACROSS[v.facing ?? (thinX ? (c.x > 0 ? "x-" : "x+") : "z-")];
  return { a: { x: c.x - ux * w, z: c.z - uz * w }, b: { x: c.x + ux * w, z: c.z + uz * w }, bottom: c.y - v.size.y / 2, top: c.y + v.size.y / 2 };
};

/** A prop as the game places it: its centre and its view. */
interface PlacedProp {
  readonly center: { readonly x: number; readonly y: number; readonly z: number };
  readonly view: ViewDescriptor;
}

/** The plates of the neons among `props` within `REACH` of an outline's bounds. */
export const neonPlatesNear = (ring: readonly P2[], props: Iterable<PlacedProp>): WallPlate[] => {
  const b = boundsOf(ring);
  const out: WallPlate[] = [];
  for (const p of props) {
    if (p.view.kind !== "neon") continue;
    const plate = neonWallPlate(p.view, p.center);
    const [x0, x1] = [Math.min(plate.a.x, plate.b.x), Math.max(plate.a.x, plate.b.x)];
    const [z0, z1] = [Math.min(plate.a.z, plate.b.z), Math.max(plate.a.z, plate.b.z)];
    if (x1 < b.minX - REACH || x0 > b.maxX + REACH || z1 < b.minZ - REACH || z0 > b.maxZ + REACH) continue;
    out.push(plate);
  }
  return out;
};

/**
 * The game's neons by an outline (`neonPlatesNear`): of the map's chunks round it alone, the game's own props
 * (`gamePropsOf`, none of a tile's content), a neon's centre in its chunk.
 */
export const gameNeonPlates = (ring: readonly P2[]): WallPlate[] => neonPlatesNear(ring, chunksNearBox(boundsOf(ring), REACH).flatMap((c) => gamePropsOf(c.id)));

/**
 * The stretches a band `out` metres off `ring` between `bottom` and `top` leaves out round `plates`:
 * on each edge, where a plate level with the band runs inside its solid (between the wall and the
 * band's face), `PLATE_CLEAR` past either end; overlapping stretches merged. A plate in front of
 * the face or behind the wall leaves none.
 */
export const bandGaps = (ring: readonly P2[], outer: readonly P2[], out: number, bottom: number, top: number, plates: readonly WallPlate[]): BandGap[] => {
  const gaps: BandGap[] = [];
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const a = outer[i]!;
    const b = outer[(i + 1) % n]!;
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 1e-6) continue;
    const tx = (b.x - a.x) / len;
    const tz = (b.z - a.z) / len;
    const runs: [number, number][] = [];
    for (const p of plates) {
      if (p.top <= bottom || p.bottom >= top) continue;
      // Off the band's face along the outward normal (tz, −tx): 0 on the face, −out on the wall.
      const d0 = (p.a.x - a.x) * tz - (p.a.z - a.z) * tx;
      const d1 = (p.b.x - a.x) * tz - (p.b.z - a.z) * tx;
      const [t0, t1] = within(d0, d1, -out, 0);
      if (t0 > t1) continue;
      const u = (t: number) => (p.a.x + (p.b.x - p.a.x) * t - a.x) * tx + (p.a.z + (p.b.z - p.a.z) * t - a.z) * tz;
      const from = Math.max(Math.min(u(t0), u(t1)) - PLATE_CLEAR, 0);
      const to = Math.min(Math.max(u(t0), u(t1)) + PLATE_CLEAR, len);
      if (from < to) runs.push([from, to]);
    }
    runs.sort((p, q) => p[0] - q[0]);
    for (const [from, to] of runs) {
      const last = gaps[gaps.length - 1];
      if (last && last.edge === i && from <= last.to) gaps[gaps.length - 1] = { edge: i, from: last.from, to: Math.max(last.to, to) };
      else gaps.push({ edge: i, from, to });
    }
  }
  return gaps;
};

/** The part t of 0..1 where d0 + (d1 − d0)·t lies in lo..hi (empty: t0 > t1). */
const within = (d0: number, d1: number, lo: number, hi: number): [number, number] => {
  if (Math.abs(d1 - d0) < 1e-9) return d0 >= lo && d0 <= hi ? [0, 1] : [1, 0];
  const ta = (lo - d0) / (d1 - d0);
  const tb = (hi - d0) / (d1 - d0);
  return [Math.max(Math.min(ta, tb), 0), Math.min(Math.max(ta, tb), 1)];
};
