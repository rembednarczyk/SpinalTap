import { type VehicleModel, hoverSpec, vehicleSpec } from "@seki/core";
import { restHeight, staticSag } from "./body";
import { type Quat, type V3, add, fromYaw, normalize, qmul, qnormalize, toWorld, v3 } from "./frame";
import { type CarState, WHEELS, isFront, isLeft, mountOf, newCar } from "./state";
import type { CarGround } from "./suspension";

/*
 * A car put down on the floor it drives on (G-1168). The pattern: an engine's spawn onto its collision
 * surface (Unreal's `FindFloor` when a pawn is placed, a vehicle's spawn aligned to the surface under
 * it), here the floor vehicles drive on (`driveHeightAt`) under its four wheels, not the terrain under
 * its middle. Put on the terrain, a car stood under the paving's lift or a set piece's carriageway
 * (Alchemia's ramp) and level on a slope: its springs threw it up and pitched it (v.y 2 m/s, 0.3 rad).
 * Unlike an engine's snap it also tilts the body to the floor's plane under its wheels and starts each
 * spring at its static sag, so the car stands as it would come to rest there.
 */

/** The shortest turn of the world's up onto the unit normal `n` (half-way quaternion of the two). */
const upTo = (n: V3): Quat => qnormalize({ w: 1 + n.y, x: n.z, y: 0, z: -n.x });

/**
 * A car standing still on the floor of `g` under (x, z), heading `yaw`; where floors lie over one
 * another, on the one seen from height `from` (as `driveHeightAt` takes it: a car on P-1's floor under
 * the terrace over it). On wheels, its body on the plane through the floor under its four wheels.
 */
export const carOn = (model: VehicleModel, g: CarGround, x: number, z: number, yaw: number, from = Infinity): CarState => {
  if (hoverSpec(model)) return newCar(model, x, g.heightAt(x, z, from), z, yaw);
  const spec = vehicleSpec(model);
  const heading = fromYaw(yaw);
  const ys = Array.from({ length: WHEELS }, (_, i) => {
    const w = toWorld(heading, mountOf(spec, i));
    return g.heightAt(x + w.x, z + w.z, from);
  });
  const mean = (pick: (i: number) => boolean): number => ys.filter((_, i) => pick(i)).reduce((s, y) => s + y, 0) / 2;
  const front = mean(isFront);
  const rear = mean((i) => !isFront(i));
  // The floor's rise per metre forward and to the right, in the heading's frame (the mounts' x and z).
  const along = (front - rear) / spec.wheelbase;
  const across = (mean((i) => !isLeft(i)) - mean(isLeft)) / spec.track;
  const rearZ = mountOf(spec, WHEELS - 1).z;
  const floor = rear - along * rearZ;
  const q = qmul(heading, upTo(normalize(v3(-across, 1, -along))));
  const car = newCar(model, x, floor, z, yaw);
  car.q = q;
  car.pos = add(v3(x, floor, z), toWorld(q, v3(0, restHeight(spec), 0)));
  // Its springs at the sag it rests on: from none, the first step reads the whole sag as a compression
  // at once and the dampers throw it up (0.4 m/s even on a level floor).
  for (const w of car.wheels) w.compression = staticSag(spec);
  return car;
};
