import { PATROL_SIGHT } from "@seki/core";
import type { Entity } from "../world/components";
import type { SimContext } from "../world/context";
import { joinedFlag, stopsOf } from "../world/police-chase";
import { poseOn } from "../world/police-driver";
import { lowerFlag, raiseFlag } from "../world/domain-ops";
import { recklessOf } from "../world/reckless";
import type { CarState } from "../world/vehicle/state";
import { report } from "./crime-report";
import { crewSight } from "./police-sight";

/*
 * Tessen's patrol stops her for reckless driving (ADR-0116 stage 8c2). Pattern: the traffic stop of the open-world games
 * (GTA's, Watch Dogs'): a patrol car whose crew sees her drive on the pavement or against the lane's way (`recklessOf`)
 * leaves its beat and goes after her car, its siren on (`stopHer`, `afterHerCar`), with no hunt and no heat yet. She
 * stops near it within `STOP_SECONDS`: the stop is over, the car pulls up where she stood, its crew gets out a while and
 * it drives back to its beat. She does not: she ran from it, a report of `recklessDriving` from its crew (heat 1), and the
 * car is one of the hunt's (`joinedFlag`, stage 8b). One stop at a time, and none while Tessen hunts her. Its state is a
 * flag of the domain (`stopFlag`: the unit and its start), so a save keeps it. Since stage 8d1 the same stop is the check
 * after a weapon warning she heeded (`police-armed.ts`), by a patrol car's crew or by a guard where he stands; run from, it
 * is `evadingStop`.
 */

/** Seconds she has to stop after the patrol sets off after her. */
export const STOP_SECONDS = 8;
/** She has stopped: her car slower than this (m/s), or her out of it, within `STOP_NEAR` m of the patrol car. */
export const STOPPED_SPEED = 1;
export const STOP_NEAR = 30;

type Car = Entity & { car: CarState };

const herCar = (ctx: SimContext): Car | null => {
  const id = ctx.session.driving;
  return id === null ? null : ((ctx.world.with("car").entities.find((e) => e.id === id) as Car | undefined) ?? null);
};

/**
 * The crews of the patrols on their beats (`patrols`, in id order) watching the road: the first that sees her car driven
 * recklessly sets off to stop her (`stop`, the call system's `stopHer`). None while one is on it or the heat is up.
 */
export const watchRoad = (ctx: SimContext, patrols: readonly Entity[], player: Entity, stop: (patrol: Entity) => boolean): void => {
  if (ctx.state.domain.heat.level > 0 || stopsOf(ctx.state.domain.flags).length > 0) return;
  const car = herCar(ctx);
  // The cheap test first: a crew sees no farther than `PATROL_SIGHT`, and the lanes are read only with one that near.
  const near = car ? patrols.filter((v) => Math.hypot(v.position.x - car.car.pos.x, v.position.z - car.car.pos.z) <= PATROL_SIGHT) : [];
  if (!car || near.length === 0 || !recklessOf(car.car)) return;
  for (const v of near) if (crewSight(ctx, v, player) !== null && stop(v)) return;
};

/** Where the patrol stopping her stands: its car on the street (its body, or its pose on its way), or the guard on his feet. */
const stopperAt = (ctx: SimContext, id: number): { readonly at: { readonly x: number; readonly z: number }; readonly unit: boolean } | null => {
  const u = ctx.session.police.units.find((o) => o.id === id);
  if (u) return { at: ctx.world.with("car").entities.find((e) => e.id === id)?.position ?? poseOn(u.path, u.along), unit: true };
  // A guard checking her (stage 8d1): not one down, nor one fighting (he fights, he does not check).
  const g = ctx.world.with("ai").entities.find((e) => e.id === id);
  return g && !g.unconscious && !g.ai.alerted && (g.health?.current ?? 1) > 0 ? { at: g.position, unit: false } : null;
};

/** She stands: her car slower than `STOPPED_SPEED`, or she out of it. */
const standing = (ctx: SimContext): boolean => {
  const car = herCar(ctx);
  return !car || Math.hypot(car.car.vel.x, car.car.vel.z) < STOPPED_SPEED;
};

/**
 * The stops under way, settled. For her driving (8c2): she stopped by the car (over), or `STOP_SECONDS` gone (she ran:
 * `recklessDriving`). For a check (8d1): `STOP_SECONDS` gone, she is within `STOP_NEAR` of the patrol (over) or not
 * (she ran: `evadingStop`). Either way the hunt may take it on first; a car she ran from is one of the hunt's.
 */
export const settleStops = (ctx: SimContext, player: Entity | null): void => {
  for (const s of stopsOf(ctx.state.domain.flags)) {
    const by = stopperAt(ctx, s.id);
    const heat = ctx.state.domain.heat;
    // Off the street, or Tessen hunting her by now: no stop any more, the car one of the hunt's if it is out.
    if (!by || !player || heat.level > 0) {
      lowerFlag(ctx, s.flag);
      if (by?.unit && heat.level > 0) raiseFlag(ctx, joinedFlag(s.id));
      continue;
    }
    const near = Math.hypot(player.position.x - by.at.x, player.position.z - by.at.z) <= STOP_NEAR;
    if (s.reason === "reckless" && near && standing(ctx)) {
      lowerFlag(ctx, s.flag);
      continue;
    }
    if (ctx.tick - s.since < Math.round(STOP_SECONDS / ctx.dt)) continue;
    lowerFlag(ctx, s.flag);
    if (s.reason === "check" && near) continue;
    if (by.unit) raiseFlag(ctx, joinedFlag(s.id));
    report(ctx, s.reason === "check" ? "evadingStop" : "recklessDriving", "patrol", s.id, player.id, player.position);
  }
};
