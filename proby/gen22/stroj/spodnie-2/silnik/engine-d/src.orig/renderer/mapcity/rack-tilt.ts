import { groundY } from "@seki/sim";
import type { PropXform } from "../city-props";
import type { Vec } from "../mesh-sink";
import { type WorldProp, placePoint } from "./prop-batch";

/**
 * A bike parked across a rack's hoops on the ground under its wheels (G-1019): the rack stands
 * where the import measured the ground under its middle and its hoops stay plumb, as the steel
 * ones set in the paving do, but a bike rests on its two tyres, so on a slope it pitches with the
 * ground between them (terrain conforming: the line through the two contact points, as a vehicle
 * on its wheels) instead of standing level with one wheel in the air and the other in the paving.
 * Only the pitch along the bike: it leans on the hoop, so a slope across the rack leaves it upright
 * and only raises or lowers it. Not the lowest point of contact: the Fara's rack by Grodzka stands on a
 * 17-21 % slope, and a level bike sunk to its lowest wheel buries the highest 0.26 m, nearly its radius.
 */

/** The ground under a point of the map (`groundY`, where the rack's own foot was measured). */
export type GroundAt = (x: number, z: number) => number;

/** A parked bike's pitch (radians, its +z end up) and lift (m, its middle over the rack's foot). */
export interface BikeTilt {
  readonly pitch: number;
  readonly lift: number;
}

export const LEVEL: BikeTilt = { pitch: 0, lift: 0 };

/** Half the distance between where a parked bike's tyres touch the ground (the model's 1.1 m wheelbase). */
export const WHEEL_REACH = 0.55;

/** The steepest pitch a parked bike takes (about 17 degrees, a 31 % slope): past it a rack's ground is a step, not a slope. */
export const TILT_LIMIT = 0.3;

/** The tilt of the bike parked at `slot` along a rack's hoops (`RACK_SLOTS`), from the ground under its two wheels. */
export const bikeTilt = (rack: WorldProp, slot: number, ground: GroundAt = groundY): BikeTilt => {
  const front = placePoint(rack, { x: slot, y: 0, z: WHEEL_REACH });
  const back = placePoint(rack, { x: slot, y: 0, z: -WHEEL_REACH });
  const gf = ground(front.x, front.z);
  const gb = ground(back.x, back.z);
  const pitch = Math.max(-TILT_LIMIT, Math.min(TILT_LIMIT, Math.atan2(gf - gb, Math.hypot(front.x - back.x, front.z - back.z))));
  // Against the ground under the rack's middle, not its rounded foot: what the table's foot is off it stays.
  return { pitch, lift: (gf + gb) / 2 - ground(rack.x, rack.z) };
};

/** A point of a bike in the rack's frame (+z its length, about its slot's middle) tilted: turned about x, raised by `lift`. */
export const tiltPoint = (v: Vec, t: BikeTilt, lift = t.lift): Vec => {
  const c = Math.cos(t.pitch);
  const s = Math.sin(t.pitch);
  return { x: v.x, y: lift + v.y * c + v.z * s, z: v.z * c - v.y * s };
};

/** A parked bike's model placed at its slot (`pieceXform`), tilted as `bikeTilt` in the rack's frame. */
export const tiltXform = (xf: PropXform, rack: WorldProp, t: BikeTilt): PropXform => {
  const c = Math.cos(rack.yaw);
  const s = Math.sin(rack.yaw);
  // The rack's frame in the world: its x (across the bikes) and z (along them), as `placePoint` turns them.
  const turn = (a: Vec): Vec => {
    const local = tiltPoint({ x: a.x * c - a.z * s, y: a.y, z: a.x * s + a.z * c }, t, 0);
    return { x: local.x * c + local.z * s, y: local.y, z: -local.x * s + local.z * c };
  };
  const [ax, ay, az] = xf.axes;
  return { origin: { ...xf.origin, y: xf.origin.y + t.lift }, axes: [turn(ax), turn(ay), turn(az)] };
};
