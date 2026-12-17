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
 * flag of the domain (`stopFlag`: the unit and its start), so a save keeps it.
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

/** The stops under way, settled: she stopped by the car (over), ran from it (`STOP_SECONDS` gone: reported), or the hunt took it on. */
export const settleStops = (ctx: SimContext, player: Entity | null): void => {
  for (const s of stopsOf(ctx.state.domain.flags)) {
    const u = ctx.session.police.units.find((o) => o.id === s.id);
    const heat = ctx.state.domain.heat;
    // Off the street, or Tessen hunting her by now: no stop any more, the car one of the hunt's if it is out.
    if (!u || !player || heat.level > 0) {
      lowerFlag(ctx, s.flag);
      if (u && heat.level > 0) raiseFlag(ctx, joinedFlag(u.id));
      continue;
    }
    const body = ctx.world.with("car").entities.find((e) => e.id === u.id);
    const at = body ? body.position : poseOn(u.path, u.along);
    const car = herCar(ctx);
    const still = !car || Math.hypot(car.car.vel.x, car.car.vel.z) < STOPPED_SPEED;
    if (still && Math.hypot(player.position.x - at.x, player.position.z - at.z) <= STOP_NEAR) {
      lowerFlag(ctx, s.flag);
      continue;
    }
    if (ctx.tick - s.since < Math.round(STOP_SECONDS / ctx.dt)) continue;
    lowerFlag(ctx, s.flag);
    raiseFlag(ctx, joinedFlag(u.id));
    report(ctx, "recklessDriving", "patrol", u.id, player.id, player.position);
  }
};
