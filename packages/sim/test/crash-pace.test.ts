import { CRASH_SPEC, SCAN_TIME_SCALE, VEHICLE_SIZE, type VehicleModel, bodySpec, crashShares, wallEnergy, wreckEnergy } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, SIM_DT, type Simulation } from "../src";
import { collideCars } from "../src/world/vehicle/car-pair";
import { fromYaw, v3 } from "../src/world/vehicle/frame";
import { crashPace, ram, settle } from "../src/world/vehicle/rammed";
import { carOf, carSnapshotOf } from "../src/world/vehicle/saved-cars";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { PACE, type Slow, frame } from "./car-pace-scene";
import { type Car, WHERE, type Where, carCrash, physical } from "./crash-pace-scene";
import { floorAt } from "./fixtures/determinism-floor";
import { pitScene } from "./police-pit-scene";

/*
 * Her car into a car with physics while the world is slowed (ADR-0136 stage 4b): the crash is worked out in the speeds
 * seen, each car given its change in its own time, and one thrown so goes on at the speed seen once the world is unslowed.
 */

const SLOWED: readonly Slow[] = ["scanner", "overdrive"];
const ALL: readonly Slow[] = ["none", ...SLOWED];
const level = (v: { x: number; z: number }): number => Math.hypot(v.x, v.z);
/** The closing speed at `where` of hers at `her` and the other at `theirs`, as seen. */
const closing = (where: Where, her: number, theirs: number): number => her - (where === "tail" ? theirs : where === "nose" ? -theirs : 0);
/** The overdrive over (the scanner is held by each step's input). */
const unslow = (sim: Simulation): void => {
  const { holder } = sim as unknown as { holder: { domain: Simulation["domain"] } };
  holder.domain = { ...holder.domain, ability: { activeTime: 0, cooldown: 0 } };
};

describe("two cars' crash in the speeds seen (`collideCars`)", () => {
  const PAIRS: readonly { readonly name: string; readonly b: VehicleModel; readonly at: readonly [number, number]; readonly yaw: number; readonly va: readonly [number, number]; readonly vb: readonly [number, number]; readonly turn: number }[] = [
    { name: "into its tail, off to a side", b: "tessen-hover", at: [0.7, 4.3], yaw: 0, va: [0, 15], vb: [0, 9], turn: 0.4 },
    { name: "head on, aslant", b: "sedan", at: [-0.5, 4.2], yaw: 2.8, va: [1, 12], vb: [2, -8], turn: -0.7 },
    { name: "into its side, behind its middle", b: "tessen-hover", at: [0.9, 3.1], yaw: 1.5, va: [0, 20], vb: [6, 0], turn: 0 },
  ];
  const cars = (p: (typeof PAIRS)[number], pace: number): { a: CarState; b: CarState } => {
    const [a, b] = [newCar("sedan", 0, 0, 0, 0), newCar(p.b, p.at[0], 0, p.at[1], p.yaw)];
    b.pos = { ...b.pos, y: a.pos.y };
    a.vel = v3(p.va[0], 0, p.va[1]);
    b.vel = v3(p.vb[0] / pace, 0, p.vb[1] / pace);
    b.ang = v3(0, p.turn / pace, 0);
    return { a, b };
  };
  const crash = (c: { a: CarState; b: CarState }, paceA: number, paceB: number) =>
    collideCars([{ id: 1, car: c.a }, { id: 2, car: c.b }], (id) => (id === 1 ? paceA : paceB));

  it.each(PAIRS)("$name: seen, it is the crash at one pace: speeds, turns, hits; the momentum seen is kept", (p) => {
    const at1 = cars(p, 1);
    const hits = crash(at1, 1, 1);
    expect(hits.get(1)!.speed).toBeGreaterThan(5);
    for (const pace of [SCAN_TIME_SCALE, 0.3]) {
      const c = cars(p, pace);
      const got = crash(c, 1, pace);
      for (const id of [1, 2]) {
        expect(got.get(id)!.speed).toBeCloseTo(hits.get(id)!.speed, 9);
        expect(got.get(id)!.energy).toBeCloseTo(hits.get(id)!.energy, 4);
      }
      for (const axis of ["x", "y", "z"] as const) {
        expect(c.a.vel[axis]).toBeCloseTo(at1.a.vel[axis], 9);
        expect(c.a.ang[axis]).toBeCloseTo(at1.a.ang[axis], 9);
        expect(c.b.vel[axis] * pace).toBeCloseTo(at1.b.vel[axis], 9);
        expect(c.b.ang[axis] * pace).toBeCloseTo(at1.b.ang[axis], 9);
      }
      const [ma, mb] = [CRASH_SPEC.sedan.mass, CRASH_SPEC[p.b].mass];
      expect(ma * c.a.vel.z + mb * c.b.vel.z * pace).toBeCloseTo(ma * p.va[1] + mb * p.vb[1], 6);
      expect(ma * c.a.vel.x + mb * c.b.vel.x * pace).toBeCloseTo(ma * p.va[0] + mb * p.vb[0], 6);
      expect([c.a.marks?.rammed, c.b.marks?.rammed]).toEqual([undefined, pace]);
    }
    expect([at1.a.marks?.rammed, at1.b.marks?.rammed]).toEqual([undefined, undefined]);
  });

  it("two at one pace crash in their own time, to the bit, whatever it is; one of them rammed by hers, in the speeds seen", () => {
    const p = PAIRS[0]!;
    const [at1, slow] = [cars(p, 1), cars(p, 1)];
    const hits = crash(at1, 1, 1);
    expect(crash(slow, 0.3, 0.3)).toEqual(hits);
    expect(slow).toEqual(at1);
    for (const [rammed, other] of [["a", "b"], ["b", "a"]] as const) {
      const c = cars(p, 1);
      c[rammed].marks = { rammed: 0.3 };
      expect(crash(c, 0.3, 0.3).get(2)!.speed, rammed).toBeCloseTo(hits.get(2)!.speed * 0.3, 9);
      expect(c[other].marks?.rammed).toBe(0.3);
    }
  });
});

describe("her car into another with physics in the slowed world (ADR-0136 stage 4b)", () => {
  it.each(WHERE)("into its %s: the hit is at the speed they are seen to close at, each damaged by the masses' table", (where) => {
    for (const slow of ALL) {
      for (const theirs of [9, 0]) {
        const s = carCrash({ slow, where, her: 15, theirs });
        s.step();
        const share = crashShares(CRASH_SPEC.sedan.mass, CRASH_SPEC["tessen-hover"].mass, closing(where, 15, theirs));
        expect(s.hits.map((h) => [h.vehicleId, h.struck ?? false])).toEqual([[s.other.id, true], [s.hers.id, false]]);
        expect(Math.abs(s.hits[0]!.energy / share.b - 1), slow).toBeLessThan(0.01);
        expect(Math.abs(s.hits[1]!.energy / share.a - 1), slow).toBeLessThan(0.01);
        expect(Math.abs((s.hers.car.damage * wreckEnergy("sedan")) / share.a - 1), slow).toBeLessThan(0.01);
        expect(Math.abs((s.other.car.damage * wreckEnergy("tessen-hover")) / share.b - 1), slow).toBeLessThan(0.01);
      }
    }
  });

  it("at the same speed seen, nose to tail: no hit, though its own is higher", () => {
    for (const slow of ALL) {
      const s = carCrash({ slow, her: 9, theirs: 9 });
      for (let i = 0; i < 10; i++) s.step();
      expect(s.hits, slow).toEqual([]);
      expect(s.hers.car.damage + s.other.car.damage).toBe(0);
    }
  });

  it("they part in the speeds seen: one hit each, as at the world's own pace, and the gap only grows", () => {
    for (const slow of ALL) {
      for (const where of WHERE) {
        const s = carCrash({ slow, where, her: 15 });
        const gap = (): number => s.other.car.pos.z - s.hers.car.pos.z;
        s.step();
        let was = gap();
        for (let i = 1; i < 12; i++) {
          s.step();
          expect(gap(), `${slow}, ${where}, step ${i}`).toBeGreaterThan(was);
          was = gap();
        }
        expect(s.hits, `${slow}, ${where}`).toHaveLength(2);
      }
    }
  });

  it("the world unslowed, a car thrown goes on as it was seen: no leap, never faster than after the same crash unslowed", () => {
    for (const where of WHERE) {
      for (const her of [5, 15, 25]) {
        const right = carCrash({ slow: "none", where, her });
        right.step();
        const most = level(right.other.car.vel);
        for (const slow of SLOWED) {
          const s = carCrash({ slow, where, her });
          for (let i = 0; i < 12; i++) s.step();
          const seen = level(s.other.velocity!);
          expect(level(s.other.car.vel)).toBeCloseTo(seen / PACE[slow], 6);
          unslow(s.sim);
          let peak = 0;
          for (let i = 0; i < 20; i++) {
            const p = { ...s.other.car.pos };
            s.sim.step(frame("none"));
            peak = Math.max(peak, level(s.other.car.vel));
            const way = Math.hypot(s.other.car.pos.x - p.x, s.other.car.pos.z - p.z);
            expect(way, `${slow}, ${where}, ${her}`).toBeLessThan(seen * SIM_DT * 1.02);
          }
          expect(peak, `${slow}, ${where}, ${her}`).toBeLessThan(most * 1.1);
          expect(peak, `${slow}, ${where}, ${her}`).toBeGreaterThan(seen * 0.9);
          expect(s.other.car.marks?.rammed).toBeUndefined();
        }
      }
    }
  });

  it("so a unit with its driver, driving on as she rams its tail", () => {
    const after = (slow: Slow): number => {
      const s = pitScene({ level: 2 });
      const yaw = s.yaw();
      const [f, p] = [{ x: Math.sin(yaw), z: Math.cos(yaw) }, s.her.car.pos];
      const reach = bodySpec("sedan").half.z + bodySpec("tessen-hover").half.z - 0.02;
      s.unit.car.pos = { x: p.x + f.x * reach, y: s.unit.car.pos.y, z: p.z + f.z * reach };
      s.unit.car.vel = { x: (f.x * 5) / PACE[slow], y: 0, z: (f.z * 5) / PACE[slow] };
      s.her.car.vel = { x: f.x * 25, y: 0, z: f.z * 25 };
      s.step(frame(slow));
      const first = level(s.unit.velocity!);
      for (let i = 0; i < 10; i++) s.step(frame(slow));
      s.step(frame("none"));
      return slow === "none" ? first : level(s.unit.car.vel);
    };
    expect(after("scanner")).toBeLessThan(after("none") * 1.1);
    expect(after("scanner")).toBeGreaterThan(after("none") * 0.8);
  });

  it("a car her crash threw into the next does it the damage it does unslowed, and that one is thrown as it is seen", () => {
    const chain = (slow: Slow): number[] => {
      const s = carCrash({ slow, her: 25 });
      const next = physical(s.sim, "tessen-hover", 48, s.other.position.z - floorAt(0, 0).z + 2 * bodySpec("tessen-hover").half.z + 0.3, 0, 0);
      for (let i = 0; i < 6 / PACE[slow]; i++) s.step();
      return [s.other.car.damage, next.car.damage, level(next.velocity!)];
    };
    const own = chain("none");
    expect(own[1]).toBeGreaterThan(0.05);
    for (const slow of SLOWED) chain(slow).forEach((x, i) => expect(Math.abs(x / own[i]! - 1), `${slow} ${i}`).toBeLessThan(0.1));
  });

  it("thrown into a wall, it takes the damage of the speed it is seen at; one no crash of hers threw, of its own", () => {
    const wall = (rammed: boolean): number => {
      const s = carCrash({ slow: "overdrive", her: 0, gap: 40 });
      // Straight north into the block of the floor's north east.
      const e = physical(s.sim, "sedan", 28, 26, 0, 30);
      if (rammed) e.car.marks = { rammed: PACE.overdrive };
      let speed = 0;
      for (let i = 0; i < 200 && s.hits.length === 0; i++) {
        speed = level(e.car.vel);
        s.step();
      }
      expect(s.hits[0]!.other).toBeNull();
      return s.hits[0]!.energy / wallEnergy("sedan", speed);
    };
    expect(wall(false)).toBeCloseTo(1, 1);
    expect(wall(true) / PACE.overdrive ** 2).toBeCloseTo(1, 1);
  });

  it("thrown, wedged by a wall and a parked car in one step, it does the parked one the damage of the speed seen", () => {
    const wedged = (slow: Slow): number => {
      const s = carCrash({ slow, her: 0, gap: 40 });
      const [half, k] = [bodySpec("sedan").half, 1 / PACE[slow]];
      // 4 m/s seen at the parked car's side, 10 on into a wall across both their noses.
      const e = physical(s.sim, "sedan", 40, -30, 0, 0);
      e.car.vel = v3(4 * k, 0, 10 * k);
      if (slow !== "none") e.car.marks = { rammed: PACE[slow] };
      const { width, length } = VEHICLE_SIZE.sedan;
      const at = { x: e.car.pos.x + half.x + width / 2 + 0.02, y: e.position.y, z: e.car.pos.z };
      const nose = at.z + half.z + 0.02;
      const block = (over: Partial<Entity>, min: { x: number; z: number }, max: { x: number; z: number }) =>
        s.sim.world.add({ id: 9_990_500 + s.sim.world.entities.length, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, solid: { min: { ...min, y: at.y - 0.5 }, max: { ...max, y: at.y + 2 } }, ...over } as Entity);
      block({ parkedCar: { place: "wedge", model: "sedan", tint: 0, yaw: 0 } }, { x: at.x - width / 2, z: at.z - length / 2 }, { x: at.x + width / 2, z: at.z + length / 2 });
      block({}, { x: at.x - 6, z: nose }, { x: at.x + 3, z: nose + 0.6 });
      s.step();
      return s.sim.session.street.parkedDamage.get("wedge") ?? 0;
    };
    const own = wedged("none");
    const share = crashShares(CRASH_SPEC.sedan.mass, CRASH_SPEC.sedan.mass, 4);
    expect((own * wreckEnergy("sedan")) / share.b).toBeCloseTo(1, 0);
    for (const slow of SLOWED) expect(Math.abs(wedged(slow) / own - 1), slow).toBeLessThan(0.1);
  });

  it("thrown, it meets the next car at the speed seen in the very step the world is unslowed", () => {
    const s = carCrash({ slow: "none", her: 0, gap: 40 });
    const next = physical(s.sim, "sedan", 40, -30, 0, 0);
    const e = physical(s.sim, "sedan", 40, -30 - 2 * bodySpec("sedan").half.z + 0.02, 0, 15 / PACE.overdrive);
    e.car.marks = { rammed: PACE.overdrive };
    s.step();
    const share = crashShares(CRASH_SPEC.sedan.mass, CRASH_SPEC.sedan.mass, 15);
    expect(Math.abs((next.car.damage * wreckEnergy("sedan")) / share.b - 1)).toBeLessThan(0.01);
  });

  it("the scanner pressed and let go while they touch: the car goes where its speed takes it, no leap of its place", () => {
    const s = carCrash({ slow: "none", her: 6, theirs: 4 });
    for (let i = 0; i < 40; i++) {
      const slow = i % 8 < 4 ? "scanner" : "none";
      const p = { ...s.other.car.pos };
      const hers = { ...s.hers.car.pos };
      s.sim.step(frame(slow, { drive: { throttle: 1, brake: 0, steer: 0, handbrake: false } }));
      const way = level({ x: s.other.car.pos.x - p.x, z: s.other.car.pos.z - p.z });
      expect(Math.abs(way - level(s.other.velocity!) * SIM_DT), `step ${i}`).toBeLessThan(0.03);
      expect(Math.abs(level({ x: s.hers.car.pos.x - hers.x, z: s.hers.car.pos.z - hers.z }) - level(s.hers.velocity!) * SIM_DT), `step ${i}`).toBeLessThan(0.03);
    }
  });
});

describe("a car her crash threw (`rammed.ts`)", () => {
  const thrown = (pace: number): CarState => {
    const c = newCar("sedan", 0, 0, 0, 0);
    [c.vel, c.ang] = [v3(0, 0, 20), v3(0, 2, 0)];
    for (const w of c.wheels) w.omega = 60;
    ram(c, pace);
    return c;
  };

  it("keeps its speed as seen as its pace goes up, by steps too, its wheels with it; none of it as its pace goes down", () => {
    const c = thrown(0.3);
    settle(c, 0.3);
    expect(c.vel.z).toBe(20);
    settle(c, 0.6);
    expect([c.vel.z, c.ang.y, c.wheels[0]!.omega, c.marks?.rammed]).toEqual([expect.closeTo(10, 9), expect.closeTo(1, 9), expect.closeTo(30, 9), 0.6]);
    settle(c, 0.3);
    expect(c.vel.z).toBeCloseTo(10, 9);
    settle(c, 1);
    expect([c.vel.z, c.ang.y, c.wheels[0]!.omega, c.marks?.rammed]).toEqual([expect.closeTo(6, 9), expect.closeTo(0.6, 9), expect.closeTo(18, 9), undefined]);
    settle(c, 1);
    expect(c.vel.z).toBeCloseTo(6, 9);
  });

  it("at the world's own pace none is marked, and an unmarked car keeps its own speed", () => {
    const c = thrown(1);
    expect(c.marks?.rammed).toBeUndefined();
    settle(c, 1);
    expect([c.vel.z, crashPace(c, 0.3), crashPace(thrown(0.3), 0.3)]).toEqual([20, 1, 0.3]);
  });

  it("a save keeps the motion the world unslowed has, and no mark", () => {
    const c = thrown(0.3);
    c.q = fromYaw(0);
    const saved = carSnapshotOf({ id: 1, car: c } as unknown as Car);
    expect([saved.vel, saved.ang]).toEqual([{ x: 0, y: 0, z: expect.closeTo(6, 9) }, { x: 0, y: expect.closeTo(0.6, 9), z: 0 }]);
    for (const w of saved.wheels) expect(w.omega).toBeCloseTo(18, 9);
    expect(saved).not.toHaveProperty("marks");
    expect(carOf(saved).marks?.rammed).toBeUndefined();
    expect(c.vel.z).toBe(20);
    const own = carSnapshotOf({ id: 1, car: { ...c, marks: undefined } } as unknown as Car);
    expect([own.vel.z, own.wheels[0]!.omega]).toEqual([20, 60]);
  });
});
