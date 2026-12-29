import { VEHICLE_SIZE, bodySpec } from "@seki/core";
import type { SimContext } from "./context";
import { BRAKE, LOOK_ON, type Obstacle, SIDE_ROOM, meets, offWay } from "./police-driver";
import type { LanePath } from "./police-lanes";
import { solidIndexOf } from "./solid-index";
import { type CarState, forwardSpeed } from "./vehicle/state";

/*
 * The cars parked by the street as a unit's driver sees them (G-2150). They are no vehicle and no car with physics but the
 * map's solids (`parkedCar`), a few hundred round her, so the driver did not know of them: it pulled over into one at its
 * way's end and touched one coming out of a corner off its line. Only those near are asked for, of the index of the solids.
 */

/**
 * The room it keeps from a parked car on its way (m), where `SIDE_ROOM` is kept from the others: with that much it stood behind
 * every row by the kerb. Of the map's 711 all but two stand 1.4 m or more off the lines of the lanes, 0.28 m beside a unit in its lane;
 * nearer are one on 3 Maja (1.26 m) and one on Plac Zamkowy (1.36 m). None is laid nearer than `LINE_ROOM` (G-2163).
 */
export const PARKED_ROOM = 0.05;
/** On another level than this (m) it is not on the unit's street. */
const LEVEL = 3;

/** The parked cars within `reach` m of `at` (along x and z). */
export const parkedNear = (ctx: SimContext, at: { readonly x: number; readonly y?: number; readonly z: number }, reach: number): Obstacle[] => {
  const out: Obstacle[] = [];
  for (const e of solidIndexOf(ctx.world).near(at.x - reach, at.z - reach, at.x + reach, at.z + reach, true)) {
    const p = e.parkedCar;
    if (!p || (at.y !== undefined && Math.abs(e.position.y - at.y) > LEVEL)) continue;
    const { width, length } = VEHICLE_SIZE[p.model];
    out.push({ x: e.position.x, z: e.position.z, vx: 0, vz: 0, w: width / 2, l: length / 2, yaw: p.yaw, beside: PARKED_ROOM });
  }
  return out;
};

/** The parked cars `car` reads ahead of it: as far as its driver looks along its way. */
export const parkedAhead = (ctx: SimContext, car: CarState): Obstacle[] => {
  const v = forwardSpeed(car);
  return parkedNear(ctx, car.pos, 2 * LOOK_ON + (v * v) / (2 * BRAKE));
};

/** It moves over in its lane for one at most this far (m), tried every `OVER_STEP`: less than `SIDE_ROOM`, which it keeps from those in the lane beside. */
const OVER_MOST = 0.3;
const OVER_STEP = 0.1;

/** Does `car` leave each of the `parked` ones within its reach the room it keeps from it (`beside`: `PARKED_ROOM`, else `SIDE_ROOM`), `over` m aside of its way: from its tail on, as far as it reads? */
export const clearOfThem = (car: CarState, path: LanePath, along: number, parked: readonly Obstacle[], over = 0): boolean => {
  const { x, z } = bodySpec(car.model).half;
  const v = forwardSpeed(car);
  const to = z + LOOK_ON + (v * v) / (2 * BRAKE);
  for (let d = -z; d <= to && parked.length > 0; d += 0.5) {
    const p = offWay(path, along + d, over);
    if (parked.some((o) => meets(o, p, 0, x + (o.beside ?? SIDE_ROOM)))) return false;
  }
  return true;
};

/**
 * How far aside of its way (m, negative to its left) `car` keeps to be clear of the `parked` ones (`clearOfThem`): 0 with none that
 * near its line, or where moving over in its lane does not do (it stops short of that one, `gapAhead`). One 1.08 m off its
 * line, as on Plac Zamkowy before G-2163, stands 4 cm into a unit's car: it stopped behind it for as long as she was near.
 */
export const overForParked = (car: CarState, path: LanePath, along: number, parked: readonly Obstacle[]): number => {
  if (clearOfThem(car, path, along, parked)) return 0;
  for (let k = 1; k <= Math.round(OVER_MOST / OVER_STEP); k++) for (const over of [-k * OVER_STEP, k * OVER_STEP]) if (clearOfThem(car, path, along, parked, over)) return over;
  return 0;
};
