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
      // Coulomb's incline in plan, the speed along the ground kept at the kink: the level's slide v²/(2gμ) becomes v²/(2g(μ ± s)).
      const ratio = (plans: StrikePlan[], s: number): number[] => plans.map((p, i) => (p.rest.at.x - from[i]!) / l[i]! / (p.mu / (p.mu + s)));
      for (const r of [...ratio(down, -S), ...ratio(up, S)]) expect(Math.abs(r - 1), `down ${say(ratio(down, -S))} up ${say(ratio(up, S))}`).toBeLessThan(0.02);
    });

  it("down a long slope of 0.2, gentler than the friction's angle, the slide stops, and on the level too (seeds 1..3)", () => {
    const gentle = 0.2;
    for (const seed of SEEDS)
      for (const world of [sloped(-100, -gentle), flat]) {
        const plan = throwAlong(world, 60, "forward", seed);
        // The slide's own length in plan on the slope, v²/(2g(μ − s)) at the least friction from faster than it lands.
        const most = (60 / 3.6) ** 2 / (2 * G * (MU.from - gentle));
        expect(plan.rest.at.x - landX(plan), `seed ${seed}`).toBeLessThan(most);
        expect(plan.rest.t, `seed ${seed}`).toBeLessThan(8);
      }
  });
});

describe("a thrown body's slide over uneven ground on the level (G-1206, round 2)", () => {
  /** Level up to `from`, then `shape` of the way past it; no solids. */
  const past = (from: number, shape: (d: number) => number): StrikeWorld => ({ floor: (x) => (x > from ? shape(x - from) : 0), wall: () => null });
  const frac = (x: number): number => x - Math.floor(x);
  /** Over a stretch with no fall on the whole, the slide past `from` against the level's (median of seeds 1..3, forward and wrap at 40 km/h). */
  const against = (shape: (d: number) => number): { kind: string; level: number[]; uneven: number[]; t: number[] }[] =>
    (["forward", "wrap"] as const).map((kind) => {
      const level = SEEDS.map((seed) => throwAlong(flat, 40, kind, seed));
      const from = level.map((p) => landX(p) + 0.5);
      const uneven = SEEDS.map((seed, i) => throwAlong(past(from[i]!, shape), 40, kind, seed));
      return { kind, level: level.map((p, i) => p.rest.at.x - from[i]!), uneven: uneven.map((p, i) => p.rest.at.x - from[i]!), t: uneven.map((p) => p.rest.t) };
    });
  const say = (xs: number[]): string => xs.map((d) => d.toFixed(2)).join(" ");

  it("kerbs up and ramps down (0.1 m a metre, 0.3 m in half a metre, paving of 4 cm in 5 cm) do not pump the slide past the level's", () => {
    for (const [h, run] of [
      [0.1, 1],
      [0.3, 0.5],
      [0.04, 0.05],
    ] as const)
      for (const r of against((d) => h * (1 - frac(d / run)))) {
        const why = `${h}/${run} ${r.kind}: uneven ${say(r.uneven)} level ${say(r.level)} t ${say(r.t)}`;
        expect(median(r.uneven), why).toBeLessThanOrEqual(median(r.level) * 1.01 + 0.05);
        expect(Math.max(...r.t), why).toBeLessThan(8);
      }
  });

  it("humps of 5 cm every half a metre leave the slide within 2% of the level's", () => {
    for (const r of against((d) => 0.05 * Math.sin((2 * Math.PI * d) / 0.5))) {
      const why = `${r.kind}: humps ${say(r.uneven)} level ${say(r.level)}`;
      expect(Math.abs(median(r.uneven) / median(r.level) - 1), why).toBeLessThan(0.02);
    }
  });
});
