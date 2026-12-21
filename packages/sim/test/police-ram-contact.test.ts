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
 * Ramming the police is her driving into a patrol car along the contact (G-1789, ADR-0130 §6 `crashIsHers`): her own
 * speed into it along the contact's normal and the closing speed along it, both past `RAM_SPEED` (4 m/s), not along the
 * line between the cars' middles. On the determinism floor: a patrol car of Tessen's heading north at `theirs` km/h,
 * driven along its heading each step; her sedan `her` km/h at `angle` degrees east of north, its middle `at` (m, east
 * and north of the patrol's); a guard of Tessen 10 m east of the patrol.
 */
type Car = Entity & { car: CarState };
type Vehicle = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const HALF = halfSize("tessen-hover");
const SEDAN = bodySpec("sedan").half;

const crash = (her: number, angle: number, at: { x: number; z: number }, theirs: number) => {
  const sim = Simulation.create({ seed: 7, chunks: FLOOR, crowd: "off", traffic: "off" });
  teleportPlayer(sim, FLOOR_START);
  sim.step();
  const [px, pz] = [40, -45];
  const start = floorAt(px + at.x, pz + at.z);
  teleportPlayer(sim, start);
  sim.step();
  const yaw = (angle * Math.PI) / 180;
  const car = newCar("sedan", start.x, 0, start.z, yaw);
  car.vel = { x: (Math.sin(yaw) * her) / 3.6, y: 0, z: (Math.cos(yaw) * her) / 3.6 };
  const e = sim.world.add({ id: nextCarId(sim.world), position: { ...start }, prevPosition: { ...start }, yaw, prevYaw: yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Car;
  sim.session.driving = e.id;
  const there = floorAt(px, pz);
  const speed = theirs / 3.6;
  const patrol = { unit: 0, seen: 0, sees: false, follow: 0, rest: 0, cap: Infinity };
  const vehicle = sim.world.add({
    id: e.id + 1,
    position: { ...there },
    prevPosition: { ...there },
    yaw: 0,
    prevYaw: 0,
    pitch: 0,
    view: { kind: "vehicle", model: "tessen-hover", tint: 0 },
    velocity: { x: 0, y: 0, z: speed },
    vehicle: { route: 0, index: 0, guest: false, half: HALF, s: 0, v: speed, aside: 0, blocked: 0, horn: 0, panic: null, patrol, damage: 0 },
  }) as Vehicle;
  guardAt(sim, 9001, floorAt(px + 10, pz + 2), -Math.PI / 2);
  const reports = record(sim, "CrimeReported");
  const hits = record(sim, "VehicleHit");
  for (let i = 0; i < 40; i++) {
    vehicle.position = { ...vehicle.position, z: vehicle.position.z + speed * SIM_DT };
    sim.step();
  }
  const struck = hits.some((h) => h.vehicleId === vehicle.id && h.struck);
  const assault = reports.filter((c) => c.crime === "policeAssault").length;
  return { sim, struck, assault };
};

/** Her car square into the patrol car's left side `back` m behind its middle, 5 cm off it, `her` km/h east; the patrol at `theirs` km/h. */
const intoSide = (her: number, back: number, theirs: number) => crash(her, 90, { x: -(HALF.w + SEDAN.z + 0.05), z: -back }, theirs);

describe("her car into a patrol car of Tessen's along the contact (G-1789, ADR-0130 §6)", () => {
  it("30 km/h into the side of the rear half of a patrol driving 40 km/h is ramming it: policeAssault, heat 2", () => {
    const { sim, struck, assault } = intoSide(30, HALF.l * 0.6, 40);
    expect(struck).toBe(true);
    expect(assault).toBe(1);
    expect(sim.domain.heat).toMatchObject({ level: 2, faction: "tessen" });
  });

  it("a scrape along the side of one standing, 10° at 30 km/h (1.45 m/s into it), is no ramming: no policeAssault, no heat 2", () => {
    // Her sedan's right side 0.2 m off the patrol's left, her middle 1.5 m behind its middle.
    const { sim, struck, assault } = crash(30, 10, { x: -(HALF.w + SEDAN.x + 0.2), z: -1.5 }, 0);
    expect(struck).toBe(true);
    expect(assault).toBe(0);
    expect(sim.domain.heat.level).toBeLessThan(2);
  });

  it("the threshold from both sides into the side of one driving 40 km/h: 4.5 m/s square into it is ramming, 3.5 m/s a bump", () => {
    expect(intoSide(4.5 * 3.6, HALF.l * 0.6, 40).assault).toBe(1);
    const bump = intoSide(3.5 * 3.6, HALF.l * 0.6, 40);
    expect(bump.struck).toBe(true);
    expect(bump.assault).toBe(0);
  });

  it("the closing speed's threshold from both sides into the rear of one driving 20 km/h: 4.5 m/s faster is ramming, 3.5 m/s a bump", () => {
    const rear = { x: 0, z: -(HALF.l + SEDAN.z + 0.05) };
    expect(crash(20 + 4.5 * 3.6, 0, rear, 20).assault).toBe(1);
    const bump = crash(20 + 3.5 * 3.6, 0, rear, 20);
    expect(bump.struck).toBe(true);
    expect(bump.assault).toBe(0);
  });
});
