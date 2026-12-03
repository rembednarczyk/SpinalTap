import type { Vec3 } from "@seki/core";
import type { World } from "miniplex";
import type { Entity } from "../../world/components";
import type { Field } from "./nav-field";
import { CLEARANCE, cellCentre } from "./nav-raster";
import { SAME_FLOOR, straightWalk, walkable } from "./straight-walk";

/**
 * How a runner follows the path of its escape down the safety map (ADR-0113 stage 2,
 * `flee-descent.ts`). The pattern is pure pursuit (R. C. Coulter, "Implementation of the Pure
 * Pursuit Path Tracking Algorithm", 1992; Reynolds' path following): the runner aims at the point
 * `CARROT` metres along the path past its nearest point on it, so the aim slides along the path
 * as it runs and rounds a bend in it, where the farthest cell walkable straight (string-pulling,
 * stage 1) jumped from one cell to another as a line came clear past a corner or a post.
 *
 * Where it differs: the path is a line of raster cells, not a smooth curve; the aim is brought up
 * to the line through the runner square to the way away when it lies behind it (no step back
 * towards the threat); and it is pulled in along the path as far as the way to it is clear all
 * along, for the body (`walkable`), the knee-high line (`straightWalk`) and the people standing
 * about (`standingNear`).
 */

/** How far along its path ahead of the runner it aims (m): pure pursuit's look-ahead. */
const CARROT = 2;
/** The aim this close to the runner (m), its path has ended: it stands. */
export const ARRIVE = 0.3;
/** By how much (m) the look-ahead is pulled in while the way to its point is not clear. */
const SHORTER = 0.1;
/** Off its path by more than this (m), the runner plans again: pushed aside, or its way shut. */
const OFF_PATH = 1;
/** How many cells past its last one along the path the runner looks for where it is now. */
const FOLLOW_AHEAD = 6;
/** People standing this near a runner (m) are walked round, as walls are: the raster has only the solids. */
const PEOPLE_NEAR = 10;
/** Slower than this (m/s) a body stands. */
const STILL = 0.05;

/** A path of cells of a raster and the one the runner is at. */
export interface PathOnField {
  readonly field: Field;
  readonly path: readonly number[];
  at: number;
}

/** How far ahead of `from` along the way away from the threat a point lies (m), behind negative, and the way away. */
export interface Ahead {
  readonly at: (p: { x: number; z: number }) => number;
  readonly ux: number;
  readonly uz: number;
}

export const aheadOf = (from: Vec3, threat: Vec3, course: number): Ahead => {
  const d = Math.hypot(from.x - threat.x, from.z - threat.z);
  const [ux, uz] = d < 1e-6 ? [Math.sin(course), Math.cos(course)] : [(from.x - threat.x) / d, (from.z - threat.z) / d];
  return { at: (p) => (p.x - from.x) * ux + (p.z - from.z) * uz, ux, uz };
};

/** The path cell nearest the runner from its last one on, a few cells ahead; -1 when it is off the path. */
export const follow = (plan: PathOnField, from: Vec3): number => {
  const { raster } = plan.field;
  let [best, bestD] = [-1, OFF_PATH];
  for (let i = plan.at; i < Math.min(plan.path.length, plan.at + FOLLOW_AHEAD); i++) {
    const p = cellCentre(raster, plan.path[i]!, from.y);
    const d = Math.hypot(p.x - from.x, p.z - from.z);
    if (d <= bestD) [best, bestD] = [i, d];
  }
  return best;
};

/** The runner's nearest point on its path: the segment from cell `seg` to the next, `t` of the way along it. */
interface OnPath {
  readonly seg: number;
  readonly t: number;
}

const nearestOn = (plan: PathOnField, from: Vec3): OnPath => {
  const { raster } = plan.field;
  const at = (i: number) => cellCentre(raster, plan.path[i]!, from.y);
  let [seg, t, best] = [plan.at, 0, Infinity];
  const last = Math.min(plan.path.length - 1, plan.at + FOLLOW_AHEAD);
  for (let i = Math.max(0, plan.at - 1); i < last; i++) {
    const [a, b] = [at(i), at(i + 1)];
    const [ux, uz] = [b.x - a.x, b.z - a.z];
    const u = Math.max(0, Math.min(1, ((from.x - a.x) * ux + (from.z - a.z) * uz) / (ux * ux + uz * uz)));
    const d = Math.hypot(a.x + ux * u - from.x, a.z + uz * u - from.z);
    if (d < best) [seg, t, best] = [i, u, d];
  }
  return { seg, t };
};

/**
 * The point `length` metres along the path's line of cell centres past the runner's nearest point
 * on it, brought up to the line through the runner square to the way away when it lies behind it,
 * and how far behind that line it lay.
 */
export const carrotOf = (plan: PathOnField, from: Vec3, ahead: Ahead, length = CARROT): { aim: Vec3; behind: number } =>
  pointAlong(plan, from, ahead, length, nearestOn(plan, from));

/** `carrotOf` from the runner's nearest point on the path, `on`. */
const pointAlong = (plan: PathOnField, from: Vec3, ahead: Ahead, length: number, { seg, t }: OnPath): { aim: Vec3; behind: number } => {
  const { raster } = plan.field;
  const at = (i: number) => cellCentre(raster, plan.path[i]!, from.y);
  let [left, p] = [length, at(seg)];
  for (let i = seg; i < plan.path.length - 1; i++) {
    const [a, b] = [at(i), at(i + 1)];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const done = i === seg ? t * len : 0;
    if (len - done >= left) {
      const k = (done + left) / len;
      p = { x: a.x + (b.x - a.x) * k, y: from.y, z: a.z + (b.z - a.z) * k };
      break;
    }
    left -= len - done;
    p = b;
  }
  const behind = -ahead.at(p);
  return { aim: behind > 0 ? { x: p.x + ahead.ux * behind, y: from.y, z: p.z + ahead.uz * behind } : p, behind };
};

/** A body standing near a runner: where, and how near its middle the runner's middle may not come (m, `withBodies`' reach). */
export interface Standing {
  readonly x: number;
  readonly z: number;
  readonly r: number;
}

/**
 * The bodies standing near a runner at `from` on its floor, but the threat's own (the map and the
 * side the runner keeps to keep it off): ways round them, as a walker stuck behind its own people
 * has (`withBodies`), here without a field of its own. In the blind alley of seed 11 the path led
 * along the wall past the fixer standing at (317; -99.8), and the runner pressed against him for
 * 50 steps. One the runner already touches is not in its way: it only leaves it. Background passers-by
 * (ADR-0040) are not: they give way and never change the saved state (`movement-system.ts`); a loaded
 * game has them elsewhere, and a runner going round one went another way than in the game it was saved from.
 */
export const standingNear = (world: World<Entity>, from: Vec3, threat: Vec3): Standing[] => {
  const out: Standing[] = [];
  for (const e of world.with("body")) {
    if (e.position === from || e.passerby || Math.abs(e.position.y - from.y) > SAME_FLOOR) continue;
    if (Math.hypot(e.position.x - threat.x, e.position.z - threat.z) < e.body.radius) continue;
    if (e.velocity && Math.hypot(e.velocity.x, e.velocity.z) > STILL) continue;
    const d = Math.hypot(e.position.x - from.x, e.position.z - from.z);
    const r = e.body.radius + CLEARANCE;
    if (d <= PEOPLE_NEAR && d > r) out.push({ x: e.position.x, z: e.position.z, r });
  }
  return out;
};

/** Is point `p` clear of every body of `people`? */
export const offPeople = (people: readonly Standing[], p: { x: number; z: number }): boolean => people.every((b) => Math.hypot(p.x - b.x, p.z - b.z) >= b.r);

/** Does the straight walk from `a` to `b` keep off body `s`? */
const pastBody = (a: { x: number; z: number }, b: { x: number; z: number }, s: Standing): boolean => {
  const [ux, uz] = [b.x - a.x, b.z - a.z];
  const len2 = ux * ux + uz * uz;
  const t = len2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((s.x - a.x) * ux + (s.z - a.z) * uz) / len2));
  return Math.hypot(a.x + ux * t - s.x, a.z + uz * t - s.z) >= s.r;
};

/**
 * The aim along the path as far as the way to it is clear all along, from `ARRIVE` out to the full
 * look-ahead (the path's cells are clear one to the next); null when not even the nearest is. The
 * farthest clear point alone jumped round a corner as its line came clear past it (seed 43, 0.41 rad).
 */
export const clearAim = (world: World<Entity>, plan: PathOnField, from: Vec3, ahead: Ahead, people: readonly Standing[], full: Vec3): Vec3 | null => {
  const clear = (p: Vec3) => straightWalk(world, from, p) && walkable(plan.field.raster, from, p) && people.every((b) => pastBody(from, p, b));
  // The nearest point once: it is the same for every look-ahead (each `carrotOf` looked for it again).
  const on = nearestOn(plan, from);
  let aim: Vec3 | null = null;
  for (let l = ARRIVE; l <= CARROT + 1e-9; l += SHORTER) {
    const p = l >= CARROT ? full : pointAlong(plan, from, ahead, l, on).aim;
    if (!clear(p)) break;
    aim = p;
  }
  return aim;
};
