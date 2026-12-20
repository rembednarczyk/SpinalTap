import { CRASH_SPEC, type EntityId, VEHICLE_SIZE, type Vec3, crashShares, wallEnergy, wreckEnergy } from "@seki/core";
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

/**
 * The parked car of the street that the body, just pushed off the solids, touches, the nearest to it if two, and the
 * way out of its footprint at the touching circle (unit, x and z): a wall the body met in the same step pushes along
 * its own way, not this one (G-1750).
 */
const parkedTouched = (ctx: SimContext, car: CarState): { e: ParkedEntity; out: { x: number; z: number } } | null => {
  let best: { e: ParkedEntity; gap: number; out: { x: number; z: number } } | null = null;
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
      const [fwd, lat] = [x * tx + z * tz, x * tz - z * tx];
      const along = Math.max(Math.abs(fwd) - length / 2, 0);
      const across = Math.max(Math.abs(lat) - width / 2, 0);
      const gap = Math.hypot(along, across) - c.r;
      if (gap > TOUCH || (best && gap >= best.gap)) continue;
      // Off the footprint from its nearest point; a centre within it, out by its nearer side (as `collideTraffic`).
      const inside = along === 0 && across === 0;
      const lengthwise = inside ? length / 2 - Math.abs(fwd) < width / 2 - Math.abs(lat) : false;
      const f = inside ? (lengthwise ? Math.sign(fwd) || 1 : 0) : Math.sign(fwd) * along;
      const l = inside ? (lengthwise ? 0 : Math.sign(lat) || 1) : Math.sign(lat) * across;
      const n = Math.hypot(f, l);
      best = { e, gap, out: { x: (f * tx + l * tz) / n, z: (f * tz - l * tx) / n } };
    }
  }
  return best ? { e: best.e, out: best.out } : null;
};

/**
 * The car `by`'s crash into the solids, `wall` (m/s) taken off its velocity `before` them, if it is into a parked car
 * past `hit` (m/s, the hit's threshold): the parked one's share of the energy added to its damage in the session, its
 * `VehicleHit`, struck, before the car's (ADR-0130 §5: the app plays one sound for the two shares) and its
 * `VehicleWrecked` once its count reaches a wreck's; the car's energy (J), the parked car's entity, where it
 * stands and the speed it was hit at returned for the car's own hit and her deed. Null when what it hit is no parked car (a wall's whole energy then). Wedged by a wall and a parked
 * car in one step (G-1750), the parked one is hit at no more than the car's closing speed on it, the rest of the
 * speed lost into the solids a wall's: the car's share of the one and a wall's whole energy of the other.
 */
export const crashIntoParked = (
  ctx: SimContext,
  car: CarState,
  by: EntityId,
  hit: { readonly wall: number; readonly before: Vec3; readonly past: number },
): { energy: number; other: EntityId; at: Vec3; speed: number } | null => {
  const touched = parkedTouched(ctx, car);
  if (!touched) return null;
  const closing = -(hit.before.x * touched.out.x + hit.before.z * touched.out.z);
  const speed = Math.min(hit.wall, closing);
  if (speed <= hit.past) return null;
  const parked = touched.e;
  const model = parked.parkedCar.model;
  const share = crashShares(CRASH_SPEC[car.model].mass, CRASH_SPEC[model].mass, speed);
  const damage = ctx.session.street.parkedDamage;
  const body = { damage: damage.get(parked.parkedCar.place) ?? 0 };
  const wreck = addDamage(body, share.b, wreckEnergy(model));
  damage.set(parked.parkedCar.place, body.damage);
  ctx.bus.emit("VehicleHit", { vehicleId: parked.id, other: by, energy: share.b, at: { ...parked.position }, struck: true });
  if (wreck) ctx.bus.emit("VehicleWrecked", { vehicleId: parked.id, at: { ...parked.position } });
  // ½ m v² is the speeds' squares': what the parked car does not take of the lost speed's square went into a wall.
  const rest = speed < hit.wall ? wallEnergy(car.model, Math.sqrt(hit.wall * hit.wall - speed * speed)) : 0;
  return { energy: share.a + rest, other: parked.id, at: { ...parked.position }, speed };
};

/** The damage of the parked car at `place` (`parkedPlace`), handed over to the car she broke it into (and gone from the session's count). */
export const takeParkedDamage = (ctx: SimContext, place: string): number => {
  const damage = ctx.session.street.parkedDamage;
  const taken = damage.get(place) ?? 0;
  damage.delete(place);
  return taken;
};
