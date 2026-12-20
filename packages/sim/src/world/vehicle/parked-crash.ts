import { CRASH_SPEC, type EntityId, VEHICLE_SIZE, type Vec3, crashShares, wreckEnergy } from "@seki/core";
import type { SimContext } from "../context";
import { inCreationOrder } from "../ordering";
import type { ParkedEntity } from "./break-in";
import { addDamage } from "./damage";
import type { CarState } from "./state";
import { bodyCircles } from "./world-car";

/*
 * A car's crash into a parked car of the street (ADR-0130 §4, stage 5). The parked car stays a solid of the scenery
 * (it does not move, so the car bounces off it as off a wall), but the hit's energy is shared by the two bodies'
 * masses in a crash (`crashShares`, the parked one at rest): the car takes its share instead of a wall's whole
 * ½ m v², the parked one the rest as damage. Its damage is kept in the session by its place on the map
 * (`street.parkedDamage`), so a chunk streamed out and back in keeps it, and a load forgets it (the user's decision 4
 * of 18.12, "Tylko w sesji": no change to the save). Broken into, the car takes it along (`takeParkedDamage`).
 * Its events are a struck vehicle's (§5). No smoke yet (stage 7, the scenery has no damage to draw); her crash into it is
 * a deed of hers (stage 6, `parkedCrashDeed`).
 */

/** A circle of the body this far off a parked car's footprint still touches it (m): `collideSolids` stops it at the face. */
const TOUCH = 0.05;

/** The parked car of the street that the body, just pushed off the solids, touches; the nearest to it if two. */
const parkedTouched = (ctx: SimContext, car: CarState): ParkedEntity | null => {
  let best: { e: ParkedEntity; gap: number } | null = null;
  const circles = bodyCircles(car);
  for (const e of inCreationOrder(ctx.world.with("parkedCar")) as ParkedEntity[]) {
    const dx = e.position.x - car.pos.x;
    const dz = e.position.z - car.pos.z;
    if (Math.abs(dx) > 8 || Math.abs(dz) > 8 || Math.abs(car.pos.y - e.position.y) > 3) continue;
    const { width, length } = VEHICLE_SIZE[e.parkedCar.model];
    const [tx, tz] = [Math.sin(e.parkedCar.yaw), Math.cos(e.parkedCar.yaw)];
    for (const c of circles) {
      const x = car.pos.x + c.at.x - e.position.x;
      const z = car.pos.z + c.at.z - e.position.z;
      const along = Math.max(Math.abs(x * tx + z * tz) - length / 2, 0);
      const across = Math.max(Math.abs(x * tz - z * tx) - width / 2, 0);
      const gap = Math.hypot(along, across) - c.r;
      if (gap <= TOUCH && (!best || gap < best.gap)) best = { e, gap };
    }
  }
  return best?.e ?? null;
};

/**
 * The car `by`'s crash at `speed` (m/s, past the hit's threshold) into the solids, if it is into a parked car: the
 * parked one's share of the energy added to its damage in the session, its `VehicleHit`, struck, before the car's
 * (ADR-0130 §5: the app plays one sound for the two shares) and its `VehicleWrecked` once its count reaches a wreck's;
 * the car's share (J), the parked car's entity and where it stands returned for the car's own hit. Null when what it hit is no parked
 * car (a wall's whole energy then).
 */
export const crashIntoParked = (ctx: SimContext, car: CarState, by: EntityId, speed: number): { energy: number; other: EntityId; at: Vec3 } | null => {
  const parked = parkedTouched(ctx, car);
  if (!parked) return null;
  const model = parked.parkedCar.model;
  const share = crashShares(CRASH_SPEC[car.model].mass, CRASH_SPEC[model].mass, speed);
  const damage = ctx.session.street.parkedDamage;
  const body = { damage: damage.get(parked.parkedCar.place) ?? 0 };
  const wreck = addDamage(body, share.b, wreckEnergy(model));
  damage.set(parked.parkedCar.place, body.damage);
  ctx.bus.emit("VehicleHit", { vehicleId: parked.id, other: by, energy: share.b, at: { ...parked.position }, struck: true });
  if (wreck) ctx.bus.emit("VehicleWrecked", { vehicleId: parked.id, at: { ...parked.position } });
  return { energy: share.a, other: parked.id, at: { ...parked.position } };
};

/** The damage of the parked car at `place` (`parkedPlace`), handed over to the car she broke it into (and gone from the session's count). */
export const takeParkedDamage = (ctx: SimContext, place: string): number => {
  const damage = ctx.session.street.parkedDamage;
  const taken = damage.get(place) ?? 0;
  damage.delete(place);
  return taken;
};
