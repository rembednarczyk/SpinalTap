import type { Vec3 } from "@seki/core";
import type { World } from "miniplex";
import type { Entity } from "../../world/components";
import { groundOf, heightApart } from "../../world/ground";
import { STEP_HEIGHT } from "../movement-system";
import { type Field, NEAR_WINDOW, fieldSteps, memoOf, outsideWindow } from "./nav-field";
import { NAV_CELL, type Slices } from "./nav-raster";
import { SAME_FLOOR, deckReach, floorOf, straightWalk } from "./straight-walk";

/*
 * The near fields of walks known some steps ahead, made a slice a step before they are asked for (G-2322): a patrol
 * car's crew got out to a place nobody had walked near, and the search of their ways there took one step up to 180 ms. It
 * only fills the memo of the near window, which a search finds its field in or makes it: what the search gives is the same
 * however far this has got, in a loaded game too, which has none of it.
 */

/** A walk from the first to the second. */
export type Way = readonly [Vec3, Vec3];

/** The fields being made in a world, by what they are made for. */
const jobs = new WeakMap<World<Entity>, Map<string, Slices<Field | null>>>();
/** As many at most, the one asked for longest ago dropped: of ways nobody asks for any more. */
export const MOST = 8;

/**
 * What a step spends on it, in cells gone through: under 15 ms by a bank, where each cell asks for the slope of the ground
 * (some 7 µs), and 2 ms on the level. A sixth of a chase's (`PLAN_WORK`), which has nobody's getting out to wait for.
 */
export const AHEAD_WORK = 2000;
export interface Spending {
  left: number;
}
export const aStep = (): Spending => ({ left: AHEAD_WORK });

/**
 * Goes on making the field of `way`, as `walkLength` and `detourStep` ask for it, for what is `left` of the step; is it there, or
 * none needed? Nor is one where he walks straight, unless it is made for a way he may yet leave (`anyway`): round the cars.
 */
export const nearAhead = (world: World<Entity>, [from, goal]: Way, spend: Spending, anyway = false): boolean => {
  if (outsideWindow(NEAR_WINDOW, from, goal) || heightApart(world, goal, from) > SAME_FLOOR || (!anyway && straightWalk(world, from, goal))) return true;
  const ground = groundOf(world);
  const [floor, reach] = [floorOf(from.y, ground.heightAt(from.x, from.z, from.y + STEP_HEIGHT)), deckReach(ground, from, goal)];
  let started = jobs.get(world);
  if (!started) jobs.set(world, (started = new Map()));
  // By the goal's window and cell, as the memo: a parked car settles by a hair a step, and its doors with it.
  const at = (v: number): string => `${Math.round(v / NEAR_WINDOW.snap)}|${Math.floor(v / NAV_CELL)}`;
  const key = `${floor}|${reach}|${at(goal.x)}|${at(goal.z)}`;
  const steps = started.get(key) ?? fieldSteps(world, NEAR_WINDOW, floor, reach, goal);
  started.delete(key);
  const { built } = memoOf(world, NEAR_WINDOW);
  while (spend.left > 0) {
    const s = steps.next();
    if (s.done) return true;
    spend.left -= s.value;
    built.units += s.value;
  }
  started.set(key, steps);
  for (const k of started.keys()) if (started.size > MOST) started.delete(k);
  return false;
};
