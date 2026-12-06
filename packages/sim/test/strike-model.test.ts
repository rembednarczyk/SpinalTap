import { describe, expect, it } from "vitest";
import { deriveRandom } from "../src/rng/derive-random";
import { frontOf, strikeKind } from "../src/world/vehicle/strike-front";
import { impactRoll } from "../src/world/vehicle/strike";
import { deathRisk, either, wallRisk } from "../src/world/vehicle/strike-risk";
import { BODY_R, LYING, MU, type StrikeStart, type StrikeWorld, planStrike } from "../src/world/vehicle/strike-track";

/*
 * The pedestrian strike's model without a world (ADR-0118): the trajectory classes of Ravani et al.
 * (1981), the throw against Searle's band, the walls, and Tefft's (2011) risk of death from the seed.
 */

const G = 9.81;
const flat: StrikeWorld = { floor: () => 0, wall: () => null };
const kmh = (k: number): number => k / 3.6;
/** Tefft (2011, AAA Foundation): the published risk of death by the impact speed (km/h), written out here, not read from the code. */
const PUBLISHED = [
  [37, 0.1],
  [51, 0.25],
  [68, 0.5],
  [80, 0.75],
  [93, 0.9],
] as const;

const start = (over: Partial<StrikeStart> & { seed: number }): StrikeStart => {
  const rng = deriveRandom(over.seed, "strike-model");
  const speed = over.speed ?? kmh(50);
  return {
    kind: "wrap",
    speed,
    at: { x: 0, y: 0, z: 0 },
    push: { x: 0, z: 1 },
    carVel: { x: 0, z: speed },
    out: { x: 1, z: 0 },
    front: frontOf("sedan"),
    carMass: 1350,
    draw: () => rng.next(),
    ...over,
  };
};

/** Searle (1983, 1993): the throw of a body launched at `v` from height `h`, with friction `mu`, at angle `theta`: mu h + v² (cos θ + mu sin θ)² / (2 mu g). */
const searle = (v: number, h: number, mu: number, theta: number): number => mu * h + (v * v * (Math.cos(theta) + mu * Math.sin(theta)) ** 2) / (2 * mu * G);

describe("the trajectory class (Ravani, Brougham and Mason 1981)", () => {
  const at = (model: Parameters<typeof frontOf>[0], k: number, over: { braking?: boolean; across?: number; side?: "front" | "side" | "rear" } = {}) =>
    strikeKind({ speed: kmh(k), front: frontOf(model), side: over.side ?? "front", across: over.across ?? 0, braking: over.braking ?? true });

  it("wraps a pedestrian onto a low bonnet, and vaults them over the roof or into a somersault fast", () => {
    expect(at("sedan", 30)).toBe("wrap");
    expect(at("sedan", 50)).toBe("wrap");
    expect(at("sedan", 70, { braking: true })).toBe("somersault");
    expect(at("sedan", 70, { braking: false })).toBe("roof");
    expect(at("datsun", 40)).toBe("wrap");
  });

  it("throws them ahead of a high front: the trolleybus's flat face and the hovercar's nose at its hover", () => {
    expect(frontOf("trolleybus").edge).toBeGreaterThan(1);
    expect(at("trolleybus", 30)).toBe("forward");
    expect(at("trolleybus", 70, { braking: false })).toBe("forward");
    expect(at("tessen-hover", 30)).toBe("forward");
    expect(at("tessen-hover", 70, { braking: false })).toBe("forward");
  });

  it("vaults them off a front corner and off the side, and pushes them ahead of a car reversing", () => {
    expect(at("sedan", 40, { across: 0.85 })).toBe("fender");
    expect(at("sedan", 40, { across: -0.85 })).toBe("fender");
    expect(at("sedan", 40, { side: "side" })).toBe("fender");
    expect(at("sedan", 20, { side: "rear" })).toBe("forward");
  });
});

describe("the throw (Searle 1983/1993, Wood 1988)", () => {
  it("lands within Searle's band for friction 0.45-0.7 at 20, 30, 50 and 70 km/h, from the launch's speed and height", () => {
    for (const k of [20, 30, 50, 70]) {
      const speed = kmh(k);
      for (let seed = 1; seed <= 12; seed++) {
        const kind = strikeKind({ speed, front: frontOf("sedan"), side: "front", across: 0, braking: true });
        const plan = planStrike(start({ seed, speed, kind }), flat);
        const l = plan.launch;
        const v = Math.hypot(l.vel.x, l.vel.y, l.vel.z);
        const theta = Math.atan2(l.vel.y, Math.hypot(l.vel.x, l.vel.z));
        const h = l.at.y - LYING;
        const thrown = Math.hypot(plan.rest.at.x - l.at.x, plan.rest.at.z - l.at.z);
        // The band: the least throw at the highest friction and the flattest launch, the most at the lowest and the best angle.
        const least = searle(v, h, 0.7, 0);
        const most = searle(v, h, 0.45, Math.atan(0.45));
        expect(thrown, `${k} km/h seed ${seed}`).toBeGreaterThanOrEqual(least * 0.97);
        expect(thrown, `${k} km/h seed ${seed}`).toBeLessThanOrEqual(most * 1.03);
        // The model's own friction gives Searle's throw at its angle within the 1/240 s steps.
        expect(thrown).toBeCloseTo(searle(v, h, plan.mu, theta), -0.3);
        expect(plan.mu).toBeGreaterThanOrEqual(MU.from);
        expect(plan.mu).toBeLessThanOrEqual(MU.to);
      }
    }
  });

  it("carries a wrapped pedestrian with the car, onto the bonnet and the windscreen, then launches them slower than the car", () => {
    const plan = planStrike(start({ seed: 4, speed: kmh(40) }), flat);
    expect(plan.hits.map((h) => h.part).slice(0, 4)).toEqual(["bumper", "bonnet", "windscreen", "ground"]);
    const along = plan.launch.vel.z / kmh(40);
    expect(along).toBeGreaterThanOrEqual(0.75);
    expect(along).toBeLessThanOrEqual(0.9);
    expect(plan.launchT).toBeGreaterThan(0.05);
    expect(plan.landT).toBeGreaterThan(plan.launchT);
    expect(plan.rest.t).toBeGreaterThan(plan.landT);
    // The track starts at the centre of the standing body and ends at the rest, lying.
    expect(plan.track[0]!.at.y).toBeCloseTo(0.97, 2);
    expect(plan.track[plan.track.length - 1]!.at).toEqual(plan.rest.at);
    expect(plan.rest.at.y).toBeCloseTo(LYING, 6);
  });

  it("throws farther the faster the car, and a forward projection off a high front lands short of a wrap", () => {
    const median = (k: number, model: Parameters<typeof frontOf>[0]) => {
      const d = [1, 2, 3, 4, 5].map((seed) => {
        const speed = kmh(k);
        const kind = strikeKind({ speed, front: frontOf(model), side: "front", across: 0, braking: true });
        return planStrike(start({ seed, speed, kind, front: frontOf(model) }), flat).rest.at.z;
      });
      return d.sort((a, b) => a - b)[2]!;
    };
    const wraps = [20, 30, 50].map((k) => median(k, "sedan"));
    expect(wraps[0]!).toBeLessThan(wraps[1]!);
    expect(wraps[1]!).toBeLessThan(wraps[2]!);
    expect(median(30, "tessen-hover")).toBeLessThan(median(30, "sedan"));
  });

  it("stops at a wall in its way, never through it, and the wall is a blow", () => {
    // A wall across the road 8 m ahead of the contact, up to 3 m.
    const WALL = 8;
    const walled: StrikeWorld = {
      floor: () => 0,
      wall: (_x, z, r, low) => (low < 3 && z + r > WALL ? { x: 0, z: WALL - r - z } : null),
    };
    for (let seed = 1; seed <= 5; seed++) {
      const plan = planStrike(start({ seed, speed: kmh(50) }), walled);
      for (const p of plan.track) expect(p.at.z).toBeLessThanOrEqual(WALL - BODY_R + 1e-6);
      expect(plan.rest.at.z).toBeLessThanOrEqual(WALL - BODY_R + 1e-6);
      expect(plan.wall).toBeGreaterThan(1);
      expect(plan.hits.some((h) => h.part === "wall")).toBe(true);
      // Clear of it, the same throw goes past where the wall stood.
      expect(planStrike(start({ seed, speed: kmh(50) }), flat).rest.at.z).toBeGreaterThan(WALL);
    }
  });
});

describe("the risk of death (Tefft 2011), drawn from the seed", () => {
  it("follows Tefft's points and rises with the speed", () => {
    for (const [k, p] of PUBLISHED) expect(deathRisk(k)).toBeCloseTo(p, 9);
    expect(deathRisk(20)).toBeLessThan(deathRisk(30));
    expect(deathRisk(30)).toBeLessThan(0.1);
    expect(deathRisk(110)).toBeGreaterThan(0.9);
    expect(deathRisk(110)).toBeLessThan(1);
    // A wall after the flight and a wheel over the body add to it.
    expect(either(deathRisk(50), wallRisk(kmh(30)))).toBeGreaterThan(deathRisk(50));
  });

  it("kills the curve's share of a thousand seeds at 37, 51, 68 and 93 km/h, and the same seed the same way twice", () => {
    for (const [k, p] of PUBLISHED.filter(([k]) => k !== 80)) {
      const risk = deathRisk(k);
      let killed = 0;
      for (let seed = 1; seed <= 1000; seed++) if (impactRoll(seed, 4_990_300, 1234) < risk) killed++;
      // Three standard deviations of a binomial thousand.
      expect(Math.abs(killed / 1000 - p), `${k} km/h: ${killed}`).toBeLessThan(3 * Math.sqrt((p * (1 - p)) / 1000));
    }
    expect(impactRoll(7, 4_990_300, 1234)).toBe(impactRoll(7, 4_990_300, 1234));
    expect(impactRoll(7, 4_990_300, 1234)).not.toBe(impactRoll(7, 4_990_300, 1235));
  });
});
