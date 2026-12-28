import { VEHICLE_SIZE } from "@seki/core";
import type { SimContext } from "./context";
import { BRAKE, LOOK_ON, type Obstacle } from "./police-driver";
import { solidIndexOf } from "./solid-index";
import { type CarState, forwardSpeed } from "./vehicle/state";

/*
 * The cars parked by the street as a unit's driver sees them (G-2150). They are no vehicle and no car with physics but the
 * map's solids (`parkedCar`), a few hundred round her, so the driver did not know of them: it pulled over into one at its
 * way's end and touched one coming out of a corner off its line. Only those near are asked for, of the index of the solids.
 */

/**
 * The room it keeps from a parked car on its way (m), where `SIDE_ROOM` is kept from the others: one stands 1.4 m off the
 * lane's middle line at the least (`LANE_CLEAR`), 0.28 m beside a unit in it. With `SIDE_ROOM` it stood behind every row by the kerb.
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
