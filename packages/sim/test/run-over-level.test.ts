import type { EntityId } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { Entity } from "../src";
import { W3_WATER_Y } from "../src/content/tessen-w3/site";
import { freshDowned } from "../src/world/bodies";
import type { SimContext } from "../src/world/context";
import { driveHeightAt, lowestDriveHeightAt, roadHeightAt } from "../src/world/drive-surface";
import type { GroundField } from "../src/world/ground";
import { type Lying, runOverLying } from "../src/world/vehicle/run-over";
import { newCar } from "../src/world/vehicle/state";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { placeEntity } from "../src/world/vehicle/world-car";
import { carAt, teleportPlayer } from "./helpers";
import { atTheWheel, press, record, roll, walker } from "./strike-helpers";

/*
 * A wheel strikes the lying only on its own floor (G-1196): over the bed of W-3's basin a metre
 * under the water the cars drive on, or on the viaduct of Zamkowa over Podwale, the body under it
 * is no bump for its springs (`bumpyGround`) and no wheel rolls onto it. On its floor it is, also
 * up a ramp and over a kerb.
 */

type P = { readonly x: number; readonly z: number };
/** Zamkowa's deck, south-west across Podwale (the ways of flight-chase.test.ts); Podwale under it at their crossing. */
const ZAMKOWA: readonly [P, P] = [
  { x: 758.5, z: 183.1 },
  { x: 732.6, z: 157 },
];
const UNDER_ZAMKOWA: P = { x: 744.2, z: 168.7 };
/** East over W-3's basin, on its water (strike-water.test.ts's probe), over a body on its bed. */
const W3: readonly [P, P] = [
  { x: 2520, z: 465 },
  { x: 2560, z: 465 },
];
const IN_W3: P = { x: 2530, z: 465 };

/**
 * Her car put on the floor 6 m before `body` along a-b and rolled at 6 m/s over someone knocked out
 * across its way at the height `floor` gives there; the wheels' strikes, their health, how far past them it got.
 */
const overBody = (seed: number, [a, b]: readonly [P, P], body: P, floor: (g: GroundField, x: number, z: number) => number) => {
  const { sim, car } = atTheWheel(seed);
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const u = { x: (b.x - a.x) / len, z: (b.z - a.z) / len };
  const yaw = Math.atan2(u.x, u.z);
  const start = { x: body.x - u.x * 6, z: body.z - u.z * 6 };
  teleportPlayer(sim, { x: start.x, y: 0, z: start.z }, yaw);
  sim.step();
  car.car = carAt(sim, "sedan", start.x, start.z, yaw);
  car.yaw = yaw;
  placeEntity(car, car.car);
  const at = { x: body.x, y: floor(sim.streamer.ground, body.x, body.z), z: body.z };
  const w = walker(sim, at, { yaw: yaw + Math.PI / 2, unconscious: true, downed: freshDowned(at, false) });
  const over = record(sim, "VehicleRanOverBody");
  roll(car, 6);
  for (let i = 0; i < 100; i++) sim.step(press({ moveZ: 0.3 }));
  const past = (car.car.pos.x - body.x) * u.x + (car.car.pos.z - body.z) * u.z;
  return { wheels: over.map((o) => o.wheel), health: w.health!.current, past, carY: car.car.pos.y, bodyY: w.position.y };
};

describe("a wheel strikes the lying only on its own floor (G-1196)", () => {
  it("on W-3's water over a body on the bed under it, and on Zamkowa's deck over one on Podwale, no wheel strikes (seeds 1..3)", () => {
    for (const seed of [1, 2, 3]) {
      const basin = overBody(seed, W3, IN_W3, (g, x, z) => roadHeightAt(g, x, z));
      expect(W3_WATER_Y - basin.bodyY, `W-3 seed ${seed}: the body on the bed, under the water`).toBeGreaterThan(0.8);
      expect(basin.carY, `W-3 seed ${seed}: the car on the water`).toBeGreaterThan(W3_WATER_Y);
      expect(basin.past, `W-3 seed ${seed}`).toBeGreaterThan(2);
      expect(basin.wheels, `W-3 seed ${seed}`).toEqual([]);
      expect(basin.health, `W-3 seed ${seed}`).toBe(100);
      const viaduct = overBody(seed, ZAMKOWA, UNDER_ZAMKOWA, (g, x, z) => lowestDriveHeightAt(g, x, z));
      expect(viaduct.carY - viaduct.bodyY, `Zamkowa seed ${seed}: the body on Podwale, under the deck`).toBeGreaterThan(3);
      expect(viaduct.past, `Zamkowa seed ${seed}`).toBeGreaterThan(2);
      expect(viaduct.wheels, `Zamkowa seed ${seed}`).toEqual([]);
      expect(viaduct.health, `Zamkowa seed ${seed}`).toBe(100);
    }
  });

  it("on Zamkowa's deck over a body lying on it, each wheel rolls onto it", () => {
    const deck = overBody(1, ZAMKOWA, UNDER_ZAMKOWA, (g, x, z) => driveHeightAt(g, x, z));
    expect(deck.past).toBeGreaterThan(2);
    expect([...deck.wheels].sort()).toEqual([0, 1, 2, 3]);
  });

  /** The wheels of a sedan rolled north at 6 m/s (0.1 m a step) from 5 m south over someone lying across x at z = 0 on the floor `bodyY`, over the ground `h`. */
  const wheelsOver = (h: (x: number, z: number) => number, bodyY: number): number[] => {
    const wheels: number[] = [];
    const ctx = { dt: 1 / 60, bus: { emit: (_: string, e: { wheel: number }) => wheels.push(e.wheel) } } as unknown as SimContext;
    const e = { id: 7 as EntityId, position: { x: 0, y: bodyY, z: 0 } } as Entity;
    const lying: Lying[] = [{ e, a: { x: -0.85, z: 0 }, b: { x: 0.85, z: 0 }, y: bodyY, ya: bodyY, yb: bodyY }];
    const ground: CarGround = { heightAt: (x, z) => h(x, z) };
    const car = newCar("sedan", 0, h(0, -5), -5, 0);
    car.vel = { x: 0, y: 0, z: 6 };
    for (let i = 0; i < 120; i++) {
      const z = car.pos.z + 0.1;
      car.pos = { x: 0, y: h(0, z) + 0.6, z };
      runOverLying(ctx, car, 1 as EntityId, lying, ground, ctx.dt);
    }
    return wheels.sort();
  };

  it("on its floor up a ramp and over a kerb each wheel strikes; over a floor a metre or a deck off it, none does", () => {
    // Up a ramp of 1 in 4, the body on it.
    expect(wheelsOver((_, z) => 0.25 * z, 0)).toEqual([0, 1, 2, 3]);
    // Off the road over a kerb of 15 cm onto the pavement, the body on its edge, and the other way.
    expect(wheelsOver((_, z) => (z > -0.1 ? 0.15 : 0), 0.15)).toEqual([0, 1, 2, 3]);
    expect(wheelsOver((_, z) => (z < -0.1 ? 0.15 : 0), 0)).toEqual([0, 1, 2, 3]);
    // Over open water a metre over the bed, over a deck 6 m over the road, and on the road under a body on the deck.
    expect(wheelsOver(() => 0, -1)).toEqual([]);
    expect(wheelsOver(() => 6, 0)).toEqual([]);
    expect(wheelsOver(() => 0, 6)).toEqual([]);
  });
});
