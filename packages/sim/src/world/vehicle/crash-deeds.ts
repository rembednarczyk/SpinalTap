import type { EntityId, Vec3 } from "@seki/core";
import type { SimContext } from "../context";
import { applyReputationCause } from "../domain-ops";
import { offend } from "../street";
import { RAM_SPEED } from "./police-ram";
import type { TrafficHit } from "./world-car";

/*
 * Her car's crash into a car with a driver of the street or a parked one as a deed (ADR-0130 §6, the user's decision 3
 * of 18.12, "Wandalizm przy świadkach"): `vandalism` (heat 1) where the car is, once a car (`street.smashed`, as a
 * blow or a shot into a parked car, ADR-0116 stage 8d2), reported by whoever sees it (a civilian, a camera, a patrol,
 * a patrol car's crew). A patrol car of Tessen's on its beat is rammed, not smashed (`rammedPolice`, `policeAssault`),
 * and the crash of hers that wrecks it costs Tessen `POLICE_CAR_WRECKED_COST` (its locator reports it), once: a wreck
 * is wrecked once. Hers only when she drove into it: her own speed into it past `RAM_SPEED` (a vehicle driving into
 * her standing car is none) and the speed between them too (a nudge into the back of one driving away is none).
 */

/** Is the crash hers to answer for: her own speed into the other and the closing speed both past `RAM_SPEED` (m/s)? */
export const crashIsHers = (own: number, closing: number): boolean => own > RAM_SPEED && closing > RAM_SPEED;

/** The car `id` at `at` smashed by her car: `vandalism`, once a car. */
const smashedAtWheel = (ctx: SimContext, id: EntityId, at: Vec3): void => {
  const smashed = ctx.session.street.smashed;
  if (smashed.has(id)) return;
  smashed.add(id);
  offend(ctx, "vandalism", at, undefined, undefined, { atWheel: true });
};

/** Her car's hardest hit on the traffic's vehicles in the step (`collideTraffic`), `wrecked` when its share made a wreck of the vehicle. */
export const trafficCrashDeed = (ctx: SimContext, hit: TrafficHit, wrecked: boolean): void => {
  const v = hit.vehicle;
  if (!v || hit.other === null || !crashIsHers(hit.own, hit.speed)) return;
  if (!v.st.patrol) smashedAtWheel(ctx, hit.other, v.at);
  else if (wrecked) applyReputationCause(ctx, { type: "police-car-wrecked" });
};

/** Her car's crash at `speed` (m/s, into the solids) into the parked car `parked` (it stands: the speed is all hers). */
export const parkedCrashDeed = (ctx: SimContext, parked: { readonly other: EntityId; readonly at: Vec3 }, speed: number): void => {
  if (crashIsHers(speed, speed)) smashedAtWheel(ctx, parked.other, parked.at);
};
