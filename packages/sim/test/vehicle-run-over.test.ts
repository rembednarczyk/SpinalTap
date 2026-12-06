import { vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { freshDowned } from "../src/world/bodies";
import { toWorld } from "../src/world/vehicle/frame";
import { isLying } from "../src/world/vehicle/run-over";
import { mountOf, newCar } from "../src/world/vehicle/state";
import { phaseOf } from "../src/world/vehicle/strike-run";
import { atTheWheel, crimes, press, record, roll, untilStrike, walker } from "./strike-helpers";

/*
 * Round 2 of ADR-0118 after the verifier of #1427: a wheel strikes only rolling onto the lying (a
 * car standing or asleep by or on a body strikes nobody), a figure getting up is no longer lying (the
 * car's body strikes it anew), and a struck resident of the crowd is drawn as a full character.
 */

describe("the wheels over the lying, round 2 (ADR-0118)", () => {
  it("a car standing or asleep by someone lying under its wheel strikes nobody; rolling on, only the wheel coming onto them does", () => {
    for (const asleep of [false, true]) {
      const { sim, car } = atTheWheel(asleep ? 2 : 1);
      roll(car, 0);
      if (asleep) sim.session.driving = null;
      for (let i = 0; i < 90; i++) sim.step();
      expect(car.car.asleep).toBe(asleep);
      // Knocked out across the front left wheel, its axis under the tyre.
      const m = toWorld(car.car.q, mountOf(vehicleSpec("sedan"), 0));
      const at = { x: car.car.pos.x + m.x, y: car.position.y, z: car.car.pos.z + m.z };
      const body = walker(sim, at, { yaw: car.yaw + Math.PI / 2, unconscious: true, downed: freshDowned(at, false) });
      const over = record(sim, "VehicleRanOverBody");
      const seen = crimes(sim);
      for (let i = 0; i < 60; i++) sim.step();
      expect(over, asleep ? "asleep" : "standing").toEqual([]);
      expect(body.health!.current).toBe(100);
      expect(seen).toEqual([]);
      if (asleep) continue;
      // Rolling on at walking pace: the front wheel goes off the body, the rear one onto it.
      roll(car, 1.5);
      for (let i = 0; i < 150; i++) sim.step(press({ moveZ: 0.2 }));
      expect(over.map((o) => o.wheel)).toEqual([2]);
    }
  });

  it("someone getting up from a throw is no longer lying: no wheel's blow, the car's body strikes them anew", () => {
    for (const seed of [5, 6, 7]) {
      const { sim, car, ahead } = atTheWheel(seed);
      const w = walker(sim, ahead(9));
      const hits = record(sim, "VehicleRanOver");
      roll(car, 25 / 3.6);
      untilStrike(sim, car, hits);
      if (w.struck!.run!.fatal) continue;
      roll(car, 0);
      for (let i = 0; i < 60 * 6 && w.struck && phaseOf(w.struck.run!) !== "getup"; i++) sim.step(press({ moveZ: -1 }));
      expect(phaseOf(w.struck!.run!)).toBe("getup");
      expect(isLying(w)).toBe(false);
      // A car coming at them from 4 m behind at 6 m/s.
      const yaw = car.yaw;
      const from = { x: w.position.x - Math.sin(yaw) * 4, z: w.position.z - Math.cos(yaw) * 4 };
      car.car = newCar("sedan", from.x, w.position.y, from.z, yaw);
      roll(car, 6);
      const over = record(sim, "VehicleRanOverBody");
      for (let i = 0; i < 50 && hits.length < 2; i++) sim.step(press({ moveZ: 0.3 }));
      expect(hits.map((h) => h.victim)).toEqual([w.id, w.id]);
      expect(over.filter((o) => o.body === w.id)).toEqual([]);
      return;
    }
    throw new Error("everyone of three killed at 25 km/h");
  });
});
