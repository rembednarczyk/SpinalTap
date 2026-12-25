import { type EntityId, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { Entity } from "../src";
import type { SimContext } from "../src/world/context";
import type { GroundField } from "../src/world/ground";
import { toWorld } from "../src/world/vehicle/frame";
import { BUMP, bumpyGround, lyingNear, runOverLying } from "../src/world/vehicle/run-over";
import { mountOf, newCar } from "../src/world/vehicle/state";
import type { CarGround } from "../src/world/vehicle/car-ground";

/*
 * Someone lying along a steep fall (G-1199), the brink of W-3's basin (1.13) or a bank (0.7): their
 * head and feet lie up and down it with the ground, so a wheel crossing them anywhere along the body
 * feels the bump and strikes, not only within half a metre of the hips. A body is a capsule on the
 * ground (Ericson, "Real-Time Collision Detection" 4.5): its height under a wheel is its axis's at
 * the point nearest the wheel, not its middle's.
 */

/** Off the map, where no paving nor set piece lifts the ground. */
const O = { x: -5000, z: -5000 } as const;
/** Across the body, from its feet (z −0.85) to its head (+0.85): each quarter of it and its two ends. */
const ACROSS = [-0.8, -0.5, -0.2, 0.2, 0.5, 0.8];

/** A ground falling `slope` (m a m) towards −z through O, and the world with someone knocked out on it at O, head up the fall. */
const onSlope = (slope: number) => {
  const h = (_: number, z: number): number => slope * (z - O.z);
  const field = { gridAt: () => null, heightAt: (x: number, z: number) => h(x, z) } as unknown as GroundField;
  const e = { id: 7 as EntityId, body: {}, unconscious: true, position: { x: O.x, y: 0, z: O.z }, yaw: 0 } as unknown as Entity;
  const strikes: number[] = [];
  const ctx = {
    dt: 1 / 60,
    world: { with: () => [e] },
    streamer: { ground: field },
    bus: { emit: (_: string, ev: { wheel: number }) => strikes.push(ev.wheel) },
  } as unknown as SimContext;
  const ground: CarGround = { heightAt: (x, z) => h(x, z) };
  return { h, ctx, ground, strikes };
};

/** A sedan rolled east at 6 m/s across the body on `slope`, its left wheels along z = O.z + `dz`: the wheels that struck, and theirs. */
const across = (slope: number, dz: number) => {
  const { h, ctx, ground, strikes } = onSlope(slope);
  const car = newCar("sedan", O.x - 5, 0, O.z, Math.PI / 2);
  const left = [0, 1, 2, 3].filter((i) => toWorld(car.q, mountOf(vehicleSpec("sedan"), i)).z > 0);
  const z = O.z + dz - toWorld(car.q, mountOf(vehicleSpec("sedan"), left[0]!)).z;
  car.vel = { x: 6, y: 0, z: 0 };
  for (let i = 0; i < 100; i++) {
    const x = car.pos.x + 0.1;
    car.pos = { x, y: h(x, z) + 0.6, z };
    runOverLying(ctx, car, 1 as EntityId, lyingNear(ctx, car), ground, ctx.dt);
  }
  return { left, strikes };
};

describe("someone lying along a steep fall is a bump and a blow along all of the body (G-1199)", () => {
  for (const slope of [0.7, 1.13]) {
    it(`on a fall of ${slope}, a wheel's springs feel the body across each part of it`, () => {
      const { h, ctx, ground } = onSlope(slope);
      const car = newCar("sedan", O.x, 0, O.z, Math.PI / 2);
      const bumpy = bumpyGround(ground, lyingNear(ctx, car));
      const bumps = ACROSS.map((dz) => +(bumpy.heightAt(O.x, O.z + dz) - h(O.x, O.z + dz)).toFixed(2));
      expect(bumps).toEqual(ACROSS.map(() => BUMP.height));
    });

    it(`on a fall of ${slope}, the wheels crossing each part of the body strike it`, () => {
      for (const dz of ACROSS) {
        const { left, strikes } = across(slope, dz);
        expect(strikes, `across at ${dz} m from the hips`).toEqual(expect.arrayContaining(left));
      }
    });
  }
});
