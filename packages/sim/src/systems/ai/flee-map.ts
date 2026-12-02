import type { Vec3 } from "@seki/core";
import type { World } from "miniplex";
import type { Entity } from "../../world/components";
import { FAR, NEAR_WINDOW, downhill, growThrough, inMask } from "./nav-field";
import { type Field, STEPS, cellIndex } from "./nav-raster";
import { planDetour } from "./steering";

/**
 * The safety map of an escape (G-980): where a runner is safest from a threat, by the walk and not
 * the straight line. The pattern is Brogue's "safety map" (B. Walker, the Dijkstra maps of
 * roguelikes): the walking distance from the threat, times −1.2, relaxed again over the walkable
 * cells. A cell far from the threat is safe; a cell in a pocket of walls is less safe than its
 * distance says, because the way out of the pocket leads back past the threat.
 *
 * Where it differs: the runner does not walk down the map. `fleeTurn` keeps choosing its way from
 * probes a few metres ahead, tuned over a dozen glitches (G-317 to G-928), and the map only breaks
 * the tie its list's order broke blindly: of the two slants off the way away, both open, the safer
 * (`safestTurn`). At a facade at a slant to the threat the list put the slant into the wall first;
 * the runner ran into it, swung to the other slant and back (1.56 and 2.35 rad).
 *
 * Integer tenths of the field's half cells: 12 a half cell of the distance, 10 a half cell walked.
 * The same on every machine: integers, and Dijkstra gives one map whatever its order. A map is made
 * only when a runner faces that tie, once per field (the threat's cell) and kept with it.
 */

const SCALE = 12;
const WALK = 10;

const maps = new WeakMap<Field, Int32Array>();
/** The cells a map's Dijkstra settled: its units of work, as a field's (`steeringWork`). */
const settledOf = new WeakMap<Field, number>();

/**
 * How much safer the mirror slant has to be to take over from the first (in the map's tenths of
 * half cells, under a cell walked): at the facade the slant along it was 18 safer; with nothing
 * the two swapped back and forth as the runner moved.
 */
const MIRROR_MARGIN = 16;
/** The slant turns off the way away (radians): `FLEE_TURNS`' ±π/4. */
const SLANT = Math.PI / 4;
/** Steps back along a probe to a cell the map knows (m): half a cell. */
const ALONG = 0.25;

/** The relaxed map of a field grown from the threat's cell: lower is safer, `FAR` where the threat cannot reach. */
export const safetyOf = (field: Field): Int32Array => {
  const known = maps.get(field);
  if (known) return known;
  const { out, settled } = relaxed(field, FAR - 1);
  maps.set(field, out);
  settledOf.set(field, settled);
  return out;
};

/**
 * The map of `safetyOf` over the cells within `bound` (the field's half cells) of the threat by the
 * walk only, the rest `FAR`: the map a runner near a threat on the move asks for, a new one for each
 * cell the threat steps into. The whole window's, 80 m a side, cost 2,900 to 4,700 units a step in
 * a chase up an alley (ADR-0113, stage 1's measurement). Within the bound the map is the relaxed
 * one of a world that ends there, so the far parts of the window do not pull at it either (the
 * point of Brogue CE's saturated distance, here a cut-off). Kept per field and bound.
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
 * measurement, beside `steeringWork`): a map once a field a world asks it of, whoever made it (the
 * tests' shared store hands fields between worlds), and the cells walked (`chargeSafety`).
 */
const paid = new WeakMap<World<Entity>, { readonly fields: WeakSet<Field>; readonly bounds: WeakMap<Field, Set<number>>; units: number }>();
const paidBy = (world: World<Entity>) => {
  let p = paid.get(world);
  if (!p) {
    p = { fields: new WeakSet(), bounds: new WeakMap(), units: 0 };
    paid.set(world, p);
  }
  return p;
};
export const chargeSafety = (world: World<Entity>, units: number): void => {
  paidBy(world).units += units;
};
/** `safetyOf` for a world's escape, its work counted once a field (`safetyWork`). */
export const safetyFor = (world: World<Entity>, field: Field): Int32Array => {
  const map = safetyOf(field);
  const p = paidBy(world);
  if (!p.fields.has(field)) {
    p.fields.add(field);
    p.units += settledOf.get(field) ?? 0;
  }
  return map;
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

/**
 * How many cells the walk down the map from a probe's end has to go on for to lead out of a pocket:
 * 6 m straight, the point ahead a runner heads for.
 */
const POCKET_CELLS = 12;

/**
 * Does the walk down `map` from cell `c` (stepping to the safest cell next to it, as Brogue's
 * monsters walk it) stop within `POCKET_CELLS`? It stops in a sink of the map: a dead end, whose
 * cells lie farther by the walk from the threat than all round them, and the window's edge, too far
 * off a probe's end to count.
 */
const inPocket = (field: Field, map: Int32Array, c: number): boolean => {
  let at = c;
  for (let i = 0; i < POCKET_CELLS; i++) {
    at = downhill(field, at, map);
    if (at < 0) return true;
  }
  return false;
};

/** The safety at a point (lower is safer), and whether the walk down the map from there ends in a pocket (`inPocket`). */
export interface Safety {
  readonly value: number;
  readonly pocket: boolean;
}

/**
 * The safety at a point for a runner at `from` from a threat at `threat`, or null where the map
 * does not reach: another floor, outside the window round the threat, a closed cell.
 */
export const safetyFrom = (world: World<Entity>, from: Vec3, threat: Vec3): ((p: { x: number; z: number }) => Safety | null) | null => {
  const detour = planDetour(world, from, threat, [], NEAR_WINDOW);
  if (!detour) return null;
  const { field } = detour;
  const map = safetyFor(world, field);
  return (p) => {
    const c = cellIndex(field.raster, p.x, p.z);
    const value = c < 0 ? FAR : (map[c] ?? FAR);
    return value >= FAR ? null : { value, pocket: inPocket(field, map, c) };
  };
};

/**
 * Of a turn and its mirror, both open (the first of `turns` and its opposite), the one whose
 * probe's end (`probe` metres on) is safer from `threat`; else the first of `turns`. Only there:
 * the list's order put the turn into a facade at a slant before the one along it, and the runner
 * swung across to the other side a few steps on (G-980). The rest of the choice is `fleeTurn`'s.
 *
 * The margin holds the slant the runner is on (`held`), not the list's first (G-1069, a Schmitt
 * trigger as `heldCourse`'s): on the mirror slant the runner had to be safer by the margin to keep
 * it, and where the two stood within it of each other, by a post on Narutowicza between a walk
 * through the row and one along it, the choice flipped every step, 8 jumps of 1.56 rad.
 */
export const safestTurn = (world: World<Entity>, from: Vec3, away: number, turns: readonly number[], probe: number, threat: Vec3 | undefined, held?: number): number | undefined => {
  const listed = turns[0];
  // Only the two slants: a turn square to the way away and its mirror lead along a wall either way,
  // and the safer of those in a blind alley is the way out past the player (G-317 keeps it in).
  if (listed === undefined || Math.abs(listed) !== SLANT || !threat || !turns.includes(-listed)) return listed;
  const first = held === -listed ? held : listed;
  const safety = safetyFrom(world, from, threat);
  if (!safety) return first;
  // The last cell along the probe the map knows: its end may lie in a cell closed within a body of a wall.
  const at = (t: number) => {
    for (let r = probe; r > 0; r -= ALONG) {
      const v = safety({ x: from.x + Math.sin(away + t) * r, z: from.z + Math.cos(away + t) * r });
      if (v !== null) return v;
    }
    return null;
  };
  const [a, b] = [at(first), at(-first)];
  // Either unknown: the list's order stands.
  if (!a || !b) return first;
  // Not into a pocket (G-1070): by a recess 3 m deep in a facade by (240; -96.5) the slant into it
  // ended 0.5 to 1.1 m further by the walk from a player chasing from the south than the slant
  // past the facade's corner, and the runner ran in, was cornered and ran out past the player, 10
  // steps towards it. Out of one only from a slant it does not run on: on the slant past the corner
  // its end touched a pocket for a step by the corner, and it swung into the recess (1.55 rad).
  if (b.pocket && !a.pocket) return first;
  if (a.pocket && !b.pocket && first !== held) return -first;
  return b.value < a.value - MIRROR_MARGIN ? -first : first;
};
