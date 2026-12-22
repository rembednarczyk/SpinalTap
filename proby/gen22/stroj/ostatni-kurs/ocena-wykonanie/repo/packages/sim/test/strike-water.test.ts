import { vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { W3_BASIN_WATER, W3_WATER_Y } from "../src/content/tessen-w3/site";
import { deriveRandom } from "../src/rng/derive-random";
import type { SimContext } from "../src/world/context";
import { roadHeightAt } from "../src/world/drive-surface";
import { strikeWorld } from "../src/world/vehicle/strike";
import { frontOf } from "../src/world/vehicle/strike-front";
import { LYING, planStrike } from "../src/world/vehicle/strike-track";
import { teleportPlayer } from "./helpers";
import { WALKER, walker } from "./strike-helpers";

/*
 * A pedestrian thrown into W-3's basin sinks (G-1185, the user's decision of 10.12): the cars drive on its
 * open water (G-1141), the throw passes through it to the floor dug a metre under it, and a survivor gets up
 * there, in the water to the waist. The probe of G-1157: from the bank at (2503, 460), east at 40 km/h.
 */

const SPEED = 40 / 3.6;
const inBasin = (x: number, z: number): boolean => x >= W3_BASIN_WATER.minX && x <= W3_BASIN_WATER.maxX && z >= W3_BASIN_WATER.minZ && z <= W3_BASIN_WATER.maxZ;

describe("a pedestrian thrown into W-3's basin (G-1185)", () => {
  it("sinks through its surface to the dug floor and gets up there, in the water to the waist (seeds 1..3)", () => {
    const sim = Simulation.create({ seed: 1, crowd: "off", traffic: "off" });
    teleportPlayer(sim, ground(2495, 445));
    sim.step();
    const g = sim.streamer.ground;
    const world = strikeWorld({ streamer: sim.streamer, world: sim.world } as unknown as SimContext);
    const at = ground(2503, 460);
    for (const seed of [1, 2, 3]) {
      const rng = deriveRandom(seed, "g1185");
      const plan = planStrike(
        { kind: "wrap", speed: SPEED, at, push: { x: 1, z: 0 }, carVel: { x: SPEED, z: 0 }, out: { x: 0, z: -1 }, front: frontOf("sedan"), carMass: vehicleSpec("sedan").mass, draw: () => rng.next() },
        world,
      );
      const rest = plan.rest.at;
      expect(inBasin(rest.x, rest.z), `seed ${seed}: ${rest.x},${rest.z}`).toBe(true);
      const bed = g.heightAt(rest.x, rest.z);
      expect(bed, `seed ${seed}`).toBeLessThan(W3_WATER_Y - 0.8);
      // It lands and lies on the floor under the water, never on its surface.
      expect(plan.hits.find((h) => h.part === "ground")!.at.y, `seed ${seed}`).toBeLessThan(W3_WATER_Y - 0.5);
      // Lying on the cars' floor under the water: the ground there with its lift as drawn (ADR-0045).
      expect(rest.y - LYING, `seed ${seed}`).toBeCloseTo(roadHeightAt(g, rest.x, rest.z), 6);
      // Alive, it gets up on that floor: the water's surface at its waist.
      const w = walker(sim, at, { id: WALKER + seed });
      sim.world.addComponent(w, "struck", { phase: "thrown", t: 0, yaw: 0, spot: { ...at }, run: { plan, t: 0, fatal: false, dealt: false, up: plan.rest.t + 1, hits: [...plan.hits], by: w.id, speed: SPEED } });
      for (let i = 0; i < 60 * 12 && w.struck; i++) sim.step();
      expect(w.struck, `seed ${seed}`).toBeUndefined();
      expect(w.position.y, `seed ${seed}`).toBeCloseTo(bed, 2);
      expect(W3_WATER_Y - w.position.y, `seed ${seed}`).toBeGreaterThan(0.8);
      expect(W3_WATER_Y - w.position.y, `seed ${seed}`).toBeLessThan(1.2);
    }
  });
});
