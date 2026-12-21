import { type DomainEvents, POLICE_CAR_WRECKED_COST, VEHICLE_SIZE, bodySpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { PARKED_CARS } from "../src/content/parked-cars";
import { SIM_DT } from "../src/step-rate";
import type { Entity } from "../src/world/components";
import { halfSize } from "../src/world/traffic";
import { nextCarId } from "../src/world/vehicle/saved-cars";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { FLOOR, FLOOR_START, floorAt } from "./fixtures/determinism-floor";
import { carAt, sedanBeside, teleportPlayer } from "./helpers";
import { record } from "./strike-helpers";
import { patrol as guardAt } from "./takedown-scenes";

/*
 * Her car's crash into a car with a driver of the street as a deed (ADR-0130 stage 6, the user's decision 3 of 18.12,
 * "Wandalizm przy świadkach"): `vandalism` before witnesses, once a car, when she drove into it (her own speed into it
 * and the speed between them past `RAM_SPEED` 4 m/s); a patrol car of Tessen's wrecked by her costs Tessen 5, once.
 * On the determinism floor: her sedan north, a vehicle of the traffic ahead moved along its heading each step as the
 * traffic drives it (`vehicle-traffic-struck`), a guard of Tessen 10 m east of the crash facing it when `watched`.
 */
type Car = Entity & { car: CarState };
type Vehicle = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const GUARD = 9001;

interface Crash {
  /** Her speed north (km/h); the vehicle's along the same way (below zero: coming at her). */
  readonly her: number;
  readonly theirs: number;
  readonly watched?: boolean;
  /** A patrol car of Tessen's on its beat, not a civilian's; its damage before. */
  readonly patrol?: boolean;
  readonly damage?: number;
  /** Steps run (each 1/30 s). */
  readonly steps?: number;
  /** Her car rolling with nobody at its wheel (she is out of it). */
  readonly unmanned?: boolean;
}

const crash = ({ her, theirs, watched = true, patrol = false, damage = 0, steps = 40, unmanned = false }: Crash) => {
  const sim = Simulation.create({ seed: 7, chunks: FLOOR, crowd: "off", traffic: "off" });
  teleportPlayer(sim, FLOOR_START);
  sim.step();
  const at = floorAt(48, -50);
  teleportPlayer(sim, at);
  sim.step();
  const car = newCar("sedan", at.x, 0, at.z, 0);
  car.vel = { x: 0, y: 0, z: her / 3.6 };
  const e = sim.world.add({ id: nextCarId(sim.world), position: { ...at }, prevPosition: { ...at }, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Car;
  if (!unmanned) sim.session.driving = e.id;
  const model = patrol ? "tessen-hover" : "sedan";
  const half = halfSize(model);
  const there = floorAt(48, -50 + bodySpec("sedan").half.z + half.l + 0.05);
  const [yaw, speed] = theirs < 0 ? [Math.PI, -theirs / 3.6] : [0, theirs / 3.6];
  const watch = patrol ? { unit: 0, seen: 0, sees: false, follow: 0, rest: 0, cap: Infinity } : null;
  // The vehicle as the traffic brings it in (`admit`): a fresh state each time, the same id from its timetable.
  const appear = (from: number): Vehicle =>
    sim.world.add({
      id: e.id + 1,
      position: { ...there },
      prevPosition: { ...there },
      yaw,
      prevYaw: yaw,
      pitch: 0,
      view: { kind: "vehicle", model, tint: 0 },
      velocity: { x: 0, y: 0, z: Math.cos(yaw) * speed },
      vehicle: { route: 0, index: 0, guest: false, half, s: 0, v: speed, aside: 0, blocked: 0, horn: 0, panic: null, patrol: watch && { ...watch }, damage: from },
    }) as Vehicle;
  let vehicle = appear(damage);
  if (watched) guardAt(sim, GUARD, floorAt(58, -50 + 2), -Math.PI / 2);
  const reports = record(sim, "CrimeReported");
  const hits = record(sim, "VehicleHit");
  const tessen = sim.domain.reputation.tessen;
  const go = (n: number): void => {
    for (let i = 0; i < n; i++) {
      vehicle.position = { ...vehicle.position, z: vehicle.position.z + Math.cos(yaw) * vehicle.vehicle.v * SIM_DT };
      sim.step();
    }
  };
  go(steps);
  /** Gone out of sight and back whole (`comeAndGo`), her car where it started, at `her` km/h again; the vehicle then. */
  const comeBack = (): Vehicle => {
    sim.world.remove(vehicle);
    vehicle = appear(damage);
    e.car.pos = { ...e.car.pos, x: at.x, z: at.z };
    e.car.vel = { x: 0, y: 0, z: her / 3.6 };
    e.car.asleep = false;
    go(steps);
    return vehicle;
  };
  return { sim, car: e, vehicle, reports, hits, go, comeBack, tessenLost: () => tessen - sim.domain.reputation.tessen };
};

const vandalism = (r: readonly DomainEvents["CrimeReported"][]): DomainEvents["CrimeReported"][] => r.filter((c) => c.crime === "vandalism");

describe("her car into a car with a driver of the street (ADR-0130 stage 6)", () => {
  it("into one standing at 20 km/h before a guard of Tessen: vandalism, heat 1", () => {
    const { sim, vehicle, hits, reports } = crash({ her: 20, theirs: 0 });
    expect(hits.some((h) => h.vehicleId === vehicle.id && h.struck)).toBe(true);
    expect(vandalism(reports)).toEqual([expect.objectContaining({ crime: "vandalism", channel: "patrol", witnessId: GUARD })]);
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
    expect(sim.session.street.smashedOnRoad.has(vehicle.vehicle)).toBe(true);
  });

  it("the same crash with nobody about brings nothing", () => {
    const { sim, vehicle, hits, reports } = crash({ her: 20, theirs: 0, watched: false });
    expect(hits.some((h) => h.vehicleId === vehicle.id && h.struck)).toBe(true);
    expect(reports).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("the threshold from both sides: 4.5 m/s into one standing is vandalism, 3.5 m/s a bump", () => {
    expect(vandalism(crash({ her: 4.5 * 3.6, theirs: 0 }).reports)).toHaveLength(1);
    const bump = crash({ her: 3.5 * 3.6, theirs: 0 });
    expect(bump.hits.some((h) => h.vehicleId === bump.vehicle.id && h.struck)).toBe(true);
    expect(bump.reports).toEqual([]);
  });

  it("a vehicle driving into her car standing is no deed of hers, however hard", () => {
    const { vehicle, hits, reports } = crash({ her: 0, theirs: -40 });
    expect(hits.some((h) => h.vehicleId === vehicle.id && h.struck)).toBe(true);
    expect(reports).toEqual([]);
  });

  it("head on, her own speed decides: 4.5 m/s of hers into one coming at 30 km/h is vandalism, 3.5 m/s none", () => {
    expect(vandalism(crash({ her: 4.5 * 3.6, theirs: -30 }).reports)).toHaveLength(1);
    expect(crash({ her: 3.5 * 3.6, theirs: -30 }).reports).toEqual([]);
  });

  it("into the back of one driving away 2.8 m/s slower than her is a bump: nothing", () => {
    const { vehicle, hits, reports } = crash({ her: 40, theirs: 30 });
    expect(hits.some((h) => h.vehicleId === vehicle.id && h.struck)).toBe(true);
    expect(reports).toEqual([]);
  });

  it("her car rolling with nobody at its wheel into one: no deed of hers", () => {
    const { vehicle, hits, reports } = crash({ her: 20, theirs: 0, unmanned: true });
    expect(hits.some((h) => h.vehicleId === vehicle.id && h.struck)).toBe(true);
    expect(reports).toEqual([]);
  });

  it("a second crash into the same car is no second deed", () => {
    const { car, vehicle, reports, go } = crash({ her: 20, theirs: 0 });
    expect(vandalism(reports)).toHaveLength(1);
    // Backed off 3 m and driven into it again at 30 km/h.
    car.car.pos = { ...car.car.pos, z: vehicle.position.z - bodySpec("sedan").half.z - vehicle.vehicle.half.l - 0.05 };
    car.car.vel = { x: 0, y: 0, z: 30 / 3.6 };
    car.car.asleep = false;
    go(40);
    expect(vandalism(reports)).toHaveLength(1);
  });

  it("the same car gone out of sight and back whole from its timetable, smashed again: a second deed (G-1788)", () => {
    const { reports, comeBack } = crash({ her: 20, theirs: 0 });
    expect(vandalism(reports)).toHaveLength(1);
    // The same id (`vehicleId(route, index)`), another car on the street: the deed is a smashed car's, not an id's.
    expect(comeBack().vehicle.damage).toBeGreaterThan(0);
    expect(vandalism(reports)).toHaveLength(2);
  });

  it("wrecked by a crash of hers under `RAM_SPEED` (a series of bumps): vandalism all the same, once (G-1810)", () => {
    const { reports, vehicle, go } = crash({ her: 3.5 * 3.6, theirs: 0, damage: 0.999 });
    expect(vehicle.vehicle.damage).toBe(1);
    expect(vandalism(reports)).toHaveLength(1);
    go(40);
    expect(vandalism(reports)).toHaveLength(1);
  });

  it("the wreck is hers past a hit's speed of her own (`HIT_SPEED` 2.5 m/s), from both sides, into one coming at her at 10 km/h (G-1810)", () => {
    const short = crash({ her: 2.2 * 3.6, theirs: -10, damage: 0.999 });
    expect(short.vehicle.vehicle.damage).toBe(1);
    expect(short.reports).toEqual([]);
    const past = crash({ her: 2.8 * 3.6, theirs: -10, damage: 0.999 });
    expect(past.vehicle.vehicle.damage).toBe(1);
    expect(vandalism(past.reports)).toHaveLength(1);
  });
});

describe("her car wrecking a patrol car of Tessen's (ADR-0130 stage 6)", () => {
  it("rammed before a guard of Tessen: policeAssault as before, no vandalism; the crash that wrecks it costs Tessen 5, and once", () => {
    const { car, vehicle, reports, go, tessenLost } = crash({ her: 30, theirs: 0, patrol: true, damage: 0.99 });
    expect(reports.map((c) => c.crime)).toEqual(["policeAssault"]);
    expect(vehicle.vehicle.damage).toBe(1);
    expect(tessenLost()).toBe(-POLICE_CAR_WRECKED_COST);
    expect(POLICE_CAR_WRECKED_COST).toBe(-5);
    // Into the wreck again: no second cost.
    car.car.pos = { ...car.car.pos, z: vehicle.position.z - bodySpec("sedan").half.z - vehicle.vehicle.half.l - 0.05 };
    car.car.vel = { x: 0, y: 0, z: 30 / 3.6 };
    car.car.asleep = false;
    go(40);
    expect(tessenLost()).toBe(5);
  });

  it("the threshold from both sides: the crash that leaves it short of a wreck costs nothing", () => {
    const first = crash({ her: 30, theirs: 0, patrol: true, steps: 1 }).vehicle.vehicle.damage;
    expect(first).toBeGreaterThan(0.01);
    const short = crash({ her: 30, theirs: 0, patrol: true, damage: 1 - first * 1.05, steps: 1 });
    expect(short.vehicle.vehicle.damage).toBeLessThan(1);
    expect(short.tessenLost()).toBe(0);
    const past = crash({ her: 30, theirs: 0, patrol: true, damage: 1 - first * 0.95, steps: 1 });
    expect(past.vehicle.vehicle.damage).toBe(1);
    expect(past.tessenLost()).toBe(5);
  });

  it("a patrol car driving into her standing car and wrecked by it: no cost with Tessen, no vandalism", () => {
    const { vehicle, reports, tessenLost } = crash({ her: 0, theirs: -40, patrol: true, damage: 0.97, watched: false });
    expect(vehicle.vehicle.damage).toBe(1);
    expect(vandalism(reports)).toEqual([]);
    expect(tessenLost()).toBe(0);
  });

  it("wrecked by a crash of hers under `RAM_SPEED` (a series of bumps): it costs Tessen 5 all the same (G-1787)", () => {
    const { reports, vehicle, tessenLost } = crash({ her: 3.5 * 3.6, theirs: 0, patrol: true, damage: 0.999, watched: false });
    expect(reports).toEqual([]);
    expect(vehicle.vehicle.damage).toBe(1);
    expect(tessenLost()).toBe(5);
  });

  it("the wreck is hers past a hit's speed of her own (`HIT_SPEED` 2.5 m/s), from both sides, into one coming at her at 10 km/h", () => {
    const short = crash({ her: 2.2 * 3.6, theirs: -10, patrol: true, damage: 0.999, watched: false });
    expect(short.vehicle.vehicle.damage).toBe(1);
    expect(short.tessenLost()).toBe(0);
    const past = crash({ her: 2.8 * 3.6, theirs: -10, patrol: true, damage: 0.999, watched: false });
    expect(past.vehicle.vehicle.damage).toBe(1);
    expect(past.tessenLost()).toBe(5);
  });

  it("back whole from its timetable with the same id and wrecked by her again: another 5 (G-1788)", () => {
    const { comeBack, tessenLost } = crash({ her: 30, theirs: 0, patrol: true, damage: 0.99, watched: false });
    expect(tessenLost()).toBe(5);
    expect(comeBack().vehicle.damage).toBe(1);
    expect(tessenLost()).toBe(10);
  });

  it("rammed, driven into again, then back whole from its timetable with the same id and rammed: a second policeAssault, not a third (G-1809)", () => {
    const { car, vehicle, reports, go, comeBack } = crash({ her: 30, theirs: 0, patrol: true, watched: false });
    const assaults = (): number => reports.filter((c) => c.crime === "policeAssault").length;
    expect(assaults()).toBe(1);
    car.car.pos = { ...car.car.pos, z: vehicle.position.z - bodySpec("sedan").half.z - vehicle.vehicle.half.l - 0.05 };
    car.car.vel = { x: 0, y: 0, z: 30 / 3.6 };
    car.car.asleep = false;
    go(40);
    expect(assaults()).toBe(1);
    comeBack();
    expect(assaults()).toBe(2);
  });
});

/**
 * Her sedan side on into the street's parked sedan by Plac Litewski (`sedanBeside`, as `parked-crash`) at `kmh`, from
 * 5 cm off its free side (a car sliding sideways loses some 5 m/s a second on its tyres), after 1 s; `unmanned`: rolling
 * with nobody at its wheel (she is out of it); with `watched`, a guard of Tessen 10 m off its front, facing it.
 */
const intoParked = (kmh: number, watched: boolean, unmanned = false) => {
  const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  const { index } = sedanBeside();
  const p = PARKED_CARS[index]!;
  const out = VEHICLE_SIZE.sedan.width + 0.05;
  const [lx, lz] = [-Math.cos(p.yaw), Math.sin(p.yaw)];
  const start = { x: p.x + lx * out, y: p.y + 0.05, z: p.z + lz * out };
  teleportPlayer(sim, start, 0);
  sim.step();
  const parked = sim.world.with("parkedCar").entities.find((e) => Math.abs(e.position.x - p.x) < 0.05 && Math.abs(e.position.z - p.z) < 0.05)!;
  const car = carAt(sim, "sedan", start.x, start.z, p.yaw);
  car.vel = { x: (-lx * kmh) / 3.6, y: 0, z: (-lz * kmh) / 3.6 };
  const e = sim.world.add({ id: nextCarId(sim.world), position: { ...start }, prevPosition: { ...start }, yaw: p.yaw, prevYaw: p.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Car;
  if (!unmanned) sim.session.driving = e.id;
  if (watched) {
    const post = { x: p.x + Math.sin(p.yaw) * 10, y: p.y + 0.05, z: p.z + Math.cos(p.yaw) * 10 };
    guardAt(sim, GUARD, post, p.yaw + Math.PI);
  }
  const reports = record(sim, "CrimeReported");
  const hits = record(sim, "VehicleHit");
  for (let i = 0; i < 30; i++) sim.step();
  return { sim, parked, car: e, start, reports, hit: () => hits.some((h) => h.vehicleId === parked.id && h.struck) };
};

describe("her car into a parked car of the street (ADR-0130 stage 6)", () => {
  it("at 20 km/h before a guard of Tessen: vandalism, heat 1; driven into it again, no second deed", () => {
    const { sim, parked, car, start, reports, hit } = intoParked(20, true);
    expect(hit()).toBe(true);
    expect(vandalism(reports)).toEqual([expect.objectContaining({ channel: "patrol", witnessId: GUARD })]);
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
    expect(sim.session.street.smashed.has(parked.id)).toBe(true);
    // Back where she started and into it again at 30 km/h: it takes more damage, no second report.
    const damage = sim.session.street.parkedDamage.get(parked.parkedCar!.place)!;
    car.car.pos = { ...car.car.pos, x: start.x, z: start.z };
    const [dx, dz] = [parked.position.x - start.x, parked.position.z - start.z];
    const d = Math.hypot(dx, dz);
    car.car.vel = { x: (dx / d) * (30 / 3.6), y: 0, z: (dz / d) * (30 / 3.6) };
    car.car.asleep = false;
    for (let i = 0; i < 30; i++) sim.step();
    expect(sim.session.street.parkedDamage.get(parked.parkedCar!.place)!).toBeGreaterThan(damage);
    expect(vandalism(reports)).toHaveLength(1);
  });

  it("her car rolling with nobody at its wheel into it before a guard of Tessen: no deed of hers", () => {
    const { sim, parked, reports, hit } = intoParked(20, true, true);
    expect(hit()).toBe(true);
    expect(vandalism(reports)).toEqual([]);
    // Nor marked smashed (a later crash of hers into it is still a deed): the guard need not see her where she stands, so the report alone proves little.
    expect(sim.session.street.smashed.has(parked.id)).toBe(false);
  });

  it("the same crash with nobody about brings nothing", () => {
    const { sim, reports, hit } = intoParked(20, false);
    expect(hit()).toBe(true);
    expect(reports).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("the threshold from both sides: 4.5 m/s into it is vandalism, 3.5 m/s a bump (the parked car damaged, no deed)", () => {
    expect(vandalism(intoParked(4.5 * 3.6, true).reports)).toHaveLength(1);
    const bump = intoParked(3.5 * 3.6, true);
    expect(bump.hit()).toBe(true);
    expect(bump.reports).toEqual([]);
  });
});

/**
 * Her sedan wedged by a wall and a parked car (G-1750, as `parked-crash-wedge`): a sedan parked on the square heading
 * +z with a wall across its nose, her car 2 cm off its left side with its nose 10 cm short of the wall, driven 10 m/s
 * into the wall and `side` m/s into the parked car's side; a guard of Tessen 8 m to her left, facing her. The parked
 * car is hit at her closing speed on it, the rest of the speed lost in the solids a wall's: the deed is that speed's.
 */
const wedged = (side: number) => {
  const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  const spot = ground(78, -56);
  const [X0, Y0, Z0] = [spot.x, spot.y, spot.z];
  const [W, L] = [VEHICLE_SIZE.sedan.width, VEHICLE_SIZE.sedan.length];
  const R = bodySpec("sedan").half.x;
  const x = X0 - W / 2 - 0.02 - R;
  const z = Z0 + L / 2 - 0.1 - bodySpec("sedan").half.z;
  teleportPlayer(sim, { x, y: Y0 + 0.05, z }, 0);
  sim.step();
  const still = { prevPosition: { x: X0, y: Y0, z: Z0 }, yaw: 0, prevYaw: 0, pitch: 0 };
  const box = { min: { x: X0 - W / 2, y: Y0, z: Z0 - L / 2 }, max: { x: X0 + W / 2, y: Y0 + 1.45, z: Z0 + L / 2 } };
  const parked = sim.world.add({ ...still, id: nextCarId(sim.world), position: { x: X0, y: Y0, z: Z0 }, solid: box, parkedCar: { place: "e6-wedge", model: "sedan", tint: 0, yaw: 0 } });
  const wall = { min: { x: X0 - 6, y: Y0 - 0.5, z: Z0 + L / 2 }, max: { x: X0 + 3, y: Y0 + 3, z: Z0 + L / 2 + 0.6 } };
  sim.world.add({ ...still, id: nextCarId(sim.world), position: { x: X0 - 1.5, y: Y0, z: Z0 + L / 2 + 0.3 }, solid: wall });
  const car = carAt(sim, "sedan", x, z, 0);
  car.pos = { ...car.pos, x };
  car.vel = { x: side, y: 0, z: 10 };
  const e = sim.world.add({ ...still, id: nextCarId(sim.world), position: { ...car.pos }, prevPosition: { ...car.pos }, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Car;
  sim.session.driving = e.id;
  guardAt(sim, GUARD, { x: x - 8, y: Y0 + 0.05, z }, Math.PI / 2);
  const reports = record(sim, "CrimeReported");
  const hits = record(sim, "VehicleHit");
  for (let i = 0; i < 30; i++) sim.step();
  const mine = hits.filter((h) => h.vehicleId === e.id);
  return { sim, parked, reports, mine, struck: hits.filter((h) => h.vehicleId === parked.id && h.struck) };
};

describe("her car wedged by a wall and a parked car (ADR-0130 stage 6, G-1750)", () => {
  it("the deed is the closing speed's on the parked car, not the speed lost into the wall: 3 m/s none, 4.5 m/s vandalism", () => {
    const slow = wedged(3);
    // The parked car is hit (3 m/s, past a hit's 2.5) in a crash of some 10 m/s lost into the solids, past `RAM_SPEED`.
    expect(slow.struck.length).toBeGreaterThan(0);
    expect(Math.max(...slow.mine.map((h) => h.energy))).toBeGreaterThan(0.5 * bodySpec("sedan").mass * 4 * 4);
    expect(vandalism(slow.reports)).toEqual([]);
    expect(slow.sim.session.street.smashed.has(slow.parked.id)).toBe(false);
    const fast = wedged(4.5);
    expect(fast.struck.length).toBeGreaterThan(0);
    expect(vandalism(fast.reports)).toEqual([expect.objectContaining({ channel: "patrol", witnessId: GUARD })]);
    expect(fast.sim.session.street.smashed.has(fast.parked.id)).toBe(true);
  });
});
