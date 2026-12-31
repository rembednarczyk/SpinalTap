/**
 * From how many places on the ground a piece of graffiti is seen (ADR-0143 P3i): a big one high on a firewall is worth its
 * paint only where the houses in front of it are lower than the sight line. A fan of eyes round the wall's front, each a
 * ray to the piece's middle over the outlines and heights of the map's buildings.
 */
import { SpatialHash } from "../../../packages/core/src/math/spatial-hash.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { type Pt, pointInRing, ringBounds } from "./geometry.ts";

/** The eyes' distances from the piece and their angles off its front (m, degrees), and how high they are. */
const FAR = [6, 10, 15, 20, 30, 40, 55];
const TURN = [-50, -35, -20, 0, 20, 35, 50];
const EYE = 1.65;
export const VIEWS = FAR.length * TURN.length;

/** From how far (m) and how far off the front (degrees) one looks. */
export interface Eyes {
  readonly far: readonly number[];
  readonly turn: readonly number[];
}

/** A house in the way: its outline and its top (world y). */
export interface House {
  readonly ring: readonly Pt[];
  readonly top: number;
}

/** The nearer end (0..1 from the eye) of the ray from `a` to `c` over the edge p-q, or null where it misses. */
const crossing = (a: Pt, c: Pt, p: Pt, q: Pt): number | null => {
  const [dx, dz, ex, ez] = [c.x - a.x, c.z - a.z, q.x - p.x, q.z - p.z];
  const d = dx * ez - dz * ex;
  if (Math.abs(d) < 1e-9) return null;
  const t = ((p.x - a.x) * ez - (p.z - a.z) * ex) / d;
  const u = ((p.x - a.x) * dz - (p.z - a.z) * dx) / d;
  return t > 0 && t < 1 && u >= 0 && u <= 1 ? t : null;
};

/** `seen(at, n, ground, y, eyes)`: of the eyes (distances and turns; `VIEWS` of them), how many see the point `y` high on the wall at `at` whose front looks along `n`. */
export const seenFrom = (chunks: readonly LublinChunkData[], raised: readonly House[] = []): ((at: Pt, n: Pt, ground: number, y: number, eyes?: Eyes) => number) => {
  const houses = new SpatialHash<House>(32);
  for (const b of chunks.flatMap((c) => c.buildings)) {
    const ring: Pt[] = [];
    for (let i = 0; i + 1 < b.outline.length; i += 2) ring.push({ x: b.x + b.outline[i]!, z: b.z + b.outline[i + 1]! });
    if (ring.length < 3) continue;
    const box = ringBounds(ring);
    houses.insert({ ring, top: b.y + b.plinth + b.height }, box.minX, box.minZ, box.maxX, box.maxZ);
  }
  for (const h of raised) {
    const box = ringBounds(h.ring);
    houses.insert(h, box.minX, box.minZ, box.maxX, box.maxZ);
  }
  return (at, n, ground, y, eyes = { far: FAR, turn: TURN }) => {
    const c = { x: at.x + n.x * 0.3, z: at.z + n.z * 0.3 };
    const reach = Math.max(...eyes.far);
    const near = [...new Set(houses.query(c.x - reach, c.z - reach, c.x + reach, c.z + reach))];
    const front = Math.atan2(n.x, n.z);
    let count = 0;
    for (const d of eyes.far) {
      for (const turn of eyes.turn) {
        const a = front + (turn * Math.PI) / 180;
        const eye = { x: c.x + Math.sin(a) * d, z: c.z + Math.cos(a) * d };
        const hidden = near.some((h) =>
          pointInRing(eye, h.ring) ||
          h.ring.some((p, i) => {
            const t = crossing(eye, c, p, h.ring[(i + 1) % h.ring.length]!);
            return t !== null && h.top > ground + EYE + (y - ground - EYE) * t;
          }));
        if (!hidden) count++;
      }
    }
    return count;
  };
};
