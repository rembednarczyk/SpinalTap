import { type VehicleModel, CRASH_SPEC, wreckEnergy } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import type { Entity } from "../src/world/components";
import { nextCarId } from "../src/world/vehicle/saved-cars";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { FLOOR, FLOOR_START, floorAt } from "./fixtures/determinism-floor";
import { teleportPlayer } from "./helpers";

/*
 * A car into a wall with the crash parameters of its body (ADR-0130 stage 1), on the determinism test's floor: the
 * hit's energy is ½ m v² at its mass in a crash (a delivery van's 3.2 t, not the 1.35 t it drives as), and its
 * damage is the energy over its body's `wreckEnergy`, so a delivery van takes a sedan's damage, as before the table.
 */
type Car = Entity & { car: CarState };

/**
 * A `model` sent north at `kmh` into the floor's glass building (its south face at z 31), its energies and damage
 * after 1 s, and its speed (km/h) north at the end of the step of the first hit.
 */
const intoTheWall = (model: VehicleModel, kmh: number): { energies: number[]; damage: number; after: number } => {
  const sim = Simulation.create({ seed: 7, chunks: FLOOR, crowd: "off", traffic: "off" });
  // The player on the floor, so the first step streams it in with its buildings.
  teleportPlayer(sim, FLOOR_START);
  sim.step();
  const at = floorAt(28, 26);
  const car = newCar(model, at.x, 0, at.z, 0);
  car.vel = { x: 0, y: 0, z: kmh / 3.6 };
  const e = sim.world.add({ id: nextCarId(sim.world), position: { ...at }, prevPosition: { ...at }, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model, tint: 0 }, car }) as Car;
  const energies: number[] = [];
  sim.bus.on("VehicleHit", (h) => {
    if (h.vehicleId === e.id) energies.push(h.energy);
  });
  let after = Number.NaN;
  for (let i = 0; i < 60; i++) {
    sim.step();
    if (energies.length > 0 && Number.isNaN(after)) after = e.car.vel.z * 3.6;
  }
  return { energies, damage: e.car.damage, after };
};

describe("a car into a wall with its body's crash parameters (ADR-0130 stage 1)", () => {
  it("hits at its mass in a crash and is damaged by its body's wreck energy", () => {
    const delivery = intoTheWall("delivery", 50);
    expect(delivery.energies.length).toBeGreaterThan(0);
    const hit = Math.max(...delivery.energies);
    // The speed into the wall out of the hit's energy at the delivery van's 3.2 t: about the 50 km/h it was sent at.
    const speed = Math.sqrt((2 * hit) / CRASH_SPEC.delivery.mass) * 3.6;
    expect(speed).toBeGreaterThan(40);
    expect(speed).toBeLessThan(52);
    expect(delivery.damage).toBeCloseTo(hit / wreckEnergy("delivery"), 9);
    // A sedan sent alike: about its damage, (v / 87.6 km/h)² each.
    const sedan = intoTheWall("sedan", 50);
    expect(delivery.damage).toBeGreaterThan(0.2);
    expect(Math.abs(delivery.damage - sedan.damage)).toBeLessThan(0.05);
    // Back off the wall at its bounce, 0.15 of the speed into it (some 7.5 km/h), whatever its mass: a wall is an
    // infinite mass, the crash's shares by the masses (ADR-0130 stage 2) never touch it.
    for (const c of [delivery, sedan]) {
      expect(c.after).toBeLessThan(-5);
      expect(c.after).toBeGreaterThan(-9);
    }
  });
});
