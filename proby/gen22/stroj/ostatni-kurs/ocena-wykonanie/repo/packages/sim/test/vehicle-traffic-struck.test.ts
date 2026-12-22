import { CRASH_SPEC, type DomainEvents, type RenderPort, type Transform, type VehicleModel, bodySpec, crashShares, hm, wreckEnergy } from "@seki/core";
import { describe, expect, it } from "vitest";
import { RenderSync, Simulation, ground } from "../src";
import { SIM_DT } from "../src/step-rate";
import type { Entity } from "../src/world/components";
import { planOf } from "../src/world/police-patrol";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS } from "../src/content/traffic";
import { halfSize, lanePose, vehicleId } from "../src/world/traffic";
import { enginePower } from "../src/world/vehicle/damage";
import { nextCarId } from "../src/world/vehicle/saved-cars";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { FLOOR, FLOOR_START, floorAt } from "./fixtures/determinism-floor";
import { teleportPlayer } from "./helpers";

/*
 * The vehicle of the traffic a car runs into takes its share of the crash (ADR-0130 stage 3): the two have a
 * `VehicleHit` each with its share of the energy by the masses (the struck one's first, flagged), the vehicle's damage
 * grows by its share over its body's `wreckEnergy`, and one wrecked has its `VehicleWrecked`. Driving the street, a
 * vehicle hit past `WEAK_FROM` keeps the less of its pace (its engine's power), and a wreck stands where it stopped.
 */
type Car = Entity & { car: CarState };
type Vehicle = Entity & { vehicle: NonNullable<Entity["vehicle"]> };
type Hit = DomainEvents["VehicleHit"];

/**
 * Her `sedan` north at 50 km/h on the determinism floor's east side, head on into a vehicle `model` of the traffic
 * driving south at 50 km/h 3 m ahead (moved along its heading each step, as the traffic drives), with `damage` before;
 * `rear`: into one driving north at `rear` km/h `gap` m ahead instead (below zero: their bodies already touching).
 */
const headOn = (model: VehicleModel, damage: number, rear: number | null = null, gap = 0.05) => {
  const sim = Simulation.create({ seed: 7, chunks: FLOOR, crowd: "off", traffic: "off" });
  teleportPlayer(sim, FLOOR_START);
  sim.step();
  const at = floorAt(48, -50);
  const car = newCar("sedan", at.x, 0, at.z, 0);
  const v = 50 / 3.6;
  car.vel = { x: 0, y: 0, z: v };
  const e = sim.world.add({ id: nextCarId(sim.world), position: { ...at }, prevPosition: { ...at }, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Car;
  const half = halfSize(model);
  const there = floorAt(48, -50 + bodySpec("sedan").half.z + half.l + (rear !== null ? gap : 3));
  const [yaw, speed] = rear !== null ? [0, rear / 3.6] : [Math.PI, v];
  const vehicle = sim.world.add({
    id: e.id + 1,
    position: { ...there },
    prevPosition: { ...there },
    yaw,
    prevYaw: yaw,
    pitch: 0,
    view: { kind: "vehicle", model, tint: 0 },
    velocity: { x: 0, y: 0, z: Math.cos(yaw) * speed },
    vehicle: { route: 0, index: 0, guest: false, half, s: 0, v: speed, aside: 0, blocked: 0, horn: 0, panic: null, patrol: null, damage },
  }) as Vehicle;
  const hits: Hit[] = [];
  const wrecks: number[] = [];
  sim.bus.on("VehicleHit", (h) => hits.push(h));
  sim.bus.on("VehicleWrecked", (w) => wrecks.push(w.vehicleId));
  // The damage after the step of the first hit, before the vehicle pushing on hits her again.
  let first = Number.NaN;
  // The distance between the two bodies' centres before the first step and after it.
  const gaps = [vehicle.position.z - e.car.pos.z];
  for (let i = 0; i < 40; i++) {
    vehicle.position = { ...vehicle.position, z: vehicle.position.z + Math.cos(yaw) * speed * SIM_DT };
    sim.step();
    if (hits.length > 0 && Number.isNaN(first)) first = vehicle.vehicle.damage;
    if (i === 0) gaps.push(vehicle.position.z - e.car.pos.z);
  }
  return { sim, car: e, vehicle, hits, wrecks, first, gaps };
};

describe("the vehicle of the traffic a car runs into (ADR-0130 stage 3)", () => {
  it("has its own hit with its share of the crash, the car's with its own, and takes its share as damage", () => {
    const { car, vehicle, hits, first } = headOn("delivery", 0);
    // The step of the first hit: the struck vehicle's, then the car's, each naming the other.
    const [theirs, hers] = hits;
    expect(theirs).toMatchObject({ vehicleId: vehicle.id, other: car.id, struck: true });
    expect(hers).toMatchObject({ vehicleId: car.id, other: vehicle.id });
    expect(hers!.struck).toBeUndefined();
    // Shared by the masses: ½ mᵢ Δvᵢ² each, Δvᵢ in the other's mass, so hers over the van's is the van's mass over hers.
    const [ma, mb] = [CRASH_SPEC.sedan.mass, CRASH_SPEC.delivery.mass];
    expect(hers!.energy / theirs!.energy).toBeCloseTo(mb / ma, 9);
    // Their sum the crash's ½ μ v², v the closing speed it was heard at (the van's Δv · (mA + mB) / mA).
    const closing = Math.sqrt((2 * theirs!.energy) / mb) * ((ma + mb) / ma);
    expect(hers!.energy + theirs!.energy).toBeCloseTo(crashShares(ma, mb, closing).energy, 6);
    // Head on at some 100 km/h: the van's share some 2.6 % of its wreck's (ADR-0130 §1 example: 2.9 % at 50 km/h of hers alone).
    expect(first).toBeCloseTo(theirs!.energy / wreckEnergy("delivery"), 12);
    expect(first).toBeGreaterThan(0.05);
    expect(first).toBeLessThan(0.2);
  });

  it("is heard but takes no damage under a hit's speed, and is damaged just past it", () => {
    // 50 km/h into one driving 45: 1.4 m/s between them, over `TAP_SPEED` 0.8, under `HIT_SPEED` 2.5.
    const under = headOn("sedan", 0, 45);
    expect(under.hits.some((h) => h.vehicleId === under.vehicle.id && h.struck)).toBe(true);
    expect(under.vehicle.vehicle.damage).toBe(0);
    // 50 km/h into one driving 39: some 3.05 m/s, just over `HIT_SPEED`.
    const over = headOn("sedan", 0, 39);
    const struck = over.hits.find((h) => h.vehicleId === over.vehicle.id && h.struck);
    expect(struck).toBeDefined();
    expect(over.vehicle.vehicle.damage).toBeGreaterThan(0);
    expect(over.vehicle.vehicle.damage).toBeLessThan(0.01);
  });

  it("is not heard under a tap's speed: no hit of its own (the app would keep its share for a hit that never comes)", () => {
    // Her car coasting at 50 km/h touching one driving 48 (the bodies 2 cm into each other): her coast leaves her some
    // 49.5 km/h in the step, 0.4 m/s between them, under `TAP_SPEED` 0.8; none of hers either. The car is pushed out.
    const { vehicle, hits, gaps } = headOn("sedan", 0, 48, -0.02);
    // They touched: pushed apart in the first step, though she was the faster.
    expect(gaps[1]!).toBeGreaterThan(gaps[0]!);
    expect(hits.filter((h) => h.vehicleId === vehicle.id)).toEqual([]);
    expect(hits.filter((h) => h.other === vehicle.id)).toEqual([]);
    expect(vehicle.vehicle.damage).toBe(0);
  });

  it("is drawn with its damage, for the smoke from under its bonnet", () => {
    const { sim, vehicle } = headOn("delivery", 0.5);
    const drawn = new Map<number, Transform>();
    const port = { spawn: (id: number, _: unknown, t: Transform) => drawn.set(id, t), updateTransform: (id: number, t: Transform) => drawn.set(id, t), despawn() {}, clear() {}, setCameraMode() {}, attachCamera() {}, playEffect() {}, setAppearance() {} } as unknown as RenderPort;
    new RenderSync(port).sync(sim.world, 1);
    expect(vehicle.vehicle.damage).toBeGreaterThan(0.5);
    expect(drawn.get(vehicle.id)?.damage).toBe(vehicle.vehicle.damage);
  });

  it("is wrecked by the share that takes it past its wreck's worth, once", () => {
    const whole = headOn("sedan", 0);
    expect(whole.wrecks).not.toContain(whole.vehicle.id);
    const near = headOn("sedan", 0.9);
    expect(near.vehicle.vehicle.damage).toBe(1);
    expect(near.wrecks.filter((id) => id === near.vehicle.id)).toHaveLength(1);
  });
});

/** The morning traffic of seed 30 round the deptak (`traffic-panic`'s), the player off the carriageway. */
const morning = (): Simulation => {
  const sim = Simulation.create({ seed: 30, crowd: "off", traffic: "high" });
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
  sim.step();
  teleportPlayer(sim, ground(90, -30), Math.PI / 2);
  for (let i = 0; i < 30; i++) sim.step();
  return sim;
};

/**
 * The first car of Kapucyńska's loop some 115 m from her then, driving its timetable's 7.74 m/s freely for the next
 * 5 s (whole, it never drops under 0.99 of it), so its pace is its engine's only. Named by its lane's row, not by
 * its id: a vehicle's id is its lane's index (`vehicleId`), which lanes added before it shift (#1881's trolleybus
 * ends on Krakowskie Przedmieście moved it from lane 7 to 9, and lane 7 became the deptak's delivery at 3.16 m/s).
 */
const LOOP = "Kapucyńska#krakowskie-1-0.4:b>";
const cruising = (sim: Simulation): Vehicle => {
  const route = TRAFFIC_ROWS.findIndex((r) => r.id.startsWith(LOOP));
  expect(route, "Kapucyńska's loop").toBeGreaterThanOrEqual(0);
  const v = [...sim.world].find((e): e is Vehicle => e.id === vehicleId(route, 0) && e.vehicle !== undefined);
  expect(v, "the cruising car of Kapucyńska's loop").toBeDefined();
  expect(v!.vehicle.v).toBeCloseTo(planOf(sim.seed, v!.vehicle).speed, 6);
  return v!;
};

const steps = (sims: readonly Simulation[], n: number): void => {
  for (let i = 0; i < n; i++) for (const s of sims) s.step();
};

describe("a vehicle of the traffic hit, on the street (ADR-0130 stage 3)", () => {
  it("drives as whole up to WEAK_FROM, the slower past it, and a wreck stands where it stopped", () => {
    const [whole, hit] = [morning(), morning()];
    const [a, b] = [cruising(whole), cruising(hit)];
    const pace = planOf(hit.seed, b.vehicle).speed;
    // A street's pace: the 1 m/s it falls behind the whole one at 0.7 below is some 13 % of it (a deptak's walk, under 3.5
    // m/s, loses less than 1 m/s to its engine at all).
    expect(pace, "a street's pace").toBeGreaterThan(7);
    // Up to 0.4 (`WEAK_FROM`, ADR-0130 §3) its engine is whole: it drives as the one never hit, to the last bit.
    b.vehicle.damage = 0.4;
    steps([whole, hit], 60);
    expect([b.vehicle.s, b.vehicle.v]).toEqual([a.vehicle.s, a.vehicle.v]);
    // Past it, its pace by its engine's power: at 0.7 some two thirds, never more than its hurry's (1.3) share.
    b.vehicle.damage = 0.7;
    steps([whole, hit], 120);
    expect(b.vehicle.v).toBeLessThanOrEqual(1.3 * enginePower(0.7) * pace + 1e-9);
    expect(b.vehicle.v).toBeLessThan(a.vehicle.v - 1);
    expect(b.vehicle.s).toBeLessThan(a.vehicle.s - 2);
    // Slower, not stopped: a wreck only stands.
    expect(b.vehicle.v).toBeGreaterThan(0.8 * enginePower(0.7) * pace);
    // A wreck: stopped at once, and stands there, no horn, no fright.
    const horns: number[] = [];
    hit.bus.on("VehicleHorned", (h) => horns.push(h.vehicleId));
    // In her sight, 6 m off its right side, looking at it: out of it a wreck goes (ADR-0130 stage 4, `traffic-wreck`).
    const by = lanePose(TRAFFIC_ROUTES[b.vehicle.route]!, b.vehicle.s + 3, 6);
    teleportPlayer(hit, ground(by.x, by.z), Math.atan2(b.position.x - by.x, b.position.z - by.z));
    b.vehicle.damage = 1;
    steps([hit], 1);
    expect(b.vehicle.v).toBe(0);
    const stood = { ...b.position };
    steps([hit], 180);
    expect(hit.world.has(b)).toBe(true);
    expect(b.vehicle.v).toBe(0);
    expect(Math.hypot(b.position.x - stood.x, b.position.z - stood.z)).toBe(0);
    expect(b.vehicle.panic).toBeNull();
    expect(horns).not.toContain(b.id);
  });
});
