import { offWay } from "../src/world/police-driver";
import { type LanePath, lanePath } from "../src/world/police-lanes";
import { v3 } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";

/* A corner of a lane made for a test, and a unit's car on it (G-1803, G-2137): what its driver does there, with no game round it. */

/** Straight north for 40 m, a quarter round to the right of `r` m, on east for 40 m. */
export const corner = (r: number): LanePath => {
  const straight = Array.from({ length: 41 }, (_, k): [number, number] => [0, k]);
  const n = Math.ceil((Math.PI / 2) * r * 4);
  const arc = Array.from({ length: n }, (_, k): [number, number] => [r - r * Math.cos((Math.PI / 2 / n) * (k + 1)), 40 + r * Math.sin((Math.PI / 2 / n) * (k + 1))]);
  const on = Array.from({ length: 40 }, (_, k): [number, number] => [r + k + 1, 40 + r]);
  const points = [...straight, ...arc, ...on];
  return lanePath(points, points.map(() => 12));
};
/** A unit's car `s` m along `path`, `side` m to the right of it, turned `yaw` off it to the right, at `v` m/s. */
export const carOn = (path: LanePath, s: number, v: number, side = 0, yaw = 0): CarState => {
  const p = offWay(path, s, side);
  const heading = Math.atan2(p.tx, p.tz) + yaw;
  const car = newCar("tessen-hover", p.x, 0, p.z, heading);
  car.vel = v3(Math.sin(heading) * v, 0, Math.cos(heading) * v);
  return car;
};
