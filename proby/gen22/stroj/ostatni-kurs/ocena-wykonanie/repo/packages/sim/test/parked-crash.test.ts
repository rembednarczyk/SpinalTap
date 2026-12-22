import { CRASH_SPEC, type DomainEvents, EMPTY_INPUT, VEHICLE_SIZE, type Vec3, type VehicleModel, wreckEnergy } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import { PARKED_CARS } from "../src/content/parked-cars";
import { parkedPlace } from "../src/content/parked-taken";
import type { Entity } from "../src/world/components";
import { BREAK_IN_PROMPT } from "../src/world/vehicle/break-in";
import { nextCarId } from "../src/world/vehicle/saved-cars";
import type { CarState } from "../src/world/vehicle/state";
import { carAt, sedanBeside, teleportPlayer } from "./helpers";

/*
 * A car into a parked car of the street (ADR-0130 §4, stage 5): the crash's energy shared by the two bodies' masses in
 * a crash (`CRASH_SPEC`, the parked one at rest), the parked car's share kept in the session by its place on the map
 * (`street.parkedDamage`), handed over to the car she breaks it into (a wreck does not start), forgotten by a load.
 */
type Car = Entity & { car: CarState };

/** The street's parked sedan by Plac Litewski, by the side she breaks in at (`sedanBeside`), a game streamed in round it. */
const besideParked = (): { sim: Simulation; index: number; place: string; stand: Vec3 } => {
  const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  const { index, stand } = sedanBeside();
  teleportPlayer(sim, stand, 0);
  sim.step();
  return { sim, index, place: parkedPlace(PARKED_CARS[index]!), stand };
};

type Hit = DomainEvents["VehicleHit"];

/**
 * A `model` side on into the parked sedan's free side at `kmh`, nobody at its wheel, after 1 s; the parked one with
 * `damage` already in the session's count. The crash's events in order, and the parked car's entity.
 */
const intoParked = (
  model: VehicleModel,
  kmh: number,
  damage = 0,
): { sim: Simulation; place: string; stand: Vec3; car: Car; parked: Entity; hits: Hit[]; wrecked: DomainEvents["VehicleWrecked"][] } => {
  const { sim, index, place, stand } = besideParked();
  if (damage > 0) sim.session.street.parkedDamage.set(place, damage);
  const parked = sim.world.with("parkedCar").entities.find((e) => e.parkedCar.place === place)!;
  const hits: Hit[] = [];
  const wrecked: DomainEvents["VehicleWrecked"][] = [];
  sim.bus.on("VehicleHit", (h) => hits.push(h));
  sim.bus.on("VehicleWrecked", (w) => wrecked.push(w));
  const p = PARKED_CARS[index]!;
  // Her out of the way, the car the parked one's width and its own and 2 m off its left (heading (sin, cos) turned to (-cos, sin)).
  teleportPlayer(sim, { x: p.x + Math.sin(p.yaw) * 12, y: p.y + 0.05, z: p.z + Math.cos(p.yaw) * 12 }, 0);
  const out = VEHICLE_SIZE.sedan.width / 2 + VEHICLE_SIZE[model].width / 2 + 2;
  const [lx, lz] = [-Math.cos(p.yaw), Math.sin(p.yaw)];
  const car = carAt(sim, model, p.x + lx * out, p.z + lz * out, p.yaw);
  car.vel = { x: (-lx * kmh) / 3.6, y: 0, z: (-lz * kmh) / 3.6 };
  const at = { ...car.pos };
  const e = sim.world.add({ id: nextCarId(sim.world), position: { ...at }, prevPosition: { ...at }, yaw: p.yaw, prevYaw: p.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model, tint: 0 }, car }) as Car;
  for (let i = 0; i < 60; i++) sim.step();
  return { sim, place, stand, car: e, parked, hits, wrecked };
};

/** She breaks into the parked sedan from where she stands by it: the car she is at the wheel of. */
const breakIn = (sim: Simulation, stand: Vec3): Car => {
  teleportPlayer(sim, stand, 0);
  for (let i = 0; i < 120 && sim.session.focusPrompt !== BREAK_IN_PROMPT; i++) sim.step();
  expect(sim.session.focusPrompt).toBe(BREAK_IN_PROMPT);
  sim.step({ ...EMPTY_INPUT, interact: true });
  return sim.world.with("car").entities.find((e) => e.id === sim.session.driving) as Car;
};

describe("a car into a parked car (ADR-0130 stage 5)", () => {
  it("shares the crash's energy by the two bodies' masses in a crash", () => {
    const crash = intoParked("delivery", 40);
    const { sim, place, car, hits } = crash;
    const parked = sim.session.street.parkedDamage.get(place) ?? 0;
    expect(car.car.damage).toBeGreaterThan(0);
    // Each hit's shares stand as the masses the other way round (b = a · mA / mB), whatever the hits: the parked sedan
    // (1.35 t) took 3.2 / 1.35 of the delivery van's energy.
    const mine = car.car.damage * wreckEnergy("delivery");
    expect(parked * wreckEnergy("sedan")).toBeCloseTo((mine * CRASH_SPEC.delivery.mass) / CRASH_SPEC.sedan.mass, 3);
    // The heavier van much less hurt than by a wall at 40 km/h ((40 / 87.6)² ≈ 0.21; its share ((40 · 1.35 / 4.55) / 87.6)² ≈ 0.018).
    expect(car.car.damage).toBeLessThan(0.05);
    expect(parked).toBeGreaterThan(0.05);
    // Each hit has its two events, the struck parked car's first (ADR-0130 §5): one sound by their sum, the crash's
    // ½ μ v², at the closing speed the van's share gives back (ΔvA = v · mB / (mA + mB), its share ½ mA ΔvA²).
    const [mA, mB] = [CRASH_SPEC.delivery.mass, CRASH_SPEC.sedan.mass];
    const struck = hits.filter((h) => h.struck);
    expect(struck.length).toBeGreaterThan(0);
    for (const h of struck) {
      expect(h.vehicleId).toBe(crash.parked.id);
      expect(h.other).toBe(car.id);
      const mineHit = hits[hits.indexOf(h) + 1]!;
      expect(mineHit).toMatchObject({ vehicleId: car.id, other: crash.parked.id });
      expect(mineHit.struck).toBeUndefined();
      const v = (Math.sqrt((2 * mineHit.energy) / mA) * (mA + mB)) / mB;
      expect(h.energy + mineHit.energy).toBeCloseTo((0.5 * mA * mB * v * v) / (mA + mB), 3);
      expect(h.energy).toBeCloseTo((mineHit.energy * mA) / mB, 3);
    }
    expect(crash.wrecked).toEqual([]);
    // The van bounced off it as off a wall (the parked car does not move): back from it, not through it.
    expect(sim.world.with("parkedCar").entities.some((e) => e.parkedCar.place === place)).toBe(true);
  });

  it("is wrecked once by the crash that takes its count past a wreck's worth", () => {
    const { sim, place, parked, wrecked } = intoParked("delivery", 40, 0.99);
    expect(sim.session.street.parkedDamage.get(place)).toBe(1);
    expect(wrecked.filter((w) => w.vehicleId === parked.id)).toHaveLength(1);
  });

  it("hands its damage over to the car she breaks it into, and a wreck's engine does not start", () => {
    const crashed = intoParked("delivery", 40);
    const counted = crashed.sim.session.street.parkedDamage.get(crashed.place)!;
    expect(counted).toBeGreaterThan(0);
    crashed.sim.world.remove(crashed.car);
    expect(breakIn(crashed.sim, crashed.stand).car.damage).toBe(counted);
    expect(crashed.sim.session.street.parkedDamage.has(crashed.place)).toBe(false);
    // A wreck's worth of crashes into it: broken into, it does not start.
    const { sim, place, stand } = besideParked();
    sim.session.street.parkedDamage.set(place, 1);
    const wreck = breakIn(sim, stand);
    expect(wreck.car.damage).toBe(1);
    for (let i = 0; i < 600 && sim.session.carAct; i++) sim.step();
    expect(sim.session.carAct).toBeNull();
    const from = { ...wreck.position };
    for (let i = 0; i < 90; i++) sim.step({ ...EMPTY_INPUT, moveZ: 1 });
    expect(Math.hypot(wreck.position.x - from.x, wreck.position.z - from.z)).toBeLessThan(0.2);
  });

  it("is kept in the session only: a load forgets it", () => {
    const { sim, place } = intoParked("delivery", 40);
    expect(sim.session.street.parkedDamage.get(place)).toBeGreaterThan(0);
    const snap = JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as ReturnType<Simulation["snapshot"]>;
    const loaded = Simulation.fromSnapshot(snap, undefined, "off", "off");
    expect(loaded.session.street.parkedDamage.size).toBe(0);
    expect(loaded.world.with("parkedCar").entities.some((e) => e.parkedCar.place === place)).toBe(true);
  });
});
