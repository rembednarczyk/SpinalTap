import type { World } from "miniplex";
import type { Entity } from "../../world/components";
import { FAR, growThrough, inMask } from "./nav-field";
import { type Field, STEPS } from "./nav-raster";

/**
 * The safety map of an escape (G-980, ADR-0113): where a runner is safest from a threat, by the walk
 * and not the straight line. The pattern is Brogue's "safety map" (B. Walker, the Dijkstra maps of
 * roguelikes): the walking distance from the threat, times −1.2, relaxed again over the walkable
 * cells. A cell far from the threat is safe; a cell in a pocket of walls is less safe than its
 * distance says, because the way out of the pocket leads back past the threat. The runner walks down
 * it (`flee-descent.ts`); until the switch of 2.12 the map only broke the tie of `fleeTurn`'s two
 * slants (`safestTurn`, gone with the switch).
 *
 * Integer tenths of the field's half cells: 12 a half cell of the distance, 10 a half cell walked.
 * The same on every machine: integers, and Dijkstra gives one map whatever its order.
 */

const SCALE = 12;
const WALK = 10;

/**
 * The relaxed map of a field grown from the threat's cell (lower is safer) over the cells within
 * `bound` (the field's half cells) of the threat by the walk only, the rest `FAR`: the map a runner
 * near a threat on the move asks for, a new one for each cell the threat steps into. The whole
 * window's, 80 m a side, cost 2,900 to 4,700 units a step in a chase up an alley (ADR-0113, stage
 * 1's measurement). Within the bound the map is the relaxed one of a world that ends there, so the
 * far parts of the window do not pull at it either (the point of Brogue CE's saturated distance,
 * here a cut-off). Kept per field and bound.
 */
export const safetyWithin = (field: Field, bound: number): { readonly map: Int32Array; readonly settled: number } => {
  let byBound = bounded.get(field);
  if (!byBound) bounded.set(field, (byBound = new Map()));
  const known = byBound.get(bound);
  if (known) return known;
  growThrough(field, bound);
  const made = relaxed(field, bound);
  const kept = { map: made.out, settled: made.settled };
  byBound.set(bound, kept);
  return kept;
};
const bounded = new WeakMap<Field, Map<number, { readonly map: Int32Array; readonly settled: number }>>();

/** A copy of `a` twice as long. */
const grown = (a: Int32Array): Int32Array => {
  const out = new Int32Array(2 * a.length);
  out.set(a);
  return out;
};

/**
 * Brogue's relaxation over the cells of `field` no farther than `bound` from its source: Dijkstra
 * with a bucket queue (Dial's algorithm), as the fields' own growth (`nav-field.ts`). Every value is
 * an integer between the lowest seed (`-SCALE` times the farthest distance) and 0, and a step adds
 * at least 20, so the buckets are taken in order once each; a cell's value only falls, so it is
 * settled once, at its last. The map and the count are those of any Dijkstra, whatever order a
 * bucket's cells come in. A binary heap of the pairs, swapped as arrays, took half of the determinism
 * floor's run once the escape down the map was the game's (0.95 of 1.8 s, 1.5 µs a cell settled).
 */
const relaxed = (field: Field, bound: number): { out: Int32Array; settled: number } => {
  const { raster, dist } = field;
  const cells = raster.cells;
  const out = new Int32Array(cells * cells).fill(FAR);
  let low = 0;
  let seeds = 0;
  for (let c = 0; c < dist.length; c++) {
    const d = dist[c]!;
    if (d > bound) continue;
    out[c] = -SCALE * d;
    low = Math.min(low, out[c]!);
    seeds++;
  }
  // Each bucket a list of entries (a cell, the next entry), newest first.
  const head = new Int32Array(1 - low).fill(-1);
  let cellOf: Int32Array = new Int32Array(Math.max(16, 2 * seeds));
  let next: Int32Array = new Int32Array(cellOf.length);
  let size = 0;
  for (let c = 0; c < dist.length; c++) {
    if (out[c]! >= FAR) continue;
    cellOf[size] = c;
    next[size] = head[out[c]! - low]!;
    head[out[c]! - low] = size++;
  }
  // The steps into a cell as offsets of the index and as the value they add.
  const offset = STEPS.map(([dx, dz]) => dz * cells + dx);
  const adds = STEPS.map(([, , cost]) => WALK * cost);
  let settled = 0;
  for (let b = 0; b < head.length; b++) {
    const v = b + low;
    for (let e = head[b]!; e >= 0; e = next[e]!) {
      const c = cellOf[e]!;
      if (v !== out[c]) continue;
      settled++;
      // The cells a step leads into `c` from: the runner there may step on to `c`.
      const bits = inMask(raster, c);
      for (let i = 0; i < offset.length; i++) {
        if (!(bits & (1 << i))) continue;
        const n = c + offset[i]!;
        const nv = v + adds[i]!;
        if (nv >= out[n]! || dist[n]! > bound) continue;
        out[n] = nv;
        if (size === cellOf.length) [cellOf, next] = [grown(cellOf), grown(next)];
        cellOf[size] = n;
        next[size] = head[nv - low]!;
        head[nv - low] = size++;
      }
    }
  }
  return { out, settled };
};

/**
 * The units of work a world's escapes paid for safety maps and walks down them (ADR-0113 stage 1's
 * measurement, beside `steeringWork`): a map once a field and bound a world asks it of, whoever made
 * it (the tests' shared store hands fields between worlds), and the cells walked (`chargeSafety`).
 */
const paid = new WeakMap<World<Entity>, { readonly bounds: WeakMap<Field, Set<number>>; units: number }>();
const paidBy = (world: World<Entity>) => {
  let p = paid.get(world);
  if (!p) {
    p = { bounds: new WeakMap(), units: 0 };
    paid.set(world, p);
  }
  return p;
};
export const chargeSafety = (world: World<Entity>, units: number): void => {
  paidBy(world).units += units;
};
export const safetyWork = (world: World<Entity>): number => paid.get(world)?.units ?? 0;

/** `safetyWithin` for a world's escape, its work counted once a field and bound. */
export const safetyNear = (world: World<Entity>, field: Field, bound: number): Int32Array => {
  const { map, settled } = safetyWithin(field, bound);
  const p = paidBy(world);
  const once = p.bounds.get(field) ?? new Set<number>();
  if (!once.has(bound)) {
    once.add(bound);
    p.bounds.set(field, once);
    p.units += settled;
  }
  return map;
};
