import { VEHICLE_MODELS, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { Entity } from "../src";
import { BODY_RADIUS } from "../src/content/walker-size";
import { approachPath as approach, doorFacing, stepApproach } from "../src/world/vehicle/door-approach";
import { attitude, toWorld, v3 } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";

/*
 * Her walk to the driver's door (G-1084, verifier's notes of 3.12): from beside the door she went
 * round the car's corner and back (her body stops 0.38 m off its side, inside the 0.45 m the path
 * kept), her heading snapped at the corners and at the door, and she stepped up to the car's floor
 * in one frame as the clip began.
 */

const DT = 1 / 60;
/** Her way to the driver's door with nothing round the car. */
const approachPath = (car: CarState, from: { x: number; y: number; z: number }) => approach(car, from, false, () => true)!;
/** A point of the car's frame (x to its right, z ahead of its middle) in the world, and back. */
const world = (car: CarState, x: number, z: number) => {
  const p = toWorld(car.q, v3(x, 0, z));
  return { x: car.pos.x + p.x, y: 0, z: car.pos.z + p.z };
};
const local = (car: CarState, p: { x: number; z: number }) => {
  const yaw = attitude(car.q).yaw;
  const [dx, dz] = [p.x - car.pos.x, p.z - car.pos.z];
  return { x: dx * Math.cos(yaw) - dz * Math.sin(yaw), z: dx * Math.sin(yaw) + dz * Math.cos(yaw) };
};
const offBox = (car: CarState, p: { x: number; z: number }): number => {
  const h = vehicleSpec(car.model).half;
  const l = local(car, p);
  return Math.hypot(Math.max(0, Math.abs(l.x) - h.x), Math.max(0, Math.abs(l.z) - h.z));
};
/** How near the way from `from` along `path` comes to the car's box (sampled every 2 cm). */
const nearestOnWay = (car: CarState, from: { x: number; z: number }, path: readonly { x: number; z: number }[]): number => {
  let near = Infinity;
  let a = from;
  for (const b of path) {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.02));
    for (let i = 0; i <= n; i++) near = Math.min(near, offBox(car, { x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n }));
    a = b;
  }
  return near;
};
const wayLength = (from: { x: number; z: number }, path: readonly { x: number; z: number }[]): number => {
  let [sum, a] = [0, from];
  for (const b of path) [sum, a] = [sum + Math.hypot(b.x - a.x, b.z - a.z), b];
  return sum;
};

const CARS = VEHICLE_MODELS.flatMap((model) => [0, 1.1, -2.3].map((yaw) => newCar(model, 3, 0, -2, yaw)));

describe("her walk to the driver's door (G-1084)", () => {
  it("goes straight to the door from beside it: no round by the car's corner", () => {
    for (const car of CARS) {
      const h = vehicleSpec(car.model).half;
      for (let k = -1; k <= 1; k += 0.25) {
        // Where she stands after walking up to its left side: her body's radius off it.
        const from = world(car, -h.x - BODY_RADIUS, k * h.z);
        const path = approachPath(car, from);
        expect(path, `${car.model} at ${k}`).toHaveLength(1);
        expect(wayLength(from, path)).toBeLessThan(Math.hypot(h.z * 2, 1.5));
      }
    }
  });

  it("never brings her body nearer the car than it stands, from all round it", () => {
    for (const car of CARS) {
      const h = vehicleSpec(car.model).half;
      for (let a = 0; a < 2 * Math.PI; a += Math.PI / 24) {
        for (const off of [BODY_RADIUS, 0.6, 1.2, 2.4]) {
          // A point `off` from the box in the direction `a` from its middle.
          const [dx, dz] = [Math.sin(a), Math.cos(a)];
          const t = Math.min((h.x + 1e-9) / Math.max(1e-9, Math.abs(dx)), (h.z + 1e-9) / Math.max(1e-9, Math.abs(dz)));
          const edge = { x: dx * t, z: dz * t };
          const from = world(car, edge.x + Math.sign(edge.x) * (Math.abs(edge.x) >= h.x - 1e-6 ? off : 0), edge.z + Math.sign(edge.z) * (Math.abs(edge.z) >= h.z - 1e-6 ? off : 0));
          const path = approachPath(car, from);
          expect(nearestOnWay(car, from, path), `${car.model} from ${a.toFixed(2)} at ${off}`).toBeGreaterThan(Math.min(BODY_RADIUS, offBox(car, from)) - 1e-3);
          // Round the car she walks no farther than its round.
          expect(wayLength(from, path)).toBeLessThan(2 * (h.x + h.z) + 4 * 0.45 + 2.4 + 1.5);
        }
      }
    }
  });

  it("turns at a walker's pace, steps up to the car's floor along the way and stands facing the car at the door", () => {
    for (const car of CARS) {
      const h = vehicleSpec(car.model).half;
      // From ahead of its right front corner, 12 cm under its floor (a kerb, a slope).
      const from = world(car, h.x + 0.8, h.z + 0.8);
      const player = { position: { ...from, y: -0.12 }, yaw: attitude(car.q).yaw + Math.PI, velocity: { x: 0, y: 0, z: 0 } } as Entity;
      const path = approachPath(car, from);
      let [maxTurn, maxRise, steps] = [0, 0, 0];
      while (!stepApproach(player, path, car, DT, 0) && steps < 2000) {
        steps++;
        const yaw = player.yaw;
        const y = player.position.y;
        expect(path.length).toBeGreaterThan(0);
        maxTurn = Math.max(maxTurn, Math.abs(Math.atan2(Math.sin(yaw - (player.prevYaw ?? yaw)), Math.cos(yaw - (player.prevYaw ?? yaw)))));
        maxRise = Math.max(maxRise, Math.abs(y - (player.prevPosition?.y ?? y)));
        player.prevYaw = yaw;
        player.prevPosition = { ...player.position };
      }
      expect(steps, car.model).toBeLessThan(2000);
      // No turn of more than 9 rad/s, no step up of more than a couple of millimetres.
      expect(maxTurn).toBeLessThanOrEqual(9 * DT + 1e-9);
      expect(maxRise).toBeLessThan(0.005);
      expect(player.position.y).toBeCloseTo(0, 9);
      expect(Math.cos(player.yaw - doorFacing(car))).toBeCloseTo(1, 9);
    }
  });
});
