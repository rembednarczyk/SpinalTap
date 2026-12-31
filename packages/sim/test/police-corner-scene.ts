import { offWay, progressOn, pursue } from "../src/world/police-driver";
import { type LanePath, lanePath } from "../src/world/police-lanes";
import { offIts } from "../src/world/police-round";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { v3 } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";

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
/** From (4000, 4000), off the map, north and on along each piece in turn: its length (m) and its curve (1/m, to the right), a point each half metre. */
export const bends = (pieces: readonly (readonly [number, number])[]): LanePath => {
  let [x, z, heading] = [4000, 4000, 0];
  const points: [number, number][] = [[x, z]];
  for (const [length, curve] of pieces)
    for (let d = 0; d < length; d += 0.5) {
      heading += curve / 2;
      [x, z] = [x + Math.sin(heading) / 2, z + Math.cos(heading) / 2];
      points.push([x, z]);
    }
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

export const FLAT: CarGround = { heightAt: () => 0 };
/** A unit on a call drives `path` from 10 m along it at 9 m/s to 8 m short of its end, its car's physics under it: how far to the left and right of it it runs (m), and how long it takes (s). */
export const driveRound = (path: LanePath): { left: number; right: number; seconds: number } => {
  const car = carOn(path, 10, 9);
  const out = { left: 0, right: 0, seconds: 0 };
  for (let along = 10; along < path.length - 8 && out.seconds < 30; out.seconds += 1 / 60) {
    along = progressOn(path, car.pos.x, car.pos.z, along);
    driveCar(car, pursue(car, path, along, 11, Infinity, 0, undefined, true), FLAT, 1 / 60);
    const { side } = offIts(car, path, along);
    [out.left, out.right] = [Math.max(out.left, -side), Math.max(out.right, side)];
  }
  return out;
};
