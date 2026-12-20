import { CRASH_SPEC, type DomainEvents, EMPTY_INPUT, type InputFrame, VEHICLE_SIZE, bodySpec, crashShares, wallEnergy, wreckEnergy } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import type { SimContext } from "../src/world/context";
import type { Entity } from "../src/world/components";
import { crashIntoParked } from "../src/world/vehicle/parked-crash";
import { nextCarId } from "../src/world/vehicle/saved-cars";
import type { CarState } from "../src/world/vehicle/state";
import { carAt, teleportPlayer } from "./helpers";

/*
 * A car wedged by a wall and a parked car in one step (G-1750): the parked one is hit at no more than the car's
 * closing speed on it nor more than the speed lost into the solids, the rest of that speed a wall's. A car along the
 * parked one's side into the wall in front of both takes the same hit as with no parked car by it, 2, 4 and 6 cm off
 * its side. A car closing on the parked one 2 cm off it hits it, 6 cm off (past the 5 cm its touch reaches,
 * `TOUCH`) does not.
 */
type Car = Entity & { car: CarState };

const PLACE = "g1750";
const [W, L] = [VEHICLE_SIZE.sedan.width, VEHICLE_SIZE.sedan.length];
const R = bodySpec("sedan").half.x;
// Open paving east of the street tests' start, clear of the square's benches and posts.
const SPOT = ground(78, -56);
const [X0, Z0, Y0] = [SPOT.x, SPOT.z, SPOT.y];
const still = { prevPosition: { x: X0, y: Y0, z: Z0 }, yaw: 0, prevYaw: 0, pitch: 0 };

const ctxOf = (sim: Simulation): SimContext => (sim as unknown as { context(i: InputFrame): SimContext }).context(EMPTY_INPUT);

/** A sedan parked on the square heading +z (yaw 0), and if `wall`, a wall across its nose; she 15 m off. */
const scene = (parked: boolean, wall: boolean): Simulation => {
  const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  teleportPlayer(sim, { x: X0 + 15, y: Y0 + 0.05, z: Z0 - 15 }, 0);
  sim.step();
  if (parked) {
    const solid = { min: { x: X0 - W / 2, y: Y0, z: Z0 - L / 2 }, max: { x: X0 + W / 2, y: Y0 + 1.45, z: Z0 + L / 2 } };
    sim.world.add({ ...still, id: nextCarId(sim.world), position: { x: X0, y: Y0, z: Z0 }, solid, parkedCar: { place: PLACE, model: "sedan", tint: 0, yaw: 0 } });
  }
  if (wall) {
    const solid = { min: { x: X0 - 6, y: Y0 - 0.5, z: Z0 + L / 2 }, max: { x: X0 + 3, y: Y0 + 3, z: Z0 + L / 2 + 0.6 } };
    sim.world.add({ ...still, id: nextCarId(sim.world), position: { x: X0 - 1.5, y: Y0, z: Z0 + L / 2 + 0.3 }, solid });
  }
  return sim;
};

/** A sedan by the parked one's left side, `gap` off it, straight on into the wall at 40 km/h: its damage and the struck hits. */
const alongInto = (gap: number, parked: boolean): { damage: number; struck: DomainEvents["VehicleHit"][]; counted: number | undefined } => {
  const sim = scene(parked, true);
  const hits: DomainEvents["VehicleHit"][] = [];
  sim.bus.on("VehicleHit", (h) => hits.push(h));
  const car = carAt(sim, "sedan", X0 - W / 2 - gap - R, Z0 + L / 2 - 0.25 - bodySpec("sedan").half.z, 0);
  // Its body over the floor's tilt is set off where it was asked for: the gap to the parked car exact.
  car.pos = { ...car.pos, x: X0 - W / 2 - gap - R };
  car.vel = { x: 0, y: 0, z: 40 / 3.6 };
  const at = { ...car.pos };
  const e = sim.world.add({ ...still, id: nextCarId(sim.world), position: { ...at }, prevPosition: { ...at }, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Car;
  for (let i = 0; i < 10; i++) sim.step();
  return { damage: e.car.damage, struck: hits.filter((h) => h.struck), counted: sim.session.street.parkedDamage.get(PLACE) };
};

describe("a car wedged by a wall and a parked car (G-1750)", () => {
  it("takes a wall's whole hit along the parked car's side into the wall, and the parked one nothing", () => {
    for (const gap of [0.02, 0.04, 0.06]) {
      // The same car and wall with no parked car by it: 40 km/h into a wall, about a fifth of a sedan's wreck (40 / 87.6)².
      const alone = alongInto(gap, false);
      expect(alone.damage).toBeGreaterThan(0.1);
      const wedged = alongInto(gap, true);
      expect(wedged.struck).toEqual([]);
      expect(wedged.counted).toBeUndefined();
      expect(wedged.damage).toBeCloseTo(alone.damage, 9);
    }
  });

  /** A sedan touching the parked one's left side `gap` off (below 0, into it), its crash into the solids `wall` (m/s) from `before`. */
  const touching = (before: { x: number; z: number }, wall: number, gap = 0.02) => {
    const sim = scene(true, false);
    const car = carAt(sim, "sedan", X0 - W / 2 - gap - R, Z0, 0);
    car.pos = { ...car.pos, x: X0 - W / 2 - gap - R };
    const out = crashIntoParked(ctxOf(sim), car, 999, { wall, before: { x: before.x, y: 0, z: before.z }, past: 2.5 });
    return { out, counted: sim.session.street.parkedDamage.get(PLACE) };
  };
  const [m] = [CRASH_SPEC.sedan.mass];

  it("hits the parked car at the car's closing speed on it, the rest of the lost speed a wall's", () => {
    // 3 m/s at the parked car's side, 10 m/s on into a wall ahead: 10.4 m/s lost into the solids.
    const { out, counted } = touching({ x: 3, z: 10 }, 10.4);
    const share = crashShares(m, m, 3);
    expect(out!.energy).toBeCloseTo(share.a + wallEnergy("sedan", Math.sqrt(10.4 * 10.4 - 9)), 6);
    expect(counted).toBeCloseTo(share.b / wreckEnergy("sedan"), 9);
    // Its circles' centres within the footprint (pushed off a solid shaped unlike it): out by the nearer side, the same.
    const into = touching({ x: 3, z: 10 }, 10.4, -R - 0.3);
    expect(into.out!.energy).toBeCloseTo(out!.energy, 6);
    expect(into.counted).toBeCloseTo(counted!, 9);
    // Past the 5 cm its touch reaches: no crash into it, the whole a wall's.
    const off = touching({ x: 3, z: 10 }, 10.4, 0.06);
    expect(off.out).toBeNull();
    expect(off.counted).toBeUndefined();
    // Closing below a hit's threshold: no crash into it, the whole a wall's.
    const brush = touching({ x: 2, z: 10 }, 10.2);
    expect(brush.out).toBeNull();
    expect(brush.counted).toBeUndefined();
  });

  it("shares a crash straight into the parked car alone as before", () => {
    const { out, counted } = touching({ x: 10, z: 0 }, 10);
    const share = crashShares(m, m, 10);
    expect(out!.energy).toBeCloseTo(share.a, 6);
    expect(counted).toBeCloseTo(share.b / wreckEnergy("sedan"), 9);
    // Less lost into the solids than its closing speed on it (into its back, grazing a wall by her side): hit at what
    // was lost, no rest a wall's.
    const graze = touching({ x: 10, z: 0 }, 6);
    const lost = crashShares(m, m, 6);
    expect(graze.out!.energy).toBeCloseTo(lost.a, 6);
    expect(graze.counted).toBeCloseTo(lost.b / wreckEnergy("sedan"), 9);
  });
});
