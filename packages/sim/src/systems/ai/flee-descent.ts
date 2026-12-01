import type { Vec3 } from "@seki/core";
import type { World } from "miniplex";
import type { Entity } from "../../world/components";
import { FAR, type Field, NEAR_WINDOW, passable } from "./nav-field";
import { STEPS, cellCentre } from "./nav-raster";
import { chargeSafety, safetyFor } from "./flee-map";
import { fleeDetourStep, planDetour, startOf, straightWalk } from "./steering";
import { walkable } from "./straight-walk";

/**
 * The way of an escape down the safety map (ADR-0113 stage 1, behind `SimContext.fleeDescent`).
 *
 * Patterns: Brogue's safety map (B. Walker, the Dijkstra maps of roguelikes; `flee-map.ts`), and
 * Reynolds' path following. The runner walks down the map of the threat's cell, cell by cell to
 * the neighbour that falls fastest, `FLEE_LOOKAHEAD` metres on: that walk is its path. It runs
 * along the path towards the farthest of its cells it can walk to straight, the body's width clear
 * (`walkable`), and round what the knee-high line still meets by `fleeDetourStep`. A gap between
 * posts opening and shutting as it runs does not change the path: it is planned again only when
 * the threat's cell changes (a new map), when the runner is near its end, or when it is off it
 * (the way shut for the body, pushed aside).
 *
 * Where it differs from Brogue: there a monster steps from cell to cell; here the cells are 0.5 m
 * of `nav-raster`, the body moves on the plane, so the cells only give the path and the steering
 * walks it. The fastest fall is per metre (a diagonal step 3 half cells, a straight one 2): by the
 * map's lowest neighbour alone every walk in the open ran on the diagonals. Falls equal (the
 * octile distance has a whole wedge of them) go to the cell nearer the line of the runner's
 * course, so it keeps its course in the open.
 */

/** How far down the map the path goes (m): the point ahead of `fleeTurn`'s runner (`FLEE_LOOKAHEAD`). */
const PATH_LENGTH = 6;
/** The map's unit of walking distance (m): a straight step of a cell, 0.5 m, is 2 of them. */
const UNIT = 0.25;
/** Off its path by more than this (m), the runner plans again: pushed aside, or its way shut. */
const OFF_PATH = 1;
/** This few cells from its path's end the runner plans on (about a metre). */
const NEAR_END = 2;
/** How many cells past its last one along the path the runner looks for where it is now. */
const FOLLOW_AHEAD = 6;
/**
 * The path stays on the runner's side of the line through it square to the way away from the
 * threat, but for this much (m, half a cell: the cells' rounding), and the runner aims at a cell of
 * it ahead of that line only (G-328's rule of the probes, none of which turns more than a quarter
 * off the way away: no way leads back towards the danger). The map alone leads a runner with no
 * way on past the threat, as Brogue's monsters slip past the player out of a dead end (its
 * relaxation makes the pocket less safe than the way out); chased from the south by the planter of
 * G-338 the path led through the player, 81 steps towards it. And the farthest cell of a path
 * along a wall, aimed at straight, cut its bend towards the player beside it (seed 3, 22 steps).
 * A rule per step instead (no cell nearer the threat than the last) still let the path round the
 * player at one distance, and stood runners by a fence at a slant to the way away. The cost of
 * the rule: where the relaxed map falls only past the threat (the corner of W-3's hall, a pocket by
 * a fence), the runner stands as cornered though a way along the wall is open (ADR-0113, stage 1's
 * measurement).
 */
const BEHIND = 0.25;

/** A runner's path: the field of the threat it was walked on, its cells, and the one the runner is at. */
export interface DescentPlan {
  readonly field: Field;
  readonly path: readonly number[];
  at: number;
}

/** A runner's memory of its path, kept by its mind between steps (not saved, as the crowd's fear is not). */
export interface DescentMemo {
  plan: DescentPlan | null;
}

/** How far ahead of `from` along the way away from `threat` a point lies (m); behind is negative. */
const aheadOf = (from: Vec3, threat: Vec3, course: number) => {
  const d = Math.hypot(from.x - threat.x, from.z - threat.z);
  const [ax, az] = d < 1e-6 ? [Math.sin(course), Math.cos(course)] : [(from.x - threat.x) / d, (from.z - threat.z) / d];
  return (p: { x: number; z: number }): number => (p.x - from.x) * ax + (p.z - from.z) * az;
};

/**
 * The walk down `map` from `start`: each step to the neighbour whose value falls the most per
 * metre and that lies no more than `BEHIND` behind its start (`ahead`: pressed to a wall the runner
 * sets out from an open cell beside it, a little behind), equal falls to the cell
 * nearer the line from `start` along `course`. Stops after `PATH_LENGTH` or where no such step is
 * left: a sink of the map (a dead end, the safest cell about), or every way on back past the threat.
 */
export const descend = (field: Field, map: Int32Array, start: number, course: number, ahead: (p: { x: number; z: number }) => number): number[] => {
  const { raster } = field;
  const origin = cellCentre(raster, start, 0);
  const [ux, uz] = [Math.sin(course), Math.cos(course)];
  const back = ahead(origin) - BEHIND;
  // Distance off the course's line, and behind its start counts as off too.
  const offLine = (n: number): number => {
    const p = cellCentre(raster, n, 0);
    const [dx, dz] = [p.x - origin.x, p.z - origin.z];
    const along = dx * ux + dz * uz;
    return Math.abs(dx * uz - dz * ux) + (along < 0 ? -along : 0);
  };
  const path = [start];
  for (let c = start, walked = 0; walked * UNIT < PATH_LENGTH; ) {
    const here = map[c] ?? FAR;
    let [best, drop, cost, off] = [-1, 0, 1, Infinity];
    for (const [dx, dz, k] of STEPS) {
      const n = passable(raster, c, dx, dz, true);
      if (n < 0) continue;
      const fall = (map[n] ?? FAR) - here;
      if (fall >= 0 || ahead(cellCentre(raster, n, 0)) < back) continue;
      // fall / k against drop / cost, in integers.
      const by = fall * cost - drop * k;
      if (by > 0) continue;
      const o = offLine(n);
      if (by === 0 && o >= off) continue;
      [best, drop, cost, off] = [n, fall, k, o];
    }
    if (best < 0) break;
    path.push(best);
    walked += cost;
    c = best;
  }
  return path;
};

/**
 * How far above the runner's feet (m) a danger still counts as on its floor: a shot's point is the
 * muzzle's, some 1.4 m over the shooter's feet (`SAME_FLOOR` is 1 m), and the crowd scared by a
 * shot on the deptak was off the map and kept to the probes.
 */
const MUZZLE = 2;

/** The danger at the runner's feet' height when it is within `MUZZLE` of them. */
const onFloor = (from: Vec3, danger: Vec3): Vec3 => (Math.abs(danger.y - from.y) <= MUZZLE ? { x: danger.x, y: from.y, z: danger.z } : danger);

/** The path cell nearest the runner from its last one on, a few cells ahead; -1 when it is off the path. */
const follow = (plan: DescentPlan, from: Vec3): number => {
  const { raster } = plan.field;
  let [best, bestD] = [-1, OFF_PATH];
  for (let i = plan.at; i < Math.min(plan.path.length, plan.at + FOLLOW_AHEAD); i++) {
    const p = cellCentre(raster, plan.path[i]!, from.y);
    const d = Math.hypot(p.x - from.x, p.z - from.z);
    if (d <= bestD) [best, bestD] = [i, d];
  }
  return best;
};

/**
 * The point to run towards this step from `threat` down its safety map: null when the runner
 * stands in a sink of it (cornered: nowhere safer), undefined off the map (another floor, outside
 * the near window round the threat), where `fleeTurn` stays the way. `course` breaks the ties of
 * a new path: the way its velocity points while it runs, else the way away.
 */
export const descentStep = (world: World<Entity>, from: Vec3, danger: Vec3, course: number, memo: DescentMemo): Vec3 | null | undefined => {
  const threat = onFloor(from, danger);
  const detour = planDetour(world, from, threat, [], NEAR_WINDOW);
  const start = detour ? startOf(detour.field, from) : -1;
  if (!detour || start < 0) {
    memo.plan = null;
    return undefined;
  }
  const { field } = detour;
  const map = safetyFor(world, field);
  if ((map[start] ?? FAR) >= FAR) {
    memo.plan = null;
    return undefined;
  }
  const ahead = aheadOf(from, threat, course);
  let plan = memo.plan;
  const at = plan && plan.field === field ? follow(plan, from) : -1;
  if (plan && at >= 0) plan.at = at;
  if (!plan || at < 0 || plan.path.length - 1 - at <= NEAR_END) {
    const path = descend(field, map, start, course, ahead);
    chargeSafety(world, path.length);
    plan = { field, path, at: 0 };
    memo.plan = plan;
  }
  if (plan.path.length < 2) return null;
  const { raster } = field;
  // String-pulling (as `followDetour`): the farthest cell of the path the body walks to straight, not behind it.
  let aim = cellCentre(raster, plan.path[plan.at + 1]!, from.y);
  for (let i = plan.path.length - 1; i > plan.at; i--) {
    const p = cellCentre(raster, plan.path[i]!, from.y);
    if (ahead(p) >= 0 && walkable(raster, from, p)) {
      aim = p;
      break;
    }
  }
  return straightWalk(world, from, aim) ? aim : (fleeDetourStep(world, from, aim) ?? aim);
};
