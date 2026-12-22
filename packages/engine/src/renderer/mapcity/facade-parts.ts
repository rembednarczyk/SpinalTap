import type { MeshSink, Rgba, Vec } from "../mesh-sink";
import { type P2, offsetRing, triangulate } from "./polygon";
import { type Uv, polygon, quadUv } from "./sink-ops";
import type { BandGap } from "./wall-plates";

/** Building parts of the map city (ADR-0044): wall quads, bands around an outline, roof slabs. */

export const UP: Vec = { x: 0, y: 1, z: 0 };
export const DOWN: Vec = { x: 0, y: -1, z: 0 };

/** One wall quad from y0 to y1 along a..b, outward normal n, u from `u0` at a (0: a wall of its own; else a piece of one that runs on). */
export const wallQuad = (sink: MeshSink, a: P2, b: P2, n: { x: number; z: number }, y0: number, y1: number, base: number, color: Rgba, meta: Uv, u0 = 0): void => {
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  quadUv(
    sink,
    [
      { x: a.x, y: y0, z: a.z },
      { x: b.x, y: y0, z: b.z },
      { x: b.x, y: y1, z: b.z },
      { x: a.x, y: y1, z: a.z },
    ],
    { x: n.x, y: 0, z: n.z },
    color,
    [
      [u0, y0 - base],
      [u0 + len, y0 - base],
      [u0 + len, y1 - base],
      [u0, y1 - base],
    ],
    meta,
  );
};

/**
 * A band around the outline sticking out `out` metres between y0 and y1 (cornice, string
 * course, plinth): outer faces, top and underside; where it breaks (`gaps`, G-1668) each piece
 * ends in a face across it.
 */
export const band = (sink: MeshSink, ring: readonly P2[], out: number, y0: number, y1: number, color: Rgba, meta: Uv, base: number, gaps: readonly BandGap[] = []): void => {
  const outer = offsetRing(ring, out);
  if (!outer) return;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const a = outer[i] as P2;
    const b = outer[(i + 1) % n] as P2;
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const nx = (b.z - a.z) / len;
    const nz = -(b.x - a.x) / len;
    const at = (u: number): P2 => ({ x: a.x + ((b.x - a.x) * u) / len, z: a.z + ((b.z - a.z) * u) / len });
    // A piece's inner corners: the outline's at the edge's ends, back on the wall by `out` where it breaks.
    const wall = (u: number, end: P2): P2 => (u === 0 || u === len ? end : { x: at(u).x - nx * out, z: at(u).z - nz * out });
    for (const [u0, u1] of pieces(len, gaps.filter((g) => g.edge === i))) {
      const pa = u0 === 0 ? a : at(u0);
      const pb = u1 === len ? b : at(u1);
      const ia = wall(u0, ring[i] as P2);
      const ib = wall(u1, ring[(i + 1) % n] as P2);
      wallQuad(sink, pa, pb, { x: nx, z: nz }, y0, y1, base, color, meta);
      const flat = (y: number, nn: Vec) =>
        quadUv(
          sink,
          [
            { x: ia.x, y, z: ia.z },
            { x: ib.x, y, z: ib.z },
            { x: pb.x, y, z: pb.z },
            { x: pa.x, y, z: pa.z },
          ],
          nn,
          color,
          [
            [u0, y - base],
            [u1, y - base],
            [u1, y - base],
            [u0, y - base],
          ],
          meta,
        );
      flat(y1, UP);
      flat(y0, DOWN);
      const tx = (b.x - a.x) / len;
      const tz = (b.z - a.z) / len;
      if (u0 > 0) wallQuad(sink, pa, ia, { x: -tx, z: -tz }, y0, y1, base, color, meta);
      if (u1 < len) wallQuad(sink, ib, pb, { x: tx, z: tz }, y0, y1, base, color, meta);
    }
  }
};

/** The stretches of 0..len between the gaps (sorted, apart). */
const pieces = (len: number, gaps: readonly BandGap[]): [number, number][] => {
  const out: [number, number][] = [];
  let u = 0;
  for (const g of gaps) {
    if (g.from > u) out.push([u, g.from]);
    u = Math.max(u, g.to);
  }
  if (u < len) out.push([u, len]);
  return out;
};

/** A flat roof slab over `ring` at y. */
export const slab = (sink: MeshSink, ring: readonly P2[], y: number, color: Rgba, meta: Uv): void => {
  const pts = ring.map((p) => ({ x: p.x, y, z: p.z }));
  polygon(sink, pts, triangulate(ring), UP, color, (p) => [p.x, p.z], meta);
};

