/**
 * What stands before a piece of graffiti (ADR-0143 P3i): poles, trees, stalls and fences between it and one who looks at it.
 * The names of the user and the murals go only where next to nothing hides them (`graffiti-plan.ts`).
 */
import { SpatialHash } from "../../../packages/core/src/math/spatial-hash.ts";
import type { StreetPropItem, StreetPropKind } from "../../../packages/core/src/world/city-geo.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import type { Pt } from "./geometry.ts";
import { segmentDistance } from "../../../packages/core/src/math/geometry2d.ts";
import { BARRIER_THICKNESS, type BarrierKind } from "../../../packages/core/src/world/barriers.ts";

/** What stands up into the view, as upright posts round its place: radius, from and up to what height over its foot (m). */
type Post = readonly [r: number, from: number, to: number];
const POLE: readonly Post[] = [[0.18, 0, 9]];
const POSTS: Partial<Record<StreetPropKind, readonly Post[]>> = {
  "lamp-road": [[0.18, 0, 9], [0.7, 5.6, 9]], "trolley-pole": [[0.2, 0, 8]], "traffic-signal": [[0.2, 0, 3.6]], floodlight: POLE, flagpole: POLE,
  "lamp-modern-pole": POLE, "lamp-park": [[0.15, 0, 4.5]], "lamp-pastoral": [[0.18, 0, 5]], "lamp-candelabra": [[0.2, 0, 5]],
  tree: [[0.3, 0, 2.4], [2.8, 2.2, 8]], shrubs: [[1, 0, 1.2]], kiosk: [[1.9, 0, 3]], "market-stall": [[1.6, 0, 2.6]], "food-stall": [[1.5, 0, 2.7]], "food-cart": [[1.6, 0, 2.6]],
  container: [[2.6, 0, 2.6]], "bus-shelter": [[2.2, 0, 2.7]], "bus-stop": [[0.3, 0, 3]], "advertising-column": [[0.8, 0, 4]], monument: [[1.5, 0, 4]], "street-cabinet": [[0.6, 0, 1.5]],
  "vending-machine": [[0.7, 0, 2]], "ticket-machine": [[0.4, 0, 1.8]], "cafe-garden": [[1.9, 0, 2.6]], "bike-station": [[1.5, 0, 1.2]], artwork: [[0.8, 0, 2.5]], "street-plate": [[0.1, 0, 2.6]],
};

/** An upright piece of a view: a post at `a`, or a fence from `a` to `c` when `r` is 0; its foot and top (world y). */
interface Block {
  readonly a: Pt;
  readonly c: Pt;
  readonly r: number;
  readonly foot: number;
  readonly top: number;
}

/** A piece on a wall: its middle and half its width along (dx, dz), the wall's front, its bottom and top (world y). */
export interface Shown {
  readonly at: Pt;
  readonly along: Pt;
  readonly n: Pt;
  readonly half: number;
  readonly bottom: number;
  readonly top: number;
}

const EYE = 1.65;
const cross = (o: Pt, p: Pt, q: Pt): number => (p.x - o.x) * (q.z - o.z) - (p.z - o.z) * (q.x - o.x);

/** `hidden(piece, ground, away, turn)`: the share of the piece (0 to 1) hidden from an eye `away` m from it, `turn` degrees off its front. */
export const hiddenBy = (items: readonly StreetPropItem[], chunks: readonly LublinChunkData[]): ((s: Shown, ground: number, away: number, turn: number) => number) => {
  const blocks = new SpatialHash<Block>(16);
  const add = (b: Block): void => { blocks.insert(b, Math.min(b.a.x, b.c.x) - b.r, Math.min(b.a.z, b.c.z) - b.r, Math.max(b.a.x, b.c.x) + b.r, Math.max(b.a.z, b.c.z) + b.r); };
  for (const i of items) for (const [r, from, to] of POSTS[i.prop] ?? []) add({ a: i, c: i, r, foot: i.y + from, top: i.y + to });
  for (const f of chunks.flatMap((c) => c.barriers ?? [])) {
    for (let k = 0; k + 3 < f.line.length; k += 2) add({ a: { x: f.line[k]!, z: f.line[k + 1]! }, c: { x: f.line[k + 2]!, z: f.line[k + 3]! }, r: 0, foot: -Infinity, top: f.height });
  }
  return (s, ground, away, turn) => {
    const a = Math.atan2(s.n.x, s.n.z) + (turn * Math.PI) / 180;
    const eye = { x: s.at.x + Math.sin(a) * away, z: s.at.z + Math.cos(a) * away };
    const reach = s.half + 0.5;
    const near = [...new Set(blocks.query(Math.min(eye.x, s.at.x - reach), Math.min(eye.z, s.at.z - reach), Math.max(eye.x, s.at.x + reach), Math.max(eye.z, s.at.z + reach)))];
    let hidden = 0;
    const [cols, rows] = [12, 4];
    for (let i = 0; i < cols; i++) {
      const u = ((i + 0.5) / cols) * 2 - 1;
      const p = { x: s.at.x + s.along.x * u * s.half + s.n.x * 0.12, z: s.at.z + s.along.z * u * s.half + s.n.z * 0.12 };
      for (let j = 0; j < rows; j++) {
        const y = s.bottom + ((j + 0.5) / rows) * (s.top - s.bottom);
        const hit = near.some((b) => {
          if (b.r === 0) {
            if (cross(eye, p, b.a) * cross(eye, p, b.c) >= 0 || cross(b.a, b.c, eye) * cross(b.a, b.c, p) >= 0) return false;
            const t = cross(b.a, b.c, eye) / (cross(b.a, b.c, eye) - cross(b.a, b.c, p));
            return b.top + ground > ground + EYE + (y - ground - EYE) * t;
          }
          if (segmentDistance(b.a.x, b.a.z, eye.x, eye.z, p.x, p.z) > b.r) return false;
          const t = Math.min(1, Math.hypot(b.a.x - eye.x, b.a.z - eye.z) / away);
          const at = ground + EYE + (y - ground - EYE) * t;
          return at > b.foot && at < b.top;
        });
        if (hit) hidden++;
      }
    }
    return hidden / (cols * rows);
  };
};

/** The barriers one does not see through, and how near before a wall one of them hides what is painted on it (m). */
const MASONRY: ReadonlySet<BarrierKind> = new Set(["wall", "retaining-wall", "city-wall"]);
export const MASONRY_NEAR = 0.3;

/**
 * `behind(at, from, to, n, lift)`: does a masonry wall of the map run through the first `MASONRY_NEAR` metres before a house's
 * wall, whose front looks along `n`, anywhere between `from` and `to` along it, higher than `lift` over the ground?
 */
export const masonryBefore = (chunks: readonly Pick<LublinChunkData, "barriers">[]): ((at: (u: number) => Pt, from: number, to: number, n: Pt, lift: number) => boolean) => {
  const walls = new SpatialHash<Block>(16);
  for (const f of chunks.flatMap((c) => c.barriers ?? [])) {
    if (!MASONRY.has(f.kind)) continue;
    const r = BARRIER_THICKNESS[f.kind] / 2;
    for (let k = 0; k + 3 < f.line.length; k += 2) {
      const [a, c] = [{ x: f.line[k]!, z: f.line[k + 1]! }, { x: f.line[k + 2]!, z: f.line[k + 3]! }];
      walls.insert({ a, c, r, foot: 0, top: f.height }, Math.min(a.x, c.x) - r, Math.min(a.z, c.z) - r, Math.max(a.x, c.x) + r, Math.max(a.z, c.z) + r);
    }
  }
  return (at, from, to, n, lift) => {
    const count = Math.max(1, Math.ceil((to - from) / 0.1));
    for (let i = 0; i <= count; i++) for (const out of [0.02, 0.1, 0.2, MASONRY_NEAR]) {
      const w = at(from + ((to - from) * i) / count);
      const p = { x: w.x + n.x * out, z: w.z + n.z * out };
      if (walls.query(p.x, p.z, p.x, p.z).some((b) => b.top > lift && segmentDistance(p.x, p.z, b.a.x, b.a.z, b.c.x, b.c.z) < b.r)) return true;
    }
    return false;
  };
};
