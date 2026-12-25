import { CRASH_SPEC, type DomainEvents, bodySpec, crashShares, wreckEnergy } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { Entity } from "../src";
import { PACE, type Slow } from "./car-pace-scene";
import { WHERE, type Where, carCrash, physical, trafficCrash } from "./crash-pace-scene";
import { floorAt } from "./fixtures/determinism-floor";
import { collect } from "./helpers";

/*
 * Her car into the street's traffic and into those on foot while the world is slowed (ADR-0136 stage 4b): both go at the
 * world's pace, so she meets them at the speeds they are seen at, and what a hit's, a ram's, a deed's and a strike's
 * thresholds read is that. A patrol car or a car nobody drives meets them in the world's time, theirs both.
 */

const ALL: readonly Slow[] = ["none", "scanner", "overdrive"];
/** Where on the floor (z) a sedan's middle is, its nose 2 cm into the tail of `v`. */
const behind = (v: { position: { z: number }; vehicle: { half: { l: number } } }): number => v.position.z - floorAt(0, 0).z - v.vehicle.half.l - bodySpec("sedan").half.z + 0.02;
const closing = (where: Where, her: number, theirs: number): number => her - (where === "tail" ? theirs : where === "nose" ? -theirs : 0);

describe("her car into a vehicle of the traffic in the slowed world (ADR-0136 stage 4b)", () => {
  it.each(WHERE)("into its %s: the hit is at the speed they are seen to close at, each damaged by the masses' table", (where) => {
    for (const slow of ALL) {
      const s = trafficCrash({ slow, where, her: 15, theirs: 9 });
      s.step();
      const share = crashShares(CRASH_SPEC.sedan.mass, CRASH_SPEC.sedan.mass, closing(where, 15, 9));
      expect(s.hits.map((h) => [h.vehicleId, h.struck ?? false])).toEqual([[s.other.id, true], [s.hers.id, false]]);
      for (const damage of [s.hers.car.damage, s.other.vehicle.damage]) expect(Math.abs((damage * wreckEnergy("sedan")) / share.a - 1), slow).toBeLessThan(0.01);
    }
  });

  it("at the same speed seen, nose to tail: no hit; a hit heard past 0.8 m/s seen, damage past 2.5", () => {
    for (const slow of ALL) {
      const first = (her: number): { hits: number; damage: number } => {
        const s = trafficCrash({ slow, her, theirs: 9 });
        s.step();
        return { hits: s.hits.length, damage: s.hers.car.damage + s.other.vehicle.damage };
      };
      expect(first(9), slow).toEqual({ hits: 0, damage: 0 });
      expect([9.7, 9.9].map((v) => first(v).hits), slow).toEqual([0, 2]);
      expect([11.4, 11.6].map((v) => first(v).damage > 0), slow).toEqual([false, true]);
    }
  });

  it("her deed past 4 m/s seen, hers and between them: a patrol car rammed, another smashed; one driving into her is none", () => {
    for (const slow of ALL) {
      const deed = (patrol: boolean, where: Where, her: number, theirs: number): boolean => {
        const s = trafficCrash({ slow, where, her, theirs }, patrol);
        s.step();
        const street = s.sim.session.street;
        return (patrol ? street.rammedCars : street.smashedOnRoad).has(s.other.vehicle);
      };
      for (const patrol of [true, false]) {
        expect([12.9, 13.1].map((v) => deed(patrol, "tail", v, 9)), `${slow}, ${patrol}`).toEqual([false, true]);
        // It comes at her at 9 m/s: hers by her own speed alone.
        expect([3.9, 4.1].map((v) => deed(patrol, "nose", v, 9)), `${slow}, ${patrol}`).toEqual([false, true]);
      }
    }
  });

  it("a car of the world's into the traffic: both in the world's time, the same crash watched slower", () => {
    const energies = ALL.map((slow) => {
      const s = trafficCrash({ slow, her: 0, theirs: 5 * PACE[slow] });
      // Its nose in the vehicle's tail, 15 m/s of its own against 5 of the vehicle's own; her car out of the way.
      s.hers.car.pos = { ...s.hers.car.pos, x: s.hers.car.pos.x - 10 };
      const e = physical(s.sim, "sedan", 48, behind(s.other), 0, 15);
      s.step();
      expect(s.hits.map((h) => h.vehicleId), slow).toEqual([s.other.id, e.id]);
      expect(s.other.vehicle.v).toBe(5);
      return s.hits[0]!.energy;
    });
    const share = crashShares(CRASH_SPEC.sedan.mass, CRASH_SPEC.sedan.mass, 10);
    // Nobody at its wheel, its handbrake takes a little of its speed before they touch.
    for (const x of energies) expect(Math.abs(x / share.a - 1)).toBeLessThan(0.03);
  });

  it("one her crash threw into it hits at the speeds seen", () => {
    const s = trafficCrash({ slow: "overdrive", her: 0, theirs: 5 * PACE.overdrive });
    s.hers.car.pos = { ...s.hers.car.pos, x: s.hers.car.pos.x - 10 };
    physical(s.sim, "sedan", 48, behind(s.other), 0, 45).car.marks = { rammed: PACE.overdrive };
    s.step();
    const share = crashShares(CRASH_SPEC.sedan.mass, CRASH_SPEC.sedan.mass, 40 * PACE.overdrive);
    expect(s.hits).toHaveLength(2);
    for (const h of s.hits) expect(Math.abs(h.energy / share.a - 1)).toBeLessThan(0.01);
  });
});

describe("a car against someone on foot in the slowed world", () => {
  /** Someone walking north at `own` m/s of the world's, 2 cm into the front of a car at `v` m/s of its own: hers, or one nobody drives. */
  const meet = (slow: Slow, hers: boolean, v: number, own: number): number | null => {
    const s = carCrash({ slow, her: hers ? v : 0, gap: 40 });
    const struck = collect<DomainEvents["VehicleRanOver"]>(s.sim, "VehicleRanOver");
    const car = hers ? s.hers : physical(s.sim, "sedan", 40, -30, 0, v);
    const at = { x: car.position.x, y: car.position.y, z: car.position.z + 2.2 + 0.38 };
    s.sim.world.add({ id: 9_990_400, position: at, prevPosition: { ...at }, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: own }, body: { radius: 0.38, height: 1.8 }, health: { current: 100, max: 100 }, view: { kind: "npc", preset: "civilian", look: 0 } } as Entity);
    s.step();
    return struck[0]?.speed ?? null;
  };

  it("hers strikes past 4 m/s more than they are seen to walk away at", () => {
    for (const slow of ALL) {
      expect(meet(slow, true, 3 * PACE[slow] + 3.8, 3), slow).toBeNull();
      expect(meet(slow, true, 3 * PACE[slow] + 4.2, 3), slow).toBeGreaterThan(4);
      expect(meet(slow, true, 10, 3)! / (10 - 3 * PACE[slow]), slow).toBeCloseTo(1, 1);
    }
  });

  it("one of the world's in their common time, whatever the pace", () => {
    for (const slow of ALL) expect(meet(slow, false, 10, 3), slow).toBeCloseTo(7, 0);
    for (const slow of ALL) expect(meet(slow, false, 6.8, 3), slow).toBeNull();
  });
});
