import { TESSEN_HOVER, hoverRest } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import type { Entity } from "../src/world/components";
import { nextCarId } from "../src/world/vehicle/saved-cars";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { FLOOR, floorAt } from "./fixtures/determinism-floor";

/*
 * The patrol car in the vehicle system (ADR-0116 §3 pkt 3, stage 1), on the determinism test's floor
 * (a test world far from the city; nothing of the city's has the patrol car yet): with nobody at its
 * stick it settles at its idle hover, its entity on the ground under it; dropped hard onto its stop it
 * is hit as a car driven into a wall (`VehicleHit`, the damage past 2.5 m/s).
 */
type Car = Entity & { car: CarState };

const onTheFloor = (): { sim: Simulation; car: Car } => {
  const sim = Simulation.create({ seed: 7, chunks: FLOOR, crowd: "off", traffic: "off" });
  const at = floorAt(30, -40);
  const car = newCar("tessen-hover", at.x, 0, at.z, 0);
  const e = sim.world.add({ id: nextCarId(sim.world), position: { ...at }, prevPosition: { ...at }, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "tessen-hover", tint: 0 }, car }) as Car;
  return { sim, car: e };
};

describe("the patrol car in the vehicle system (ADR-0116 stage 1)", () => {
  it("left alone sinks to its idle hover and sleeps, its entity standing on the floor under its middle", () => {
    const { sim, car } = onTheFloor();
    for (let i = 0; i < 300; i++) sim.step();
    expect(car.car.asleep).toBe(true);
    expect(car.car.pos.y - (hoverRest(TESSEN_HOVER) - TESSEN_HOVER.repulsors.hover)).toBeCloseTo(TESSEN_HOVER.repulsors.idle, 1);
    // The entity at the ground under a car at its hover: its idle hover 0.37 m under the hover's.
    expect(car.position.y).toBeCloseTo(TESSEN_HOVER.repulsors.idle - TESSEN_HOVER.repulsors.hover, 2);
    expect(sim.session.driving).toBeNull();
  });

  it("dropped onto its hard stop at 8 m/s is hit, and damaged, as a car into a wall", () => {
    const { sim, car } = onTheFloor();
    const hits: number[] = [];
    sim.bus.on("VehicleHit", (e) => {
      if (e.vehicleId === car.id) hits.push(e.energy);
    });
    car.car.pos = { ...car.car.pos, y: car.car.pos.y - 0.3 };
    car.car.vel = { x: 0, y: -8, z: 0 };
    for (let i = 0; i < 30; i++) sim.step();
    expect(hits.length).toBeGreaterThan(0);
    expect(car.car.damage).toBeGreaterThan(0);
  });
});
