import { type EntityId, bodySpec } from "@seki/core";
import type { Entity } from "../world/components";
import type { SimContext } from "../world/context";
import { driveHeightAt } from "../world/drive-surface";
import { BEND_STEP, BRAKE, type Obstacle, SIDE_ROOM, STOP_GAP, bendSpeed, gapAhead, meets, poseOn } from "../world/police-driver";
import { tessenHunts } from "../world/police-chase";
import { clearOfThem, parkedAhead } from "../world/police-parked";
import { PATROL_RADIUS } from "../world/police-patrol";
import { deserted } from "../world/police-seats";
import type { PoliceStage, PoliceUnit } from "../world/police-unit";
import { v3 } from "../world/vehicle/frame";
import { type CarState, newCar } from "../world/vehicle/state";
import { placeEntity } from "../world/vehicle/world-car";
import { type Flat, flat, watched } from "./police-answer";

/*
 * A unit on a call and its body on the board (ADR-0116 §4, H4): the car with physics it is within reach of the player, or
 * none, and where it is either way. It comes on the board and goes off it here alone (`stepBody`, `giveUpBody`), so only
 * here is the time it keeps off it (`ghost`) written.
 */

/** Having given up its body stuck, it drives on unseen this long (s). */
const GHOST = 5;

/** A unit's car while it has its body. */
export type UnitCar = Entity & { car: CarState };

/** The unit's car, or null with no body. */
export const carOf = (ctx: SimContext, id: EntityId): UnitCar | null => (ctx.world.with("car").entities.find((e) => e.id === id) as UnitCar | undefined) ?? null;

/** Where a unit is now: its car's, or its way's at its place along it with none. */
export const spotOf = (ctx: SimContext, u: PoliceUnit): Flat => carOf(ctx, u.id)?.car.pos ?? poseOn(u.path, u.along);

/** The stages a unit stands parked in. */
const PARKED: readonly PoliceStage[] = ["arrive", "dismount", "engage", "remount"];
/** Does it stand at its place, or with nobody left to drive it? */
export const standsParked = (u: PoliceUnit): boolean => PARKED.includes(u.stage) || deserted(u);

/** Where the unit stands parked, and which way: its car's, or its way's at its place along it with none. */
export const parkedOf = (ctx: SimContext, u: PoliceUnit): Flat & { yaw: number } => {
  const e = carOf(ctx, u.id);
  if (e) return { x: e.position.x, z: e.position.z, yaw: e.yaw };
  const p = poseOn(u.path, u.along);
  return { x: p.x, z: p.z, yaw: Math.atan2(p.tx, p.tz) };
};

/** A unit's car at its place on its way, at `speed` along it. */
const carOn = (ctx: SimContext, u: PoliceUnit, speed: number): CarState => {
  const p = poseOn(u.path, u.along);
  const car = newCar("tessen-hover", p.x, driveHeightAt(ctx.streamer.ground, p.x, p.z), p.z, Math.atan2(p.tx, p.tz));
  car.vel = v3(p.tx * speed, 0, p.tz * speed);
  return car;
};

/** From its tail on it comes on the board clear of the traffic, by the room it keeps beside its way, now and as both drive on for these seconds. */
const COMING_UP = [0, 0.5, 1] as const;

/**
 * The speed it comes on the board at (m/s), `speed` at most: what it can stop from behind the traffic on its way, and
 * take the bends ahead at: at its siren's pace just short of Grafa's corner it ran 16 m wide of it, into those waiting there (11 kJ). Null
 * where one of the traffic's stands in its place or is about to drive into it (G-1803): it came on in one, up to 42 kJ. Nor
 * just short of a car parked a little into its way (G-2150): on its line there, it touched that one before it had moved over.
 */
const comesOnAt = (ctx: SimContext, u: PoliceUnit, speed: number): number | null => {
  const car = carOn(ctx, u, speed);
  const traffic = ctx.world.with("vehicle").entities.map((v): Obstacle => {
    const { v: pace, half } = v.vehicle;
    return { x: v.position.x, z: v.position.z, vx: Math.sin(v.yaw) * pace, vz: Math.cos(v.yaw) * pace, w: half.w, l: half.l, yaw: v.yaw };
  });
  const gap = gapAhead(car, u.path, u.along, traffic);
  if (gap <= 0 || !clearOfThem(car, u.path, u.along, parkedAhead(ctx, car))) return null;
  const at = Math.min(speed, bendSpeed(u.path, u.along, speed, BEND_STEP, true), Math.sqrt(2 * BRAKE * Math.max(0, gap - STOP_GAP)));
  const half = bodySpec(car.model).half;
  const here = poseOn(u.path, u.along);
  for (const t of COMING_UP)
    for (let d = -half.z; d <= 0; d += 0.5) {
      const p = { x: here.x + here.tx * (d + at * t), z: here.z + here.tz * (d + at * t) };
      if (traffic.some((o) => meets(o, p, t, half.x + SIDE_ROOM))) return null;
    }
  return at;
};

/** Its body on the board at `speed` at most, where the traffic leaves it room (`comesOnAt`); else none yet, and it is on along its way without. On Tessen's hunt at `speed`, as ever. */
export const comeOn = (ctx: SimContext, u: PoliceUnit, speed: number): void => {
  const at = tessenHunts(ctx.state.domain.heat) ? speed : comesOnAt(ctx, u, speed);
  if (at !== null) embody(ctx, u, at);
};

/** The unit's car with physics at its place on its way, at `speed` along it: its body, its driver at the stick. */
export const embody = (ctx: SimContext, u: PoliceUnit, speed: number): UnitCar => {
  const p = poseOn(u.path, u.along);
  const yaw = Math.atan2(p.tx, p.tz);
  const car = carOn(ctx, u, speed);
  const at = { x: p.x, y: driveHeightAt(ctx.streamer.ground, p.x, p.z), z: p.z };
  const velocity = { x: p.tx * speed, y: 0, z: p.tz * speed };
  const e = ctx.world.add({ id: u.id, position: at, prevPosition: at, yaw, prevYaw: yaw, pitch: 0, velocity, view: { kind: "vehicle", model: "tessen-hover", tint: 0 }, car, police: u }) as UnitCar;
  placeEntity(e, car);
  e.prevPosition = { ...e.position };
  ctx.streamer.streamedOut.delete(u.id);
  [u.aside, u.blocked, u.unseen] = [0, 0, 0];
  return e;
};

/** Its body off the board; the unit is on along its way with none. */
export const disembody = (ctx: SimContext, e: UnitCar): void => {
  ctx.world.remove(e);
  ctx.streamer.streamedOut.add(e.id);
};

/** Stuck unseen, it gives up its body, for `GHOST` at least. */
export const giveUpBody = (ctx: SimContext, u: PoliceUnit, e: UnitCar): void => {
  disembody(ctx, e);
  u.ghost = GHOST;
};

/** Its body come or gone with the player's distance (LOD), only out of her sight, coming at `speed` along its way: the one it has now. */
export const stepBody = (ctx: SimContext, player: Entity | null, u: PoliceUnit, here: Flat, speed: number, dt: number): UnitCar | null => {
  const was = carOf(ctx, u.id);
  u.ghost = Math.max(0, u.ghost - dt);
  // The ground is the map's everywhere (as under the traffic's cars); the solids are the loaded chunks', round her: the lanes keep clear of the buildings.
  const near = player !== null && flat(here, player.position) <= PATROL_RADIUS;
  if (was && !near && !watched(ctx, player, here)) disembody(ctx, was);
  else if (!was && near && u.ghost <= 0 && !watched(ctx, player, here)) comeOn(ctx, u, speed);
  return carOf(ctx, u.id);
};
