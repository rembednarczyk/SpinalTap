import { type DomainEvents, type VehicleModel, bodySpec, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { Entity, Simulation } from "../src";
import { freshDowned } from "../src/world/bodies";
import { toWorld } from "../src/world/vehicle/frame";
import { ram } from "../src/world/vehicle/rammed";
import { lyingNear, runOverLying } from "../src/world/vehicle/run-over";
import { mountOf } from "../src/world/vehicle/state";
import { worldGround } from "../src/world/vehicle/world-car";
import { PACE, type Slow, ctxOf, frame } from "./car-pace-scene";
import { type Car, carCrash, physical } from "./crash-pace-scene";
import { collect } from "./helpers";

/*
 * Those on foot before a car her crash threw while the world is slowed (ADR-0136 stage 4b): struck by it at the speed it is
 * seen at, as they are by the same crash unslowed, by its body and by its wheels.
 */

const SLOWED: readonly Slow[] = ["scanner", "overdrive"];
const level = (v: { x: number; z: number }): number => Math.hypot(v.x, v.z);

const person = (sim: Simulation, at: { x: number; y: number; z: number }, over: Partial<Entity> = {}): Entity =>
  sim.world.add({ id: 9_990_400, position: { ...at }, prevPosition: { ...at }, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, body: { radius: 0.38, height: 1.8 }, health: { current: 100, max: 100 }, view: { kind: "npc", preset: "civilian", look: 0 }, ...over } as Entity);

describe("someone standing before the patrol car her crash throws (`collideBodies`, `strikeBody`)", () => {
  /** Her car into the tail of a standing patrol car, or of a `model`, at `her` m/s; `someone` stands 2 cm into its nose as it is thrown. */
  const thrownInto = (slow: Slow, her: number, someone = true, model: VehicleModel = "tessen-hover") => {
    const s = carCrash({ slow, her, model });
    const struck = collect<DomainEvents["VehicleRanOver"]>(s.sim, "VehicleRanOver");
    s.step();
    const p = s.other.position;
    const w = someone ? person(s.sim, { x: p.x, y: p.y, z: p.z + bodySpec(model).half.z + 0.36 }) : null;
    s.step();
    return { speed: struck[0]?.speed ?? null, hp: w?.health?.current ?? null, plan: w?.struck?.run?.plan ?? null, seen: level(s.other.velocity!) };
  };

  it("is struck at the speed it is seen at: the blow, the harm and the throw of the same crash unslowed", () => {
    for (const her of [10, 25]) {
      const own = thrownInto("none", her);
      expect(own.speed).toBeGreaterThan(her * 0.55);
      const rest = own.plan!.rest.at;
      for (const slow of SLOWED) {
        const got = thrownInto(slow, her);
        expect(Math.abs(got.speed! / own.speed! - 1), `${slow}, ${her}`).toBeLessThan(0.01);
        expect(Math.abs(got.hp! - own.hp!), `${slow}, ${her}`).toBeLessThanOrEqual(1);
        expect(got.plan!.kind).toBe(own.plan!.kind);
        expect(level({ x: got.plan!.rest.at.x - rest.x, z: got.plan!.rest.at.z - rest.z }), `${slow}, ${her}`).toBeLessThan(0.3);
        got.plan!.hits.forEach((h, i) => expect(level({ x: h.at.x - own.plan!.hits[i]!.at.x, z: h.at.z - own.plan!.hits[i]!.at.z }), `${slow}, ${her}, ${h.part}`).toBeLessThan(0.3));
      }
    }
  });

  it("is carried on a sedan's bonnet as far as the same crash unslowed carries them", () => {
    const own = thrownInto("none", 25, true, "sedan").plan!;
    // The part its head or hip meets once it is carried: farther on than where it stood.
    const last = own.hits.filter((h) => h.part !== "ground" && h.part !== "wall").at(-1)!;
    expect(last.t).toBeGreaterThan(0.05);
    for (const slow of SLOWED) {
      const got = thrownInto(slow, 25, true, "sedan").plan!;
      const hit = got.hits.find((h) => h.part === last.part)!;
      expect(level({ x: hit.at.x - last.at.x, z: hit.at.z - last.at.z }), slow).toBeLessThan(0.3);
      // The whole throw within 3%: slowed, the car has lost a little less of its speed since her crash.
      expect(Math.abs((got.rest.at.z - got.track[0]!.at.z) / (own.rest.at.z - own.track[0]!.at.z) - 1), slow).toBeLessThan(0.03);
    }
  });

  it("is struck past 4 m/s seen, below only pushed aside", () => {
    for (const slow of ["none", ...SLOWED] as const) {
      expect(thrownInto(slow, 6.3).speed, slow).toBeNull();
      expect(thrownInto(slow, 6.8).speed, slow).toBeGreaterThan(4);
      expect(thrownInto(slow, 6.8).speed, slow).toBeLessThan(4.4);
    }
  });

  it("takes of the car's speed seen what it takes unslowed", () => {
    const lost = (slow: Slow): number => thrownInto(slow, 25, false).seen - thrownInto(slow, 25).seen;
    const own = lost("none");
    expect(own).toBeGreaterThan(0.2);
    for (const slow of SLOWED) expect(Math.abs(lost(slow) / own - 1), slow).toBeLessThan(0.05);
  });
});

describe("the wheels of a car her crash threw, over someone lying (`runOverLying`)", () => {
  /** A sedan standing in the slowed world, someone knocked out across its way 0.6 m before its front left wheel. */
  const lying = (slow: Slow, own: number) => {
    const s = carCrash({ slow, her: 0, gap: 40 });
    const e = physical(s.sim, "sedan", 40, -30, 0, own);
    const m = toWorld(e.car.q, mountOf(vehicleSpec("sedan"), 0));
    const at = { x: e.car.pos.x + m.x, y: e.position.y, z: e.car.pos.z + m.z + 0.6 };
    const w = person(s.sim, at, { yaw: Math.PI / 2, unconscious: true, downed: freshDowned(at, false) } as Partial<Entity>);
    const over = collect<DomainEvents["VehicleRanOverBody"]>(s.sim, "VehicleRanOverBody");
    return { ...s, e, w, over };
  };

  it("strike at the speed seen; one no crash of hers threw, at its own", () => {
    for (const slow of SLOWED) {
      for (const thrown of [true, false]) {
        const { e, over, step } = lying(slow, 12);
        if (thrown) e.car.marks = { rammed: PACE[slow] };
        let own = 0;
        for (let i = 0; i < 30 && over.length === 0; i++) {
          step();
          own = level(e.car.vel);
        }
        expect(over[0]!.speed / own, `${slow}, ${thrown}`).toBeCloseTo(thrown ? PACE[slow] : 1, 6);
        expect(e.car.marks?.rammed, `${slow}, ${thrown}`).toBe(thrown ? PACE[slow] : undefined);
      }
    }
  });

  /** The front left wheel rolled onto them at `own` m/s in one step; `thrown`: her crash threw the car just before. */
  const rollOnto = (slow: Slow, own: number, thrown: boolean) => {
    const { sim, e, over } = lying(slow, own);
    const ctx = ctxOf(sim, frame(slow));
    const step = (): void => runOverLying(ctx, e.car, e.id, lyingNear(ctx, e.car), worldGround(ctx), 1 / 60, thrown ? PACE[slow] : 1);
    step();
    if (thrown) ram(e.car, PACE[slow]);
    e.car.pos = { ...e.car.pos, z: e.car.pos.z + 0.4 };
    step();
    return { hits: over.length, marks: (e as Car).car.marks };
  };

  it("strike from 0.3 m/s seen, and the crash forgets nobody they are about to roll onto", () => {
    for (const slow of SLOWED) {
      for (const [thrown, k] of [[true, PACE[slow]], [false, 1]] as const) {
        expect(rollOnto(slow, 0.27 / k, thrown).hits, `${slow}, ${thrown}`).toBe(0);
        const on = rollOnto(slow, 0.33 / k, thrown);
        expect(on.hits, `${slow}, ${thrown}`).toBe(1);
        expect(on.marks?.under?.get(9_990_400), `${slow}, ${thrown}`).toBe(1);
        expect(on.marks?.rammed, `${slow}, ${thrown}`).toBe(thrown ? PACE[slow] : undefined);
      }
    }
  });
});
