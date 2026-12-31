/**
 * The treads of the map's steps against the ground they are drawn on and against each other:
 * `steps-under-ground` (G-2278), a band whose treads the ground lies over, and `steps-strip-ledge`
 * (G-2277), a wide flight whose strips stand at two heights side by side. Read from the faces the
 * renderer draws, on the ground it draws them on (`drawnGround`), so they hold whatever lays either.
 */
import { pointInRingEvenOdd } from "../../../packages/core/src";
import { DRAPE_GRID, type HeightAt } from "../../../packages/engine/src/renderer/mapcity/ground-plan";
import { groundY } from "../../../packages/sim/src/content/lublin/terrain";
import { type StepFace, cityTerrains } from "./steps-faces";

type Pt = { readonly x: number; readonly z: number };
type Finding = { readonly at: string; readonly what: string };
export type GroundedBand = { readonly ring: readonly Pt[]; readonly faces: readonly StepFace[] };

/** The game's ground with the breaklines and finer cells a drape follows, as `MapEntries.terrainOf` gives it to the renderer. */
export const drawnGround = (): HeightAt => {
  const t = cityTerrains();
  return Object.assign((x: number, z: number) => groundY(x, z), { breaks: t.breaksOn(DRAPE_GRID), fine: t.fine() });
};

/** A tread's points are read every this (m). */
const SAMPLE = 0.1;
/** The ground this much over a tread shows on it (m): less is the triangles' rounding. */
export const SHOWS = 0.005;
/** The share of a band's treads the ground may lie over: a corner at a bend. */
export const SHARE = 0.02;

/** The height of the drawn tread at (x, z) on its own plane, the highest, or null off them: a paving's triangles slope. */
export const treadOn = (faces: readonly StepFace[], p: Pt): number | null => {
  let best: number | null = null;
  for (const f of faces) {
    if (!f.up) continue;
    const [a, b, c] = f.corners;
    const area = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z);
    if (Math.abs(area) < 1e-9) continue;
    const u = ((p.x - a.x) * (c.z - a.z) - (c.x - a.x) * (p.z - a.z)) / area;
    const v = ((b.x - a.x) * (p.z - a.z) - (p.x - a.x) * (b.z - a.z)) / area;
    if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
    const y = a.y + u * (b.y - a.y) + v * (c.y - a.y);
    if (best === null || y > best) best = y;
  }
  return best;
};

/** Each band whose treads the ground `h` lies over on more than `SHARE` of them. */
export const stepsUnderGround = (bands: readonly GroundedBand[], h: (x: number, z: number) => number): Finding[] =>
  bands.flatMap(({ ring, faces }) => {
    if (ring.length < 3) return [];
    const [xs, zs] = [ring.map((p) => p.x), ring.map((p) => p.z)];
    let [n, under, deep] = [0, 0, 0];
    for (let x = Math.min(...xs) + SAMPLE / 2; x < Math.max(...xs); x += SAMPLE)
      for (let z = Math.min(...zs) + SAMPLE / 2; z < Math.max(...zs); z += SAMPLE) {
        const y = pointInRingEvenOdd(x, z, ring) ? treadOn(faces, { x, z }) : null;
        if (y === null) continue;
        n++;
        const d = h(x, z) - y;
        if (d > SHOWS) under++;
        deep = Math.max(deep, d);
      }
    if (under <= n * SHARE) return [];
    const mid = (v: readonly number[]) => ((Math.min(...v) + Math.max(...v)) / 2).toFixed(0);
    return [{ at: `${mid(xs)},${mid(zs)}`, what: `${((100 * under) / n).toFixed(0)}% of the treads under the ground, up to ${deep.toFixed(2)} m` }];
  });

/** Two strips are read this far off their joint (m): the tables round it to 0.1 m, but both share its corners. */
const BESIDE = 0.02;
/** The treads of two strips this far apart in height are a ledge (m). */
export const LEDGE = 0.01;
/** A joint is read every this along the run (m), and a ledge is as long as this many reads: one is a riser's own place. */
const ALONG = 0.05;
export const LONG = 3;

/** Each run whose strips stand at two heights side by side along a joint of theirs, at the middle of the run. */
export const stepsStripLedge = (runs: readonly { readonly id: string; readonly a: Pt; readonly b: Pt; readonly bands: readonly GroundedBand[] }[]): Finding[] =>
  runs.flatMap(({ id, a, b, bands }) => {
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const [ux, uz] = [(b.x - a.x) / len, (b.z - a.z) / len];
    const sides = bands.map(({ ring }) => Math.max(...ring.map((p) => (p.z - a.z) * ux - (p.x - a.x) * uz)));
    // The farthest side has no strip past it.
    const joints = [...new Set(sides.map((v) => v.toFixed(1)))].map(Number).sort((p, q) => p - q).slice(0, -1);
    const at = (t: number, v: number): number | null => {
      const p = { x: a.x + ux * t - uz * v, z: a.z + uz * t + ux * v };
      const ys = bands.flatMap((s) => (pointInRingEvenOdd(p.x, p.z, s.ring) ? [treadOn(s.faces, p) ?? []].flat() : []));
      return ys.length > 0 ? Math.max(...ys) : null;
    };
    let [n, most] = [0, 0];
    for (const v of joints)
      for (let i = 1; i * ALONG < len - 1e-9; i++) {
        const t = i * ALONG;
        const [p, q] = [at(t, v - BESIDE), at(t, v + BESIDE)];
        if (p === null || q === null || Math.abs(p - q) <= LEDGE) continue;
        n++;
        most = Math.max(most, Math.abs(p - q));
      }
    return n < LONG ? [] : [{ at: `${((a.x + b.x) / 2).toFixed(0)},${((a.z + b.z) / 2).toFixed(0)}`, what: `${id}: strips up to ${most.toFixed(2)} m apart along ${(n * ALONG).toFixed(2)} m` }];
  });
