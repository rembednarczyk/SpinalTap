import { type DomainState, type HeatState, NO_HEAT, PATROL_SIGHT, type SaveSnapshot, type Vec3, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, projectOn } from "../src/content/traffic";
import { patrolBeats } from "../src/world/police-patrol";
import { BEHIND, LEAD_MOST, aimAt, aimLane, leadTime } from "../src/world/police-pursuit";
import type { PoliceUnit } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { poseOn } from "../src/world/police-driver";
import { FIRED_FLAG } from "../src/world/police-chase";
import { carAt, teleportPlayer } from "./helpers";
import { placeEntity } from "../src/world/vehicle/world-car";
import type { CarState } from "../src/world/vehicle/state";

/*
 * The hunt after her car (ADR-0116 stage 6c), on Grafa on the Nabrzeże: Tessen in contact with her at the wheel,
 * the level's cars plan their ways anew once a second to where she will be (`p + v·T`), the first `BEHIND` behind
 * it, the next `PARK_GAP` more; her car standing, they park in that column behind her, their crews in; out of it on
 * foot by one, its crew gets out. Traffic and crowd off, as in `police-chase`.
 */

const GRAFA = TRAFFIC_ROUTES[patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!.route]!;

const days = new Map<number, SaveSnapshot>();
/** Seed 3 at `hour` o'clock: 10, its morning fog thinning; 13, clear air. */
const tenOClock = (hour = 10): SaveSnapshot => {
  const known = days.get(hour);
  if (known) return known;
  const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(hour) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  const save = base.snapshot(null, "test", "");
  days.set(hour, save);
  return save;
};
const load = (save: SaveSnapshot): Simulation => Simulation.fromSnapshot(JSON.parse(JSON.stringify(save)) as SaveSnapshot, undefined, "off", "off");
const onGrafa = (s: number, aside = 0): Vec3 => {
  const p = lanePose(GRAFA, s, aside);
  return ground(p.x, p.z, 0.05);
};
const holder = (sim: Simulation): { domain: DomainState } => (sim as unknown as { holder: { domain: DomainState } }).holder;
const tessen = (level: HeatState["level"], at: Vec3): HeatState => ({ level, faction: "tessen", searching: false, lastKnown: at, searchLeft: 60, cooldown: 0 });
const units = (sim: Simulation): PoliceUnit[] => sim.session.police.units;
const sOf = (p: { x: number; z: number }): number => projectOn(GRAFA.points, p.x, p.z).s;

/** She at the wheel of a sedan on Grafa's lane `s` m along it. */
const atTheWheel = (sim: Simulation, s: number): Entity & { car: CarState } => {
  const p = lanePose(GRAFA, s, 0);
  const car = carAt(sim, "sedan", p.x, p.z, p.yaw);
  const e = sim.world.add({ id: 9_990_001, position: { x: p.x, y: 0, z: p.z }, prevPosition: { x: p.x, y: 0, z: p.z }, yaw: p.yaw, prevYaw: p.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Entity & { car: CarState };
  placeEntity(e, car);
  teleportPlayer(sim, onGrafa(s, 7), p.yaw);
  sim.session.driving = e.id;
  return e;
};

/** Her car `s` m along Grafa's lane going `v` m/s along it, Tessen at `level` in contact with her there. */
const driveOn = (sim: Simulation, e: Entity & { car: CarState }, s: number, v: number, level: HeatState["level"]): void => {
  const p = lanePose(GRAFA, s, 0);
  const at = ground(p.x, p.z, 0.05);
  e.car.pos = { ...e.car.pos, x: at.x, z: at.z };
  e.car.vel = { x: Math.sin(p.yaw) * v, y: 0, z: Math.cos(p.yaw) * v };
  holder(sim).domain = { ...holder(sim).domain, heat: tessen(level, at) };
};

const STEP = 1 / 60;
const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** The units out by id: the level's ranks. */
const ranked = (sim: Simulation): PoliceUnit[] => [...units(sim)].sort((a, b) => a.id - b.id);
const endS = (u: PoliceUnit): number => sOf(poseOn(u.path, u.path.length));

/** Her car in `sim` (the one at whose wheel she is). */
const herCar = (sim: Simulation): Entity & { car: CarState } => sim.world.with("car").entities.find((c) => c.id === sim.session.driving) as Entity & { car: CarState };

/** Seed 3, heat 2: she drives Grafa's lane from 200 m along it at 6 m/s for 12 s, then stands; `steps` steps, `each` after every one. */
const chase = (steps: number, each: (sim: Simulation, s: number, i: number) => void = () => {}): Simulation => {
  const sim = load({ ...tenOClock(), seed: 3 });
  teleportPlayer(sim, onGrafa(200, 7), lanePose(GRAFA, 200, 7).yaw);
  sim.step();
  const e = atTheWheel(sim, 200);
  for (let i = 0; i < steps; i++) {
    const t = i * STEP;
    const s = 200 + Math.min(t, 12) * 6;
    driveOn(sim, e, s, t < 12 ? 6 : 0, 2);
    sim.step();
    each(sim, s, i);
  }
  return sim;
};

describe("the hunt after her car (ADR-0116 stage 6c)", () => {
  it("the rules: her place foreseen p + v·T, T = min(3 s, d / (v + 1)); the column behind it along her way, on the car's side while she stands", () => {
    expect(leadTime(25, 9)).toBeCloseTo(2.5, 9);
    expect(leadTime(400, 9)).toBe(LEAD_MOST);
    expect(leadTime(20, 9)).toBeCloseTo(2, 9);
    // Going +z at 10 m/s, the car 200 m behind: 3 s ahead, the first `BEHIND` behind that, the second `PARK_GAP` more.
    const her = { x: 0, z: 0 };
    const vel = { x: 0, z: 10 };
    expect(aimAt(her, vel, { x: 0, z: -200 }, 15, 0).z).toBeCloseTo(30 - 9, 9);
    expect(aimAt(her, vel, { x: 0, z: -200 }, 15, 1).z).toBeCloseTo(30 - 9 - 11, 9);
    // Standing with her car facing -z: the column behind its heading (+z), not on the car's side.
    expect(aimAt(her, { x: 0, z: 0 }, { x: 100, z: 0 }, 0, 0, { x: 0, z: -1 }).z).toBeCloseTo(BEHIND, 9);
    // Slow (0.9 m/s, under `STILL`): no heading read; the column on the car's side of her (+x), whichever way she creeps.
    const still = aimAt(her, { x: 0, z: 0.9 }, { x: 100, z: 0 }, 0, 0);
    expect(still.x).toBeGreaterThan(BEHIND - 0.5);
    expect(Math.abs(still.z - 0.9 * leadTime(100, 0))).toBeLessThan(1e-9);
    // Going 1.1 m/s, her heading is read: the column behind her along it.
    expect(aimAt(her, { x: 0, z: 1.1 }, { x: 100, z: 0 }, 0, 0).z).toBeLessThan(0);
  });

  it("the lane aimed at runs her way: Grafa's, not the other carriageway's", () => {
    const p = lanePose(GRAFA, 260, 0);
    const heading = { x: Math.sin(p.yaw), z: Math.cos(p.yaw) };
    const forth = aimLane({ x: p.x, z: p.z }, heading)!;
    const back = aimLane({ x: p.x, z: p.z }, { x: -heading.x, z: -heading.z })!;
    expect(TRAFFIC_ROUTES[forth.route]).toBe(GRAFA);
    // The other way a lane running it (none on Grafa's own), not Grafa's.
    expect(TRAFFIC_ROUTES[back.route]).not.toBe(GRAFA);
  });

  it("after her car: the ways end where she will be, the first ahead of her, the second PARK_GAP behind it; she stopped, they park in that column behind her, crews in (seed 3)", () => {
    let atTen: { her: number; ends: number[]; offs: number[] } | null = null;
    let crew = 0;
    // The ways planned anew from 4 s to 11 s: each time a way's end moves on.
    const last = new Map<number, number>();
    let plans = 0;
    // Where she was when each unit's way was last planned (its end moved): the two replan a second apart
    // each (`REPLAN`), not together, so at one instant the second's end may lag by her second's drive (G-1664).
    const planned = new Map<number, number>();
    const prev = new Map<number, number>();
    const sim = chase(20 * 60, (sim, s, i) => {
      crew = Math.max(crew, ...units(sim).map((u) => u.crew.length));
      for (const u of units(sim)) {
        if (!planned.has(u.id) || Math.abs(endS(u) - prev.get(u.id)!) > 1) planned.set(u.id, s);
        prev.set(u.id, endS(u));
      }
      for (const u of i >= 4 * 60 && i < 11 * 60 ? units(sim) : []) {
        if (Math.abs(endS(u) - (last.get(u.id) ?? endS(u))) > 1) plans += 1;
        last.set(u.id, endS(u));
      }
      if (i === 10 * 60) atTen = { her: s, ends: ranked(sim).map(endS), offs: ranked(sim).map((u) => endS(u) - planned.get(u.id)!) };
    });
    const ten = atTen as { her: number; ends: number[]; offs: number[] } | null;
    expect(ten?.ends).toHaveLength(2);
    // 6 m/s foreseen 3 s ahead, `BEHIND` back: the first's way ends ahead of her (before: both at 206 m, where she was seen at the call, 54 m behind her).
    expect(ten!.ends[0]! - ten!.her).toBeGreaterThan(3);
    // Once a second while she drives 6 m/s on (`REPLAN`, its end more than `REAIM` off the new aim).
    expect(plans).toBeGreaterThanOrEqual(6);
    // The second `PARK_GAP` behind the first, along her way: each end from where she was when it was planned.
    expect(ten!.offs[0]! - ten!.offs[1]!).toBeGreaterThan(8);
    expect(ten!.offs[0]! - ten!.offs[1]!).toBeLessThan(14);
    // She stopped at 272 m: one parked behind her within 25 m (before: 61-71 m off, at where she was seen first).
    const her = onGrafa(272);
    const parked = units(sim).filter((u) => ["arrive", "dismount", "engage"].includes(u.stage));
    const near = parked.map((u) => sim.world.with("car", "police").entities.find((c) => c.id === u.id)!).filter((c) => flat(c.position, her) < 25);
    expect(near).toHaveLength(1);
    expect(sOf(near[0]!.position)).toBeLessThan(272 - 5);
    expect(crew).toBe(0);
  });

  it("after her car with a car across its lane, it still gives up its body out of her sight (v1742's way out; a new way each second kept its stuck time at 0)", () => {
    // At 6 s a sedan stands 18 m ahead on the way of the unit nearest her (seed 3: 86 m behind her on Grafa, out of her sight).
    let [lost, placed] = [false, null as number | null];
    chase(16 * 60, (sim, _s, i) => {
      const u = units(sim).find((o) => o.id === placed) ?? null;
      if (i === 6 * 60) {
        const her = herCar(sim).car.pos;
        const bodies = sim.world.with("car", "police").entities;
        const far = (u: PoliceUnit): number => flat(bodies.find((c) => c.id === u.id)?.position ?? her, her);
        const back = [...units(sim)].sort((a, b) => far(a) - far(b))[0]!;
        const p = poseOn(back.path, back.along + 18);
        const car = carAt(sim, "sedan", p.x, p.z, Math.atan2(p.tx, p.tz));
        const e = sim.world.add({ id: 9_990_002, position: { x: p.x, y: 0, z: p.z }, prevPosition: { x: p.x, y: 0, z: p.z }, yaw: Math.atan2(p.tx, p.tz), prevYaw: Math.atan2(p.tx, p.tz), pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car });
        placeEntity(e as Entity & { car: CarState }, car);
        placed = back.id;
      } else if (u && !sim.world.with("car", "police").entities.some((c) => c.id === u.id)) lost = true;
    });
    // Stuck `STUCK_AFTER` (6 s) unseen: off the street, on along its way with no body (before: it stood behind the sedan to the end, stuck at most 0.98 s).
    expect(placed).not.toBeNull();
    expect(lost).toBe(true);
  });

  it("she drives Grafa at 12 m/s in clear air, she fired: a car of the hunt comes within its crew's sight and fires from its window in 20 s (G-1588)", () => {
    const sim = load({ ...tenOClock(13), seed: 3 });
    teleportPlayer(sim, onGrafa(150, 7), lanePose(GRAFA, 150, 7).yaw);
    sim.step();
    const e = atTheWheel(sim, 150);
    holder(sim).domain = { ...holder(sim).domain, flags: [...holder(sim).domain.flags, FIRED_FLAG] };
    let shots = 0;
    sim.bus.on("ShotFired", (s) => units(sim).some((u) => u.id === s.shooterId) && (shots += 1));
    let nearest = Infinity;
    for (let i = 0; i < 20 * 60; i++) {
      driveOn(sim, e, 150 + i * STEP * 12, 12, 2);
      sim.step();
      const her = sim.player()!.position;
      for (const c of sim.world.with("car", "police").entities) nearest = Math.min(nearest, flat(c.position, her));
    }
    // Before: the bends read each 3 m held the cars to 10 m/s on average, 47 m behind her at best, past their crews' 40 m.
    expect(nearest).toBeLessThan(PATROL_SIGHT);
    expect(shots).toBeGreaterThan(0);
  });

  it("saved after her car, the loaded hunt goes on as the one played on", () => {
    const sim = chase(6 * 60);
    expect(units(sim).map((u) => u.stage)).toEqual(["respond", "respond"]);
    const loaded = load(sim.snapshot(null, "t", ""));
    const trace = (s: Simulation): string => JSON.stringify(s.snapshot(null, "t", "").police ?? null);
    for (let i = 1; i <= 240; i++) {
      const at = 200 + (6 * 60 + i) * STEP * 6;
      for (const g of [sim, loaded]) {
        driveOn(g, herCar(g), at, 6, 2);
        g.step();
      }
      if (i % 60 === 0) expect(trace(loaded), `step ${i}`).toBe(trace(sim));
    }
  });

  it("out of her car by a car parked with its crew in, the crew gets out after her (stage 6b's exception)", () => {
    const sim = load({ ...tenOClock(), seed: 3 });
    teleportPlayer(sim, onGrafa(300, 7), lanePose(GRAFA, 300, 7).yaw);
    sim.step();
    atTheWheel(sim, 300);
    const heat = tessen(1, onGrafa(240, 3));
    const engaged = (): boolean => units(sim)[0]?.stage === "engage";
    for (let i = 0; i < 90 * 60 && !engaged(); i++) {
      holder(sim).domain = { ...holder(sim).domain, heat };
      sim.step();
    }
    expect(engaged()).toBe(true);
    expect(units(sim)[0]!.crew).toHaveLength(0);
    sim.session.driving = null;
    const car = sim.world.with("car", "police").entities.find((c) => c.id === units(sim)[0]!.id)!;
    const outFor = (at: Vec3, h: HeatState, seconds: number): number => {
      teleportPlayer(sim, at, 0);
      for (let i = 0; i < seconds * 60; i++) {
        holder(sim).domain = { ...holder(sim).domain, heat: h };
        sim.step();
      }
      return units(sim)[0]!.crew.length;
    };
    // Out of her car 80 m from it (past `CHASE_NEAR`; last seen by it, so it keeps its place), or by it with the hunt over: its crew stays in.
    const far = ground(car.position.x + 57, car.position.z + 57, 0.05);
    expect(outFor(far, heat, 1)).toBe(0);
    const out = ground(car.position.x + 14, car.position.z + 14, 0.05);
    expect(outFor(out, NO_HEAT, 1)).toBe(0);
    // Out of it 20 m from it, Tessen hunting her: within 3 s its crew of two is out.
    expect(outFor(out, tessen(1, out), 3)).toBe(2);
  });
});
