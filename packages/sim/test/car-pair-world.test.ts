import { CRASH_SPEC, type DomainEvents, type SaveSnapshot, bodySpec, crashShares, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { patrolBeats } from "../src/world/police-patrol";
import { lanePose } from "../src/world/traffic";
import { startAct } from "../src/world/vehicle/car-act";
import type { CarState } from "../src/world/vehicle/state";
import { placeEntity } from "../src/world/vehicle/world-car";
import { carAt, collect, teleportPlayer } from "./helpers";

/*
 * Her car into a car she left standing on Grafa (ADR-0116 §3 pkt 11, stage 6e step 0), seed 3, traffic and crowd off:
 * the two bodies' crash, not one through the other. Before, cars with physics met nothing of each other.
 */

type Car = Entity & { car: CarState };
const GRAFA = TRAFFIC_ROUTES[patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!.route]!;

const sedanAt = (sim: Simulation, id: number, s: number): Car => {
  const p = lanePose(GRAFA, s, 0);
  const car = carAt(sim, "sedan", p.x, p.z, p.yaw);
  const e = sim.world.add({ id, position: { x: p.x, y: 0, z: p.z }, prevPosition: { x: p.x, y: 0, z: p.z }, yaw: p.yaw, prevYaw: p.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Car;
  placeEntity(e, car);
  return e;
};

let morning: SaveSnapshot | null = null;
/** Her car on Grafa's lane 200 m along it at `v` m/s, and one she left standing `gap` m before its nose (negative: into it). */
const scene = (v: number, gap: number): { sim: Simulation; hers: Car; left: Car; hits: DomainEvents["VehicleHit"][] } => {
  if (!morning) {
    const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
    base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
    base.step();
    morning = base.snapshot(null, "test", "");
  }
  const sim = Simulation.fromSnapshot(morning, undefined, "off", "off");
  const p = lanePose(GRAFA, 200, 0);
  teleportPlayer(sim, ground(p.x, p.z, 0.05), p.yaw);
  sim.step();
  const hers = sedanAt(sim, 9_990_001, 200);
  const left = sedanAt(sim, 9_990_002, 200 + 2 * bodySpec("sedan").half.z + gap);
  left.car.pos = { ...left.car.pos, y: hers.car.pos.y };
  sim.session.driving = hers.id;
  hers.car.vel = { x: Math.sin(p.yaw) * v, y: 0, z: Math.cos(p.yaw) * v };
  return { sim, hers, left, hits: collect<DomainEvents["VehicleHit"]>(sim, "VehicleHit") };
};

describe("car into car in the world (ADR-0116 stage 6e, step 0)", () => {
  it("her car at 10 m/s into one standing 8 m before it: a hit of both, the standing one pushed on, hers slowed", () => {
    const { sim, hers, left, hits } = scene(10, 8);
    const p = lanePose(GRAFA, 200, 0);
    for (let i = 0; i < 90; i++) sim.step();
    expect(hits.some((h) => h.vehicleId === hers.id && h.other === left.id)).toBe(true);
    expect(hits.some((h) => h.vehicleId === left.id && h.other === hers.id)).toBe(true);
    const ahead = (c: Car): number => (c.car.pos.x - p.x) * Math.sin(p.yaw) + (c.car.pos.z - p.z) * Math.cos(p.yaw);
    // Never one in the other: her nose behind its tail.
    expect(ahead(left) - ahead(hers)).toBeGreaterThan(4.4);
    expect(Math.hypot(left.car.vel.x, left.car.vel.z)).toBeGreaterThan(2);
    expect(Math.hypot(hers.car.vel.x, hers.car.vel.z)).toBeLessThan(5);
  });

  it("a touch heard past 0.8 m/s (`TAP_SPEED`), a hit taken past 2.5 m/s (`HIT_SPEED`), as into a wall", () => {
    // 2 cm into it: the crash at the step's start, at the speed she was given.
    const first = (v: number): { heard: boolean; struck: boolean; damage: number } => {
      const s = scene(v, -0.02);
      s.sim.step();
      const heard = s.hits.some((h) => h.vehicleId === s.hers.id && h.other === s.left.id);
      return { heard, struck: s.hits.some((h) => h.vehicleId === s.left.id && h.struck === true), damage: s.hers.car.damage + s.left.car.damage };
    };
    expect([0.75, 0.85].map((v) => first(v).heard)).toEqual([false, true]);
    // The car she left struck past the same 0.8 m/s (ADR-0130 §5).
    expect([0.75, 0.85].map((v) => first(v).struck)).toEqual([false, true]);
    expect([2.45, 2.55].map((v) => first(v).damage > 0)).toEqual([false, true]);
  });

  it("one sound (ADR-0130 §5): the car she left struck, first, though its id is past hers", () => {
    const s = scene(10, -0.02);
    s.sim.step();
    expect(s.hits.map((h) => [h.vehicleId, h.struck ?? false])).toEqual([
      [s.left.id, true],
      [s.hers.id, false],
    ]);
    // Each its share of the crash at 10 m/s, as a car of the traffic's (`crashShares`, `world-car.ts`): 16875 J a sedan.
    const share = crashShares(CRASH_SPEC.sedan.mass, CRASH_SPEC.sedan.mass, 10);
    expect(share.b).toBeCloseTo(16875, 0);
    for (const h of s.hits) expect(h.energy).toBeCloseTo(share.b, -1);
  });

  it("three cars: one at 15 m/s into her tail as she (10 m/s) hits the standing one; each crash heard once", () => {
    const s = scene(10, -0.02);
    const p = lanePose(GRAFA, 200, 0);
    // Its id before hers: its pair first, her pushed on into the standing one, that crash her hardest.
    const back = sedanAt(s.sim, 9_990_000, 200 - 2 * bodySpec("sedan").half.z + 0.02);
    back.car.pos = { ...back.car.pos, y: s.hers.car.pos.y };
    back.car.vel = { x: Math.sin(p.yaw) * 15, y: 0, z: Math.cos(p.yaw) * 15 };
    s.sim.step();
    // The one behind hit her, but she hit the standing one harder: its own hit kept (not lost as hers), the standing one struck.
    expect(s.hits.map((h) => [h.vehicleId, h.other, h.struck ?? false])).toEqual([
      [back.id, s.hers.id, false],
      [s.left.id, s.hers.id, true],
      [s.hers.id, s.left.id, false],
    ]);
  });

  it("she gets out in the step of the crash: the car she left struck once, not its own hit too", () => {
    const s = scene(10, -0.02);
    s.sim.session.carAct = { ...startAct("exit"), t: 1e6 };
    s.sim.step();
    expect(s.sim.session.driving).toBeNull();
    expect(s.hits.map((h) => [h.vehicleId, h.struck ?? false])).toEqual([
      [s.left.id, true],
      [s.hers.id, false],
    ]);
  });
});
