import { vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { RenderSync } from "../src";
import { freshDowned } from "../src/world/bodies";
import { toWorld } from "../src/world/vehicle/frame";
import { isLying } from "../src/world/vehicle/run-over";
import { mountOf } from "../src/world/vehicle/state";
import { phaseOf } from "../src/world/vehicle/strike-run";
import { carAt } from "./helpers";
import { atTheWheel, crimes, port, press, record, roll, untilStrike, walker } from "./strike-helpers";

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
      car.car = carAt(sim, "sedan", from.x, from.z, yaw, w.position.y);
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

describe("a struck resident of the crowd (ADR-0118, ADR-0041)", () => {
  it("is drawn as a full character from the blow on: its throw, its lying, and killed, its fall", () => {
    for (const seed of [1, 2, 3]) {
      const { sim, car, ahead } = atTheWheel(seed);
      const at = ahead(14);
      const w = walker(sim, at, {
        health: undefined,
        view: { kind: "crowd", look: 77, umbrella: true },
        faction: "civilians",
        civilian: { home: at },
        passerby: { chunk: "test", index: 0, goal: at, yaw: 0, activity: "talk", waypoint: null, repath: 0 },
      });
      delete w.health;
      const id = w.id;
      const { p, transforms, told } = port();
      const sync = new RenderSync(p);
      sync.sync(sim.world, 1);
      expect(told.get(w.id)).toEqual([{ spawn: { kind: "crowd", look: 77, umbrella: true } }]);
      const hits = record(sim, "VehicleRanOver");
      roll(car, 100 / 3.6);
      untilStrike(sim, car, hits);
      sync.sync(sim.world, 1);
      // At once the other picture: the crowd's puppet goes (no fall), a civilian of the same look comes.
      expect(told.get(w.id)).toEqual([{ spawn: { kind: "crowd", look: 77, umbrella: true } }, { despawn: "unloaded" }, { spawn: { kind: "npc", preset: "civilian", look: 77, umbrella: true } }]);
      for (let i = 0; i < 60 * 6 && sim.world.has(w); i++) {
        sim.step(press({ moveZ: -1 }));
        sync.sync(sim.world, 1);
        // Killed, it leaves the world: its corpse lies on under its id (ADR-0119 E1).
        if (!w.struck || !sim.world.has(w)) break;
        // The throw's plan for the ragdoll, the old clip laid along it meanwhile (`poseAtCar`, not the crowd's puppet).
        const t = transforms.get(w.id)!;
        expect(t.struck?.kind).toBe(hits[0]!.kind);
        expect(t.car?.act).toBe(t.struck?.phase === "getup" ? "getup" : "thrown");
      }
      if (sim.world.has(w)) continue;
      // Killed: its corpse stays a full character told dead (ADR-0119 E1), so its fall plays in its view (E0), no despawn.
      expect(told.get(id)!.slice(2)).toEqual([{ spawn: { kind: "npc", preset: "civilian", look: 77, umbrella: true } }]);
      expect(transforms.get(id)?.dead).toBe(true);
      expect(sim.world.with("downed").entities.find((e) => e.id === id)?.downed.death?.cause).toBe("struck");
      return;
    }
    throw new Error("nobody of three killed at 100 km/h");
  });
});
