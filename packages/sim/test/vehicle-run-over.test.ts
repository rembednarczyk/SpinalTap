import { vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { freshDowned } from "../src/world/bodies";
import { toWorld } from "../src/world/vehicle/frame";
import { mountOf } from "../src/world/vehicle/state";
import { atTheWheel, crimes, press, record, roll, walker } from "./strike-helpers";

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
});
