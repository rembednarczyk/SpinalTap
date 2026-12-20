import type { EntityId, Vec3 } from "@seki/core";
import type { SimContext } from "../context";
import { applyReputationCause } from "../domain-ops";
import { offend } from "../street";
import { HIT_SPEED } from "./damage";
import { RAM_SPEED } from "./police-ram";
import type { TrafficHit } from "./world-car";

/*
 * Her car's crash into a car with a driver of the street or a parked one as a deed (ADR-0130 §6, the user's decision 3
 * of 18.12, "Wandalizm przy świadkach"): `vandalism` (heat 1) where the car is, once a car (a parked one's in
 * `street.smashed`, as a blow or a shot into it, ADR-0116 stage 8d2; the traffic's in `smashedOnRoad`), reported by whoever sees it (a civilian, a camera, a patrol,
 * a patrol car's crew). A patrol car of Tessen's on its beat is rammed, not smashed (`rammedPolice`, `policeAssault`),
 * and the crash of hers that wrecks it costs Tessen `POLICE_CAR_WRECKED_COST` (its locator reports it), once: a wreck
 * is wrecked once. Hers only when she drove into it: her own speed into it past `RAM_SPEED` (a vehicle driving into
 * her standing car is none) and the speed between them too (a nudge into the back of one driving away is none). A
 * wreck is the sum of its crashes, so the one that makes it is hers past a hit's speed (`HIT_SPEED`), not a ram's
 * (G-1787: a series of bumps wrecks it too; a car of the street's wrecked so is smashed, G-1810). The deed is a smashed car's, not its id's (G-1788): one of the street
 * gone out of sight comes back whole with the same id from its timetable, another car to smash or wreck.
 */

/** Is the crash hers to answer for: her own speed into the other and the closing speed both past `past` (m/s), a ram's by default? */
export const crashIsHers = (own: number, closing: number, past = RAM_SPEED): boolean => own > past && closing > past;

/** A car at `at` smashed by her car, the first time: `vandalism`. */
const smashedAtWheel = (ctx: SimContext, at: Vec3): void => offend(ctx, "vandalism", at, undefined, undefined, { atWheel: true });

/** Her car's hardest hit on the traffic's vehicles in the step (`collideTraffic`), `wrecked` when its share made a wreck of the vehicle. */
export const trafficCrashDeed = (ctx: SimContext, hit: TrafficHit, wrecked: boolean): void => {
  const v = hit.vehicle;
  if (!v || hit.other === null) return;
  if (v.st.patrol) {
    if (wrecked && crashIsHers(hit.own, hit.speed, HIT_SPEED)) applyReputationCause(ctx, { type: "police-car-wrecked" });
    return;
  }
  const smashed = ctx.session.street.smashedOnRoad;
  // As a patrol's wreck (G-1810): the crash that makes it is hers past a hit's speed.
  if (!crashIsHers(hit.own, hit.speed, wrecked ? HIT_SPEED : RAM_SPEED) || smashed.has(v.st)) return;
  smashed.add(v.st);
  smashedAtWheel(ctx, v.at);
};

/** Her car's crash at `speed` (m/s, into the solids) into the parked car `parked` (it stands: the speed is all hers), once a car. */
export const parkedCrashDeed = (ctx: SimContext, parked: { readonly other: EntityId; readonly at: Vec3 }, speed: number): void => {
  const smashed = ctx.session.street.smashed;
  if (!crashIsHers(speed, speed) || smashed.has(parked.other)) return;
  smashed.add(parked.other);
  smashedAtWheel(ctx, parked.at);
};
