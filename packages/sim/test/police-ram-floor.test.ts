import { bodySpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import { SIM_DT } from "../src/step-rate";
import type { Entity } from "../src/world/components";
import { halfSize } from "../src/world/traffic";
import { nextCarId } from "../src/world/vehicle/saved-cars";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { FLOOR, FLOOR_START, floorAt } from "./fixtures/determinism-floor";
import { teleportPlayer } from "./helpers";
import { record } from "./strike-helpers";
import { patrol as guardAt } from "./takedown-scenes";

/*
 * Ramming the police is her driving into a patrol car (ADR-0116 stage 8c2, G-1786): her own speed into it and the
 * closing speed both past `RAM_SPEED` (4 m/s); a patrol car driving into her standing car is none, however hard.
 * On the determinism floor: her sedan north at `her` km/h, a patrol car of Tessen's 5 cm ahead driven along its heading
 * each step at `theirs` km/h (below zero: coming at her), a guard of Tessen 10 m east of the crash facing it.
 */
type Car = Entity & { car: CarState };
type Vehicle = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const crash = (her: number, theirs: number) => {
  const sim = Simulation.create({ seed: 7, chunks: FLOOR, crowd: "off", traffic: "off" });
  teleportPlayer(sim, FLOOR_START);
  sim.step();
  const at = floorAt(48, -50);
  teleportPlayer(sim, at);
  sim.step();
  const car = newCar("sedan", at.x, 0, at.z, 0);
  car.vel = { x: 0, y: 0, z: her / 3.6 };
  const e = sim.world.add({ id: nextCarId(sim.world), position: { ...at }, prevPosition: { ...at }, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Car;
  sim.session.driving = e.id;
  const half = halfSize("tessen-hover");
  const there = floorAt(48, -50 + bodySpec("sedan").half.z + half.l + 0.05);
  const [yaw, speed] = theirs < 0 ? [Math.PI, -theirs / 3.6] : [0, theirs / 3.6];
  const patrol = { unit: 0, seen: 0, sees: false, follow: 0, rest: 0, cap: Infinity };
  const vehicle = sim.world.add({
    id: e.id + 1,
    position: { ...there },
    prevPosition: { ...there },
    yaw,
    prevYaw: yaw,
    pitch: 0,
    view: { kind: "vehicle", model: "tessen-hover", tint: 0 },
    velocity: { x: 0, y: 0, z: Math.cos(yaw) * speed },
    vehicle: { route: 0, index: 0, guest: false, half, s: 0, v: speed, aside: 0, blocked: 0, horn: 0, panic: null, patrol, damage: 0 },
  }) as Vehicle;
  guardAt(sim, 9001, floorAt(58, -48), -Math.PI / 2);
  const reports = record(sim, "CrimeReported");
  const hits = record(sim, "VehicleHit");
  for (let i = 0; i < 40; i++) {
    vehicle.position = { ...vehicle.position, z: vehicle.position.z + Math.cos(yaw) * vehicle.vehicle.v * SIM_DT };
    sim.step();
  }
  const struck = hits.some((h) => h.vehicleId === vehicle.id && h.struck);
  const assault = reports.filter((c) => c.crime === "policeAssault").length;
  return { sim, struck, assault, rammed: sim.session.street.rammedCars.has(vehicle.vehicle) };
};

describe("her car into a patrol car of Tessen's on the floor (ADR-0116 stage 8c2, G-1786)", () => {
  it("a patrol car driving 40 km/h into her standing car is no ramming of hers: no policeAssault, no heat", () => {
    const { sim, struck, assault, rammed } = crash(0, -40);
    expect(struck).toBe(true);
    expect(rammed).toBe(false);
    expect(assault).toBe(0);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("her car driven 30 km/h into the patrol car standing is ramming it: policeAssault, heat 2", () => {
    const { sim, assault, rammed } = crash(30, 0);
    expect(rammed).toBe(true);
    expect(assault).toBe(1);
    expect(sim.domain.heat).toMatchObject({ level: 2, faction: "tessen" });
  });

  it("the threshold from both sides into one standing: 4.5 m/s is ramming, 3.5 m/s a bump", () => {
    expect(crash(4.5 * 3.6, 0).assault).toBe(1);
    const bump = crash(3.5 * 3.6, 0);
    expect(bump.struck).toBe(true);
    expect(bump.assault).toBe(0);
  });

  it("head on, her own speed decides: 4.5 m/s of hers into one coming at 30 km/h is ramming, 3.5 m/s none", () => {
    expect(crash(4.5 * 3.6, -30).assault).toBe(1);
    const slow = crash(3.5 * 3.6, -30);
    expect(slow.struck).toBe(true);
    expect(slow.assault).toBe(0);
  });
});
