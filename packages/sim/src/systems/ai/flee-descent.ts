import type { Vec3 } from "@seki/core";
import type { World } from "miniplex";
import type { Entity } from "../../world/components";
import { FAR, FLEE_MAP_WINDOW, type Field, distOf, passable } from "./nav-field";
import { STEPS, cellCentre } from "./nav-raster";
import { chargeSafety, safetyNear } from "./flee-map";
import { ARRIVE, type Ahead, type PathOnField, aheadOf, carrotOf, clearAim, follow, offPeople, standingNear } from "./flee-pursuit";
import { fleeDetourStep, planDetour, startOf } from "./steering";

/**
 * The way of an escape down the safety map (ADR-0113, behind `SimContext.fleeDescent`).
 *
 * Patterns: Brogue's safety map (B. Walker, the Dijkstra maps of roguelikes; `flee-map.ts`), and
 * pure pursuit along a path (`flee-pursuit.ts`). The runner walks down the map of the threat's
 * cell, cell by cell to the neighbour that falls fastest, `PATH_LENGTH` metres on: that walk is
 * its path, and it runs along it. A gap between posts opening and shutting as it runs does not
 * change the path. Near its end the path is led on from there (pure pursuit rounds the bend);
 * anew from the runner only when it is off the path (pushed aside, its way shut), when the path
 * leads back behind it, or at the end of the road.
 *
 * Variant C (stage 2, the user's decision of 1.12): where the map has no step down on the runner's
 * side of the threat, the runner goes along the wall by the distance from the threat alone, not
 * past the threat as Brogue's monsters slip out of a dead end, and stands (cowers) only where that
 * way ends too. A path once led on so goes on so (`along`): back down the map it led into the
 * pocket again, and the runner ran to and fro along the wall of W-3's hall.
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
/** This few cells from its path's end the path is led on: past the look-ahead, so the aim does not stop at the end first. */
const NEAR_END = 5;
/**
 * The fewest cells of a new path the runner sets off on (about a metre): a shorter way on is the
 * end of the road too (a Schmitt trigger with `ARRIVE`). Cornered by a chase, the runner set off a
 * step and stood again, turning back and forth.
 */
const MIN_PATH = 3;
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
 * player at one distance, and stood runners by a fence at a slant to the way away. Where the
 * relaxed map falls only past the threat (the corner of W-3's hall, a pocket by a fence), stage 1's
 * runner stood as cornered though a way along the wall was open: variant C's way along the wall.
 */
const BEHIND = 0.25;

/** A runner's path: the field of the threat it was walked on, its cells, and the one the runner is at. */
export interface DescentPlan extends PathOnField {
  /** Led on along the wall by the distance (variant C): it goes on so, not back down the map into the pocket. */
  readonly along: boolean;
}

/**
 * A runner's memory of its path, kept by its mind between steps and not saved, as the crowd's fear
 * is not, and the step it last ran on it. An escape broken off for a step (calmed for a save) starts
 * anew: the game saved from kept its path from before the save, the loaded one walked a new one,
 * and the floor's game saved at every 50th step went on differently after 6 of the 17 loads.
 */
export interface DescentMemo {
  plan: DescentPlan | null;
  tick: number;
}

/**
 * The walk down `map` from `start`: each step to the neighbour whose value falls the most per
 * metre and that lies no more than `BEHIND` behind its start (`ahead`: pressed to a wall the runner
 * sets out from an open cell beside it, a little behind), equal falls to the cell
 * nearer the line from `start` along `course`. Stops after `PATH_LENGTH` or where no such step is
 * left: a sink of the map (a dead end, the safest cell about), or every way on back past the threat.
 */
export const descend = (field: Field, value: (c: number) => number, start: number, course: number, allowed: (p: { x: number; z: number }) => boolean): number[] => {
  const { raster } = field;
  const origin = cellCentre(raster, start, 0);
  const [ux, uz] = [Math.sin(course), Math.cos(course)];
  // Distance off the course's line, and behind its start counts as off too.
  const offLine = (n: number): number => {
    const p = cellCentre(raster, n, 0);
    const [dx, dz] = [p.x - origin.x, p.z - origin.z];
    const along = dx * ux + dz * uz;
    return Math.abs(dx * uz - dz * ux) + (along < 0 ? -along : 0);
  };
  const path = [start];
  for (let c = start, walked = 0; walked * UNIT < PATH_LENGTH; ) {
    const here = value(c);
    let [best, drop, cost, off] = [-1, 0, 1, Infinity];
    for (const [dx, dz, k] of STEPS) {
      const n = passable(raster, c, dx, dz, true);
      if (n < 0) continue;
      const fall = value(n) - here;
      if (fall >= 0 || !allowed(cellCentre(raster, n, 0))) continue;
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

/** The distance from the threat as a value to walk down (farther is lower), `FAR` past `bound` (off the map). */
const awayOf = (field: Field, c: number, bound: number): number => {
  const d = field.dist[c] ?? FAR;
  return d > bound ? FAR : -d;
};

/** The field's units of distance a metre (half cells: a straight step of 0.5 m is 2). */
const PER_METRE = 4;
/** How far past the runner (m) by the walk its map reaches: its path, 6 m, and as much again to judge it by. */
const REACH = 12;
/** The map's reach goes up in steps of this (m): a runner gets a new map every few metres it gets away, not every cell. */
const REACH_STEP = 4;
/** The reach of the map for a runner `d` from the threat by the walk (the field's units). */
const boundOf = (d: number): number => Math.ceil((d + REACH * PER_METRE) / (REACH_STEP * PER_METRE)) * REACH_STEP * PER_METRE;

/** The danger at the runner's feet' height when it is within `MUZZLE` of them. */
const onFloor = (from: Vec3, danger: Vec3): Vec3 => (Math.abs(danger.y - from.y) <= MUZZLE ? { x: danger.x, y: from.y, z: danger.z } : danger);

type Side = (p: { x: number; z: number }) => boolean;

/** What a runner's planning this step knows: the threat's field and map, and the runner's side of it. */
interface Ground {
  readonly world: World<Entity>;
  readonly field: Field;
  readonly map: Int32Array;
  readonly bound: number;
  readonly start: number;
  readonly course: number;
  readonly running: boolean;
  readonly ahead: Ahead;
  readonly people: ReturnType<typeof standingNear>;
}

/**
 * The walk from cell `c` on side `side`: down the map, or with no step of at least `min` cells
 * down it (or `along` already), along the wall by the distance alone (variant C).
 */
const walk = (g: Ground, c: number, side: Side, along = false, min = 2): { path: number[]; along: boolean } => {
  const allowed: Side = (p) => side(p) && offPeople(g.people, p);
  const down = along ? [c] : descend(g.field, (n) => g.map[n] ?? FAR, c, g.course, allowed);
  if (down.length >= min) {
    chargeSafety(g.world, down.length);
    return { path: down, along };
  }
  const path = descend(g.field, (n) => awayOf(g.field, n, g.bound), c, g.course, allowed);
  chargeSafety(g.world, down.length + path.length);
  return { path, along: path.length > 1 };
};

/**
 * A new path from the runner: on its side of the line square to the way away (B), and while it
 * runs not back against its course either, unless that is the only way; `[start]` at the end of
 * the road (`MIN_PATH`).
 */
const anew = (g: Ground): DescentPlan => {
  const o = cellCentre(g.field.raster, g.start, 0);
  const line = g.ahead.at(o) - BEHIND;
  const [cx, cz] = [Math.sin(g.course), Math.cos(g.course)];
  const on: Side = (p) => (p.x - o.x) * cx + (p.z - o.z) * cz >= -BEHIND;
  const forward = g.running ? walk(g, g.start, (p) => g.ahead.at(p) >= line && on(p), false, MIN_PATH) : null;
  const { path, along } = forward && forward.path.length >= MIN_PATH ? forward : walk(g, g.start, (p) => g.ahead.at(p) >= line, false, MIN_PATH);
  return { field: g.field, path: path.length < MIN_PATH ? [g.start] : path, at: 0, along };
};

/**
 * The runner's path kept from the last step and led on near its end, or null when it has to be
 * walked anew: none, another raster, the runner off it or at its end, or one it stood on. A threat
 * on the move makes a new map every cell it steps into: the path stays while its cells are the
 * same raster's, and is led on down the new map from its end. Led on from its end the path may
 * keep a little behind the runner's line (not the end's): along a wall at a slant it bends there.
 */
const kept = (g: Ground, plan: DescentPlan | null, from: Vec3): DescentPlan | null => {
  if (!plan || plan.field.raster !== g.field.raster || plan.path.length < 2) return null;
  const at = follow(plan, from);
  if (at < 0) return null;
  plan.at = at;
  const end = plan.path.length - 1;
  if (end - at > NEAR_END) return plan;
  const line = Math.min(0, g.ahead.at(cellCentre(g.field.raster, plan.path[end]!, 0))) - BEHIND;
  const on = walk(g, plan.path[end]!, (p) => g.ahead.at(p) >= line, plan.along);
  if (on.path.length > 1) return { field: g.field, path: [...plan.path.slice(at), ...on.path.slice(1)], at: 0, along: on.along };
  return at === end ? null : plan;
};

/**
 * The point to run towards this step from `danger` down its safety map: null when the runner
 * stands at the end of its road (cornered: nowhere safer), undefined off the map (another floor,
 * past `FLEE_MAP_WINDOW` round the threat, a part of it the threat does not reach), where
 * `fleeTurn` stays the way. `course` breaks the ties of a new path: the way its velocity points
 * while it runs (`running`), else the way away.
 */
export const descentStep = (world: World<Entity>, from: Vec3, danger: Vec3, course: number, memo: DescentMemo, running: boolean, tick: number): Vec3 | null | undefined => {
  if (memo.tick !== tick - 1) memo.plan = null;
  memo.tick = tick;
  const threat = onFloor(from, danger);
  const detour = planDetour(world, from, threat, [], FLEE_MAP_WINDOW);
  const start = detour ? startOf(detour.field, from) : -1;
  if (!detour || start < 0) {
    memo.plan = null;
    return undefined;
  }
  const { field } = detour;
  const bound = boundOf(distOf(field, start));
  const map = safetyNear(world, field, bound);
  if ((map[start] ?? FAR) >= FAR) {
    memo.plan = null;
    return undefined;
  }
  const ahead = aheadOf(from, threat, course);
  const g: Ground = { world, field, map, bound, start, course, running, ahead, people: standingNear(world, from, threat) };
  const old = kept(g, memo.plan, from);
  let plan = old ?? anew(g);
  let carrot = carrotOf(plan, from, ahead);
  const near = (aim: Vec3) => Math.hypot(aim.x - from.x, aim.z - from.z) < ARRIVE;
  // A path led on round the runner back towards the threat, or to its end: anew from the runner.
  if (old && (carrot.behind > BEHIND || near(carrot.aim))) {
    plan = anew(g);
    carrot = carrotOf(plan, from, ahead);
  }
  memo.plan = plan;
  // At the end of the road it stands (cowers) there, not trembles on the spot.
  if (plan.path.length < 2 || near(carrot.aim)) return null;
  return clearAim(world, plan, from, ahead, g.people, carrot.aim) ?? fleeDetourStep(world, from, carrot.aim) ?? carrot.aim;
};
