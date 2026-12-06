import { type EntityId, type Vec3, hasFlag, hoverIdleRest, hoverSpec } from "@seki/core";
import type { World } from "miniplex";
import type { Entity } from "../components";
import type { SimContext } from "../context";
import { driveHeightAt } from "../drive-surface";
import { driveModeOf } from "./drive-mode";
import { forwardSpeed, newCar, type CarState } from "./state";
import { placeEntity, sideGap } from "./world-car";

/*
 * Tessen's patrol car standing empty (ADR-0116 §6, stage 3): one car on repulsors at a fixed kerb of
 * Turystyczna, the street that serves Tessen's W-3 on the Nabrzeże (the nearest of its kerbs to the
 * site's vehicle gate where a car stands clear of the traffic's lanes). It is there while its chunk is
 * loaded and nobody took it, as the entities of a chunk are (its state is not saved: a fresh one stands
 * there again, asleep at its idle hover). Taken, it becomes one of her cars (`takePolice` in the vehicle
 * system) and its place stays empty for good (`POLICE_CAR_TAKEN_FLAG`). Its patrols, calls and chase
 * come in stages 4-6; this car has no crew, so only an empty one can be taken (question 5).
 */

/** Its id: above every lane's block of the traffic's (3 000 000 + 32 a route), below the passers-by's (3 980 000). */
export const POLICE_CAR_ID: EntityId = 3_979_000;
/** The prompt of the patrol car she can take (a key of the content catalogs, ADR-0056). */
export const TAKE_POLICE_PROMPT = "prompt.car.takePolice";
/** Raised when she takes it: its place stays empty, also after a load (flags are saved). */
export const POLICE_CAR_TAKEN_FLAG = "police-car-taken:turystyczna";

/**
 * Where it stands: at the right-hand kerb of Turystyczna's eastbound carriageway (12.4 m wide, the
 * traffic's two lanes in its middle: 3.2 m between its middle and the nearest lane's line, more than a
 * passing car's half width, its own and the margin), its nose the way the street runs; 84 m south of
 * W-3's vehicle gate, 100 m from metro A, the district's way in.
 */
export const POLICE_CAR_PLACE = { x: 2584.9, z: 308.2, yaw: 1.47 } as const;

type Car = Entity & { car: CarState };

const at3 = (y = 0): Vec3 => ({ x: POLICE_CAR_PLACE.x, y, z: POLICE_CAR_PLACE.z });

/** The patrol car standing in the world, or null. */
export const policeCarOf = (world: World<Entity>): Car | null => (world.with("car").entities.find((e) => e.id === POLICE_CAR_ID) as Car | undefined) ?? null;

/** True for the patrol car nobody took: none of her cars. */
export const isPoliceCar = (e: { readonly id: EntityId }): boolean => e.id === POLICE_CAR_ID;

/** A fresh patrol car at its place: still, at its idle hover over the road, asleep after its first settling step. */
const standing = (ctx: SimContext): Car => {
  const { x, z, yaw } = POLICE_CAR_PLACE;
  const ground = driveHeightAt(ctx.streamer.ground, x, z);
  const car = newCar("tessen-hover", x, ground, z, yaw);
  car.pos = { ...car.pos, y: ground + hoverIdleRest(hoverSpec("tessen-hover")!) };
  const e = ctx.world.add({ id: POLICE_CAR_ID, position: at3(ground), prevPosition: at3(ground), yaw, prevYaw: yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "tessen-hover", tint: 0 }, car }) as Car;
  placeEntity(e, car);
  e.prevPosition = { ...e.position };
  ctx.streamer.streamedOut.delete(POLICE_CAR_ID);
  return e;
};

/**
 * Keeps the patrol car in the world while its chunk is loaded and nobody took it; with the chunk gone
 * it goes as the chunk's entities go (the renderer's "unloaded"). Outside the map (a test floor) never.
 */
export const keepPoliceCar = (ctx: SimContext): void => {
  const here = policeCarOf(ctx.world);
  const chunk = ctx.streamer.chunkIdAt(at3());
  const wanted = chunk !== "" && ctx.streamer.isLoaded(chunk) && !hasFlag(ctx.state.domain.flags, POLICE_CAR_TAKEN_FLAG);
  if (here && !wanted) {
    ctx.world.remove(here);
    ctx.streamer.streamedOut.add(POLICE_CAR_ID);
  } else if (!here && wanted) standing(ctx);
};

/** How near its side she must be to take it (m), and the most it may move by then (m/s): as a street car (ADR-0116 §6). */
const TAKE_REACH = 2.4;
const TAKE_SPEED = 6;

/** The patrol car she can take: standing empty, slower than 6 m/s, within 2.4 m of its side. */
export const policeCarToTake = (ctx: SimContext, player: Entity): Car | null => {
  const e = policeCarOf(ctx.world);
  if (!e || Math.abs(forwardSpeed(e.car)) > TAKE_SPEED) return null;
  if (Math.abs(player.position.y - driveModeOf(e.car).groundUnder(e.car)) >= 2) return null;
  return sideGap(e.car, player.position) <= TAKE_REACH ? e : null;
};

/**
 * Where her taken patrol car's locator reports it (ADR-0116 §6): the ground under the first of her
 * cars whose locator still runs, null with none.
 */
export const locatedCar = (world: World<Entity>): Vec3 | null => {
  const cars = (world.with("car").entities as Car[]).filter((e) => (e.car.locator ?? 0) > 0).sort((a, b) => a.id - b.id);
  const c = cars[0]?.car;
  return c ? { x: c.pos.x, y: driveModeOf(c).groundUnder(c), z: c.pos.z } : null;
};

/** Runs the locator of a car down by `dt` (s); gone at 0. */
export const runLocator = (car: CarState, dt: number): void => {
  if (car.locator === undefined) return;
  car.locator = Math.max(0, car.locator - dt);
  if (car.locator <= 0) delete car.locator;
};
