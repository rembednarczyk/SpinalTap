import { type EntityId, type RenderPort, SCAN_TIME_SCALE, type Transform, bodySpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, RenderSync, SIM_DT, type Simulation } from "../src";
import { safeSpeed } from "../src/systems/traffic-headway";
import { roomBeforePlayerCars } from "../src/systems/traffic-player-cars";
import { realVelocity } from "../src/world/vehicle/car-pace";
import type { CarState } from "../src/world/vehicle/state";
import { PACE, type Slow, ctxOf, frame, slowed } from "./car-pace-scene";
import { carAt, run, streetSim, teleportPlayer } from "./helpers";
import { load, saveOf } from "./police-crew-scene";
import { type PitScene, pitScene } from "./police-pit-scene";

/*
 * G-1863 (ADR-0136 stage 4a): with the world slowed by the scanner or the overdrive a car with physics she does not drive
 * makes its way at the world's pace, as the street's traffic does, while hers goes on in her time. Each car keeps its own
 * speed (`car.vel`); what is seen of it is `realVelocity`.
 */

type Car = Entity & { car: CarState };
const SLOWED: readonly Slow[] = ["none", "scanner", "overdrive"];

/** Grafa at 12 m/s: her car, a unit of Tessen's beside it, and a sedan nobody drives rolling at 8 m/s 40 m behind (no PIT at level 2). */
const scene = (slow: Slow, level: 2 | 3 = 2): PitScene & { empty: Car } => {
  const s = pitScene({ level });
  const yaw = s.yaw();
  const p = s.her.car.pos;
  const at = { x: p.x - Math.sin(yaw) * 40, z: p.z - Math.cos(yaw) * 40 };
  const car = carAt(s.sim, "sedan", at.x, at.z, yaw);
  car.vel = { x: Math.sin(yaw) * 8, y: 0, z: Math.cos(yaw) * 8 };
  const empty = s.sim.world.add({ id: 9_990_005, position: { ...car.pos }, prevPosition: { ...car.pos }, yaw, prevYaw: yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car } as Entity) as Car;
  slowed(s.sim, slow);
  return { ...s, empty };
};

/** How far each car goes in one step (m, over the ground). */
const ways = (slow: Slow): { unit: number; empty: number; her: number } => {
  const s = scene(slow);
  const cars = { unit: s.unit, empty: s.empty, her: s.her };
  const was = Object.values(cars).map((c) => ({ ...c.car.pos }));
  s.step(frame(slow));
  const [unit, empty, her] = Object.values(cars).map((c, i) => Math.hypot(c.car.pos.x - was[i]!.x, c.car.pos.z - was[i]!.z));
  return { unit: unit!, empty: empty!, her: her! };
};

const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? NaN;

describe("the time of a car with physics (ADR-0136 stage 4a, G-1863)", () => {
  it("a unit of Tessen's and a car nobody drives make their way at the world's pace, as the traffic's do; hers in her own time", () => {
    const own = ways("none");
    // The traffic's way of a step over the one its cars drive at (`vehicle.v`): the median of the street.
    const street = (slow: Slow): number => {
      const sim: Simulation = streetSim({ seed: 77, traffic: "high" });
      slowed(sim, slow);
      run(sim, 30, frame(slow));
      const was = new Map([...sim.world.with("vehicle")].map((v) => [v.id, v.position]));
      sim.step(frame(slow));
      return median([...sim.world.with("vehicle")].flatMap((v) => {
        const p = was.get(v.id);
        return p && v.vehicle.v > 2 ? [Math.hypot(v.position.x - p.x, v.position.z - p.z) / (v.vehicle.v * SIM_DT)] : [];
      }));
    };
    for (const slow of SLOWED) {
      const w = ways(slow);
      expect(street(slow), `traffic, ${slow}`).toBeCloseTo(PACE[slow], 1);
      // Within 1%: a step's braking or thrust over the slowed step is a little less too.
      expect(Math.abs(w.unit / own.unit / PACE[slow] - 1), `unit, ${slow}`).toBeLessThan(0.01);
      expect(Math.abs(w.empty / own.empty / PACE[slow] - 1), `empty, ${slow}`).toBeLessThan(0.01);
      expect(w.her, `hers, ${slow}`).toBe(own.her);
    }
  });

  it("what is seen of a car: its own velocity at its pace, hers as it is; the picture gets the own speed beside it, hers never", () => {
    for (const slow of SLOWED) {
      const s = scene(slow);
      const transforms = new Map<EntityId, Transform>();
      const set = (id: EntityId, _v: unknown, t: Transform) => void transforms.set(id, t);
      const sync = new RenderSync({ spawn: set, updateTransform: (id: EntityId, t: Transform) => void transforms.set(id, t), despawn() {}, clear() {}, setCameraMode() {}, attachCamera() {}, playEffect() {}, setAppearance() {} } as unknown as RenderPort);
      s.step(frame(slow));
      sync.sync(s.sim.world, 1);
      const ctx = ctxOf(s.sim, { scan: slow === "scanner" });
      for (const [e, pace] of [[s.unit, PACE[slow]], [s.empty, PACE[slow]], [s.her, 1]] as const) {
        const own = Math.hypot(e.car.vel.x, e.car.vel.z);
        const seen = realVelocity(ctx, e);
        expect(own).toBeGreaterThan(5);
        expect(seen).toEqual({ x: e.car.vel.x * pace, y: e.car.vel.y * pace, z: e.car.vel.z * pace });
        expect(e.velocity).toEqual(seen);
        // The rear lamps brake by the own speed: the world slowing is no braking (G-1773).
        const t = transforms.get(e.id)!;
        expect(t.speed).toBeCloseTo(own * pace, 9);
        if (pace === 1) expect(t.ownSpeed).toBeUndefined();
        else expect(t.ownSpeed).toBeCloseTo(own, 9);
      }
    }
  });

  it("a car left standing falls asleep, and its door shuts, by the world's time", () => {
    /** The steps till the empty car, put to a stand with its door up, has shut it and fallen asleep. */
    const settled = (slow: Slow): { shut: number; asleep: number } => {
      const s = scene(slow);
      s.empty.car.vel = { x: 0, y: 0, z: 0 };
      // On its springs first, at the world's pace whatever the case.
      for (let i = 0; i < 40 / PACE[slow]; i++) s.sim.step(frame(slow));
      [s.empty.car.still, s.empty.car.asleep, s.empty.car.door] = [0, false, 1];
      const out = { shut: 0, asleep: 0 };
      for (let i = 1; i < 600 && !(out.shut && out.asleep); i++) {
        s.sim.step(frame(slow));
        if (!out.shut && s.empty.car.door <= 0) out.shut = i;
        if (!out.asleep && s.empty.car.asleep) out.asleep = i;
      }
      return out;
    };
    const own = settled("none");
    const scan = settled("scanner");
    expect(own.asleep).toBeGreaterThan(50);
    expect(scan.asleep / own.asleep).toBeCloseTo(1 / SCAN_TIME_SCALE, 1);
    expect(own.shut).toBeGreaterThan(5);
    expect(Math.abs(scan.shut - own.shut / SCAN_TIME_SCALE)).toBeLessThanOrEqual(1);
  });

  it("a patrol car's two doors shut by the world's time, as its crew's clips play at them", () => {
    const left = (slow: Slow): number[] => {
      const s = scene(slow);
      [s.unit.car.door, s.unit.car.doorR] = [1, 1];
      for (let i = 0; i < 5; i++) s.step(frame(slow));
      return [1 - s.unit.car.door, 1 - s.unit.car.doorR];
    };
    const own = left("none");
    for (const d of own) expect(d).toBeGreaterThan(0.01);
    for (const slow of ["scanner", "overdrive"] as const) left(slow).forEach((d, i) => expect(d / own[i]!, slow).toBeCloseTo(PACE[slow], 9));
  });

  it("the locator of a patrol car she took and got out of reports it for its time in hers, whatever the pace", () => {
    for (const slow of SLOWED) {
      const s = scene(slow);
      s.empty.car.locator = 10;
      for (let i = 0; i < 30; i++) s.step(frame(slow));
      expect(s.empty.car.locator, slow).toBeCloseTo(10 - 30 * SIM_DT, 9);
    }
  });

  it("the traffic behind her reads her own speed: her braking way is as long however slow the world", () => {
    const allowed = SLOWED.map((slow) => {
      const s = scene(slow);
      const yaw = s.yaw();
      const [tx, tz] = [Math.sin(yaw), Math.cos(yaw)];
      const p = s.her.car.pos;
      // Its nose 10 m behind her tail, braking at 6 m/s² to stop 2.2 m short, a second to react.
      const back = 2 * bodySpec("sedan").half.z + 10;
      const pose = { x: p.x - tx * back, z: p.z - tz * back, tx, tz };
      s.sim.world.remove(s.unit);
      const { x, z } = s.her.car.vel;
      const own = safeSpeed(10, Math.hypot(x, z), 2.2, 6, 1);
      const room = roomBeforePlayerCars(ctxOf(s.sim, { scan: slow === "scanner" }), s.her.position.y, pose, { l: bodySpec("sedan").half.z, w: 0.9 }, 40, 6, 2.2, 0.35, 1);
      expect(room, slow).toBeCloseTo(own, 3);
      return room;
    });
    expect(new Set(allowed).size).toBe(1);
  });

  it("sliding along her side, a car that moves her out of its way is seen at its pace", () => {
    const s = scene("scanner");
    s.sim.session.driving = null;
    const p = s.sim.player()!;
    delete p.seated;
    const yaw = s.yaw();
    const { pos } = s.empty.car;
    // 0.1 m deep into its right side, abreast of its middle.
    const off = 0.9 + p.body!.radius - 0.1;
    teleportPlayer(s.sim, { x: pos.x + Math.cos(yaw) * off, y: s.empty.position.y, z: pos.z - Math.sin(yaw) * off }, yaw);
    const x = { ...p.position };
    s.step(frame("scanner"));
    expect(Math.hypot(p.position.x - x.x, p.position.z - x.z)).toBeGreaterThan(0.02);
    const { vel } = s.empty.car;
    expect(Math.hypot(vel.x, vel.z)).toBeGreaterThan(5);
    expect(s.empty.velocity!.x).toBeCloseTo(vel.x * SCAN_TIME_SCALE, 9);
    expect(s.empty.velocity!.z).toBeCloseTo(vel.z * SCAN_TIME_SCALE, 9);
  });

  // Driving on after her, braking (her car stopped before the unit), and in the PIT's turn into her.
  it.each(["drive", "brake", "pit"] as const)("into the scanner and out of it: no jump of a unit's place or speed (%s)", (what) => {
    const s = scene("none", what === "pit" ? 3 : 2);
    const yaw = s.yaw();
    if (what === "brake") {
      // Her car standing on the lane some 16 m before the unit's nose: it brakes for it.
      const p = s.her.car.pos;
      s.her.car.pos = { x: p.x + Math.sin(yaw) * 16, y: s.her.car.pos.y, z: p.z + Math.cos(yaw) * 16 };
      s.her.car.vel = { x: 0, y: 0, z: 0 };
    }
    const seen: boolean[] = [];
    const v0 = Math.hypot(s.unit.car.vel.x, s.unit.car.vel.z);
    let turned = 0;
    for (let i = 0; i < 60; i++) {
      const scan = i >= 10 && i < 40;
      const { pos, vel } = s.unit.car;
      s.step(frame(scan ? "scanner" : "none"));
      const now = s.unit.car;
      const pace = scan ? SCAN_TIME_SCALE : 1;
      if (s.u.assist === "off") turned++;
      // Its own speed changes by no more than its driver's and the tyres' forces can in that time (some 15 m/s²; hers into it in the PIT apart).
      const dv = Math.hypot(now.vel.x - vel.x, now.vel.z - vel.z);
      if (what !== "pit") expect(dv, `step ${i}`).toBeLessThan(15 * SIM_DT * pace);
      // It goes where its speed takes it at the step's pace, to a centimetre (in the PIT the two bodies push each other apart as they touch).
      const [dx, dz] = [now.pos.x - pos.x - now.vel.x * SIM_DT * pace, now.pos.z - pos.z - now.vel.z * SIM_DT * pace];
      expect(Math.hypot(dx, dz), `step ${i}`).toBeLessThan(what === "pit" ? 0.05 : 0.01);
      seen.push(scan);
    }
    expect(seen.filter(Boolean)).toHaveLength(30);
    if (what === "brake") expect(v0 - Math.hypot(s.unit.car.vel.x, s.unit.car.vel.z)).toBeGreaterThan(2);
    if (what === "pit") expect(turned).toBeGreaterThan(36);
  });

  it("a game saved in the chase with the world slowed goes on alike once loaded, in the PIT's turn and driving on", () => {
    for (const [slow, level] of [["scanner", 3], ["overdrive", 3], ["scanner", 2]] as const) {
      const s = scene(slow, level);
      for (let i = 0; i < 20; i++) s.step(frame(slow));
      expect(s.u.assist === "off", `${slow}, level ${level}`).toBe(level === 3);
      const loaded = load(saveOf(s.sim));
      const unit = (sim: Simulation): Car => sim.world.with("car").entities.find((e) => e.id === s.u.id) as Car;
      expect(unit(loaded).car.vel).toEqual(unit(s.sim).car.vel);
      for (let i = 0; i < 60; i++) {
        s.sim.step(frame(slow));
        loaded.step(frame(slow));
      }
      const [a, b] = [unit(s.sim), unit(loaded)];
      expect({ pos: b.car.pos, vel: b.car.vel, yaw: b.yaw, velocity: b.velocity }, `${slow}, level ${level}`).toEqual({ pos: a.car.pos, vel: a.car.vel, yaw: a.yaw, velocity: a.velocity });
    }
  });
});
