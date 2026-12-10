import { type StrikeKind, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { deriveRandom } from "../src/rng/derive-random";
import { frontOf } from "../src/world/vehicle/strike-front";
import { MU, type StrikePlan, type StrikeWorld, planStrike } from "../src/world/vehicle/strike-track";

/*
 * A thrown body's slide down and up a slope (G-1206): the weight's share along the slope speeds it down and
 * slows it up, as a block's on an incline with Coulomb friction, a = g (sin θ − μ cos θ) down the slope.
 * The slope starts past where the body lands, so the flights are the same and only the slides differ.
 */

const SEEDS = [1, 2, 3];
const G = 9.81;
const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

const throwAlong = (world: StrikeWorld, kmh: number, kind: StrikeKind, seed: number): StrikePlan => {
  const speed = kmh / 3.6;
  const rng = deriveRandom(seed, "g1206");
  const at = { x: 0, y: world.floor(0, 0, Infinity), z: 0 };
  return planStrike({ kind, speed, at, push: { x: 1, z: 0 }, carVel: { x: speed, z: 0 }, out: { x: 0, z: -1 }, front: frontOf("sedan"), carMass: vehicleSpec("sedan").mass, draw: () => rng.next() }, world);
};

/** Level up to `from`, then rising `rise` a metre along x (falling when negative); no solids. */
const sloped = (from: number, rise: number): StrikeWorld => ({ floor: (x) => (x > from ? rise * (x - from) : 0), wall: () => null });
const flat = sloped(0, 0);
const landX = (plan: StrikePlan): number => plan.track.find((p) => p.t >= plan.landT)!.at.x;

describe("a thrown body's slide on a slope (G-1206)", () => {
  const S = 0.3;
  for (const kind of ["forward", "wrap"] as const)
    it(`${kind} at 40 km/h: down a slope of 0.3 slides further than on the level and up it shorter, as Coulomb's incline (median of seeds 1..3)`, () => {
      const level = SEEDS.map((seed) => throwAlong(flat, 40, kind, seed));
      // The slope starts half a metre past each seed's landing on the level.
      const from = level.map((p) => landX(p) + 0.5);
      const down = SEEDS.map((seed, i) => throwAlong(sloped(from[i]!, -S), 40, kind, seed));
      const up = SEEDS.map((seed, i) => throwAlong(sloped(from[i]!, S), 40, kind, seed));
      const beyond = (plans: StrikePlan[]): number[] => plans.map((p, i) => p.rest.at.x - from[i]!);
      const say = (xs: number[]): string => xs.map((d) => d.toFixed(2)).join(" ");
      const [l, d, u] = [beyond(level), beyond(down), beyond(up)];
      expect(median(d), `down ${say(d)} level ${say(l)}`).toBeGreaterThan(median(l) + 0.5);
      expect(median(u), `up ${say(u)} level ${say(l)}`).toBeLessThan(median(l) - 0.5);
      // Coulomb's incline in plan: the level's slide v²/(2gμ) becomes v²(1 + s²)/(2g(μ ± s)) (the speed along the ground kept at the kink).
      const ratio = (plans: StrikePlan[], s: number): number[] => plans.map((p, i) => (p.rest.at.x - from[i]!) / l[i]! / ((p.mu * (1 + s * s)) / (p.mu + s)));
      for (const r of [...ratio(down, -S), ...ratio(up, S)]) expect(r, `down ${say(ratio(down, -S))} up ${say(ratio(up, S))}`).toBeCloseTo(1, 1);
    });

  it("down a long slope of 0.2, gentler than the friction's angle, the slide stops, and on the level too (seeds 1..3)", () => {
    const gentle = 0.2;
    for (const seed of SEEDS)
      for (const world of [sloped(-100, -gentle), flat]) {
        const plan = throwAlong(world, 60, "forward", seed);
        // The slide's own length on the slope, at the least deceleration g (μ − s) / (1 + s²) from faster than it lands.
        const most = ((60 / 3.6) ** 2 * (1 + gentle * gentle)) / (2 * G * (MU.from - gentle));
        expect(plan.rest.at.x - landX(plan), `seed ${seed}`).toBeLessThan(most);
        expect(plan.rest.t, `seed ${seed}`).toBeLessThan(8);
      }
  });
});
