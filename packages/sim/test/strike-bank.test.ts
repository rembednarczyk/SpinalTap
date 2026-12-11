import { type StrikeKind, type StrikeTrackPoint, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { W3_BASIN_FLOOR } from "../src/content/tessen-w3/site";
import { deriveRandom } from "../src/rng/derive-random";
import type { SimContext } from "../src/world/context";
import { strikeWorld } from "../src/world/vehicle/strike";
import { frontOf } from "../src/world/vehicle/strike-front";
import { LYING, type StrikeWorld, planStrike } from "../src/world/vehicle/strike-track";
import { teleportPlayer } from "./helpers";

/*
 * A thrown body's slide climbs no bank steeper than a walkable slope (G-1197): from the bed of W-3's basin
 * towards its banks (north 1.1 m a metre, east 0.3 then 0.9) the slide stops at the foot of the steep part as
 * at a wall, as a character controller's slope limit stops it, and down a bank it still goes down to the bed.
 */

const SEEDS = [1, 2, 3];
/** The most a slide rises a metre of its way (the glitch's test of acceptance). */
const CLIMB = 0.5;
const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

const throwFrom = (world: StrikeWorld, x: number, z: number, dx: number, dz: number, kmh: number, kind: StrikeKind, seed: number, stream = "g1197") => {
  const speed = kmh / 3.6;
  const rng = deriveRandom(seed, stream);
  const at = { x, y: world.floor(x, z, Infinity), z };
  const push = { x: dx, z: dz };
  return planStrike({ kind, speed, at, push, carVel: { x: dx * speed, z: dz * speed }, out: { x: dz, z: -dx }, front: frontOf("sedan"), carMass: vehicleSpec("sedan").mass, draw: () => rng.next() }, world);
};

/** How far the slide rises over the most a metre of its way allows: over any stretch of it, the rise less CLIMB a metre (a metre at least). */
const overClimb = (slide: readonly StrikeTrackPoint[]): number => {
  let worst = 0;
  for (let i = 0; i < slide.length; i++) {
    let way = 0;
    for (let j = i + 1; j < slide.length; j++) {
      way += Math.hypot(slide[j]!.at.x - slide[j - 1]!.at.x, slide[j]!.at.z - slide[j - 1]!.at.z);
      worst = Math.max(worst, slide[j]!.at.y - slide[i]!.at.y - CLIMB * Math.max(1, way));
    }
  }
  return worst;
};

describe("a thrown body's slide up a steep bank (G-1197)", () => {
  const sim = Simulation.create({ seed: 1, crowd: "off", traffic: "off" });
  teleportPlayer(sim, ground(2560, 465));
  sim.step();
  const world = strikeWorld({ streamer: sim.streamer, world: sim.world } as unknown as SimContext);

  it("from W-3's bed towards its banks rises no more than half a metre a metre (median of seeds 1..3)", () => {
    const cases = [
      ["north", 2550, 472, 0, 1],
      ["east", 2585, 465, 1, 0],
      ["north-east", 2584, 472, Math.SQRT1_2, Math.SQRT1_2],
    ] as const;
    for (const [name, x, z, dx, dz] of cases)
      for (const kmh of [40, 60])
        for (const kind of ["wrap", "forward"] as const) {
          const over = SEEDS.map((seed) => {
            const plan = throwFrom(world, x, z, dx, dz, kmh, kind, seed);
            return overClimb(plan.track.filter((p) => p.t >= plan.landT));
          });
          expect(median(over), `${name} ${kmh} km/h ${kind}: ${over.map((o) => o.toFixed(2)).join(" ")}`).toBeLessThanOrEqual(1e-6);
        }
  });

  it("under the bridge west of W-3 no slide climbs the abutment's strip, an edge met at a glance nor the bank by the deck's seam (G-1219)", () => {
    // G-1213's probe's throws by the culvert: a fender vault at 90-100 km/h along the river's bank under the bridge, where its
    // deck within 2 m of the bank is ground (G-062), a strip 2 m up. The bank's probe a metre ahead fell past the strip onto
    // the floor beyond it, or past an edge met at a glance, or read the bank's gradient across the deck's seam.
    const cases = [
      ["strip", 2499.5105, 428.9533, 3, 90, [1, 2, 3], "g1197"],
      ["bank", 2483.0202, 425.2578, 5, 100, [1, 2, 3], "g1197"],
      ["glance", 2473.8507, 423.8493, 6, 90, [7, 8, 9], "g1197s"],
    ] as const;
    for (const [name, x, z, a, kmh, seeds, stream] of cases) {
      const over = seeds.map((seed) => {
        const plan = throwFrom(world, x, z, -Math.cos((a * Math.PI) / 8), -Math.sin((a * Math.PI) / 8), kmh, "fender", seed, stream);
        // Held at the bank, the slide still comes to rest before the throw's longest 8 s and at a finite place.
        expect(plan.rest.t, `${name} s${seed}: rest at t`).toBeLessThan(8);
        expect([plan.rest.at.x, plan.rest.at.y, plan.rest.at.z].every(Number.isFinite), `${name} s${seed}: rest finite`).toBe(true);
        return overClimb(plan.track.filter((p) => p.t >= plan.landT));
      });
      expect.soft(median(over), `${name}: ${over.map((o) => o.toFixed(2)).join(" ")}`).toBeLessThanOrEqual(1e-6);
    }
  });

  it("down the north bank to the bed it still slides down, not held at the bank's edge (seeds 1..3)", () => {
    for (const seed of SEEDS) {
      const plan = throwFrom(world, 2550, 481, 0, -1, 40, "forward", seed);
      expect(plan.rest.at.z, `seed ${seed}`).toBeLessThan(477.5);
      expect(plan.rest.at.y - LYING, `seed ${seed}`).toBeCloseTo(W3_BASIN_FLOOR, 0);
    }
  });
});

describe("a sheer step stops the slide where the body meets it (G-1197, round 2)", () => {
  /** A flat floor with a sheer step of 0.6 m up across the way at x = STEP_X, and no solids. */
  const STEP_X = 8;
  const stepped: StrikeWorld = { floor: (x) => (x >= STEP_X ? 0.6 : 0), wall: () => null };

  it("at 40 km/h the body rests, and its blow is felt, within 0.3 m of the step's face (median of seeds 1..3)", () => {
    for (const kind of ["forward", "wrap"] as const) {
      const plans = SEEDS.map((seed) => throwFrom(stepped, 0, 0, 1, 0, 40, kind, seed));
      const rest = plans.map((p) => STEP_X - p.rest.at.x);
      const blow = plans.map((p) => STEP_X - (p.hits.find((h) => h.part === "wall")?.at.x ?? -Infinity));
      const say = (xs: number[]): string => `${kind}: ${xs.map((d) => d.toFixed(2)).join(" ")}`;
      expect(median(rest), say(rest)).toBeGreaterThan(0);
      expect(median(rest), say(rest)).toBeLessThanOrEqual(0.3);
      expect(median(blow), say(blow)).toBeGreaterThan(0);
      expect(median(blow), say(blow)).toBeLessThanOrEqual(0.3);
    }
  });
});
