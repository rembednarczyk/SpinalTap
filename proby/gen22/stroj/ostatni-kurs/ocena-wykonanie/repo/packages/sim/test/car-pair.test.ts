import { CRASH_SPEC, bodySpec, crashShares } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type PairCar, collideCars } from "../src/world/vehicle/car-pair";
import { newCar, type CarState } from "../src/world/vehicle/state";
import { v3 } from "../src/world/vehicle/frame";

/*
 * Two cars with physics against each other (ADR-0116 §3 pkt 11, stage 6e): PodRcr's pair impulse at the contact,
 * with the body's inertia tensor. Pure: two bodies on no ground, one step of `collideCars`.
 */

const car = (model: "sedan" | "tessen-hover", x: number, z: number, yaw: number, vx: number, vz: number): CarState => {
  const c = newCar(model, x, 0, z, yaw);
  c.vel = v3(vx, 0, vz);
  return c;
};
const pair = (a: CarState, b: CarState): ReturnType<typeof collideCars> =>
  collideCars([
    { id: 2, car: b },
    { id: 1, car: a },
  ] satisfies PairCar[]);
const momentum = (cs: CarState[]): { x: number; z: number } =>
  cs.reduce((p, c) => ({ x: p.x + CRASH_SPEC[c.model].mass * c.vel.x, z: p.z + CRASH_SPEC[c.model].mass * c.vel.z }), { x: 0, z: 0 });

describe("car into car (ADR-0116 stage 6e, step 0)", () => {
  it("head on, equal cars: they part at the restitution's share of their closing speed, the momentum kept", () => {
    const half = bodySpec("sedan").half.z;
    // Nose to nose, 5 cm into each other, 10 m/s each.
    const [a, b] = [car("sedan", 0, 0, 0, 0, 10), car("sedan", 0, 2 * half - 0.05, Math.PI, 0, -10)];
    const before = momentum([a, b]);
    const hits = pair(a, b);
    const after = momentum([a, b]);
    expect(after.z).toBeCloseTo(before.z, 6);
    // Restitution 0.35 (PodRcr's).
    expect(b.vel.z - a.vel.z).toBeCloseTo(0.35 * 20, 6);
    // Moved apart, half each.
    expect(b.pos.z - a.pos.z).toBeCloseTo(2 * half, 6);
    // Each takes half of the crash's energy at 20 m/s.
    const share = crashShares(1350, 1350, 20);
    expect(hits.get(1)).toEqual({ speed: 20, other: 2, energy: share.a, theirs: share.b });
    expect(hits.get(2)?.energy).toBeCloseTo(share.b, 6);
    expect(hits.get(2)?.theirs).toBeCloseTo(share.a, 6);
    expect(Math.abs(a.ang.y) + Math.abs(b.ang.y)).toBeLessThan(1e-9);
  });

  it("the heavier body (the patrol car, 1600 kg) changes its speed less than the sedan (1350 kg)", () => {
    const [hs, hp] = [bodySpec("sedan").half.z, bodySpec("tessen-hover").half.z];
    const [a, b] = [car("sedan", 0, 0, 0, 0, 10), car("tessen-hover", 0, hs + hp - 0.05, Math.PI, 0, -10)];
    pair(a, b);
    const [dvA, dvB] = [Math.abs(a.vel.z - 10), Math.abs(b.vel.z + 10)];
    expect(dvA).toBeGreaterThan(dvB);
    expect(dvA / dvB).toBeCloseTo(1600 / 1350, 6);
  });

  it("struck from the side at its rear, a car turns about its centre, more than struck by its middle", () => {
    const hs = bodySpec("sedan").half;
    // A sedan heading +z; the other's nose 3 cm into its side at its rear circle, or at its middle, coming at 4 m/s from the right (+x).
    const struck = (z: number): CarState => {
      const a = car("sedan", 0, 0, 0, 0, 12);
      const b = car("sedan", hs.x + hs.z - 0.03, z, -Math.PI / 2, -4, 12);
      pair(a, b);
      return a;
    };
    const rear = struck(-hs.z + hs.x);
    // Pushed to the left (-x) at its rear: its nose turns right, the heading up (positive yaw rate about +y).
    expect(rear.vel.x).toBeLessThan(0);
    expect(rear.ang.y).toBeGreaterThan(0.3);
    // The circle next to the centre of mass: a third of the arm, a turn under half the rear's.
    const middle = struck((-hs.z + hs.x) / 3);
    expect(middle.vel.x).toBeLessThan(0);
    expect(middle.ang.y).toBeLessThan(rear.ang.y / 2);
  });

  it("sliding along each other, the friction takes 0.3 of the push across, at most", () => {
    const hs = bodySpec("sedan").half;
    // Side by side, 3 cm into each other; a closes on b at 1 m/s and slides past it at 10 m/s.
    const slide = (along: number): { across: number; past: number } => {
      const [a, b] = [car("sedan", 0, 0, 0, 1, along), car("sedan", 2 * hs.x - 0.03, 0, 0, 0, 0)];
      pair(a, b);
      return { across: a.vel.x - 1, past: a.vel.z - along };
    };
    const fast = slide(10);
    expect(fast.across).toBeLessThan(0);
    // Coulomb's 0.3 (PodRcr's).
    expect(fast.past / fast.across).toBeCloseTo(0.3, 6);
    // Barely sliding, it stops the slide of the point of contact, under the limit.
    const slow = slide(0.05);
    expect(Math.abs(slow.past / slow.across)).toBeLessThan(0.3);
  });

  it("parting, or one over the other, they take no impulse", () => {
    const half = bodySpec("sedan").half.z;
    const [a, b] = [car("sedan", 0, 0, 0, 0, -5), car("sedan", 0, 2 * half - 0.05, Math.PI, 0, 5)];
    expect(pair(a, b).size).toBe(0);
    expect([a.vel.z, b.vel.z]).toEqual([-5, 5]);
    const over = (dy: number): number => {
      const [c, d] = [car("sedan", 0, 0, 0, 0, 10), car("sedan", 0, 2 * half - 0.05, Math.PI, 0, -10)];
      d.pos = v3(d.pos.x, d.pos.y + dy, d.pos.z);
      return pair(c, d).size;
    };
    // Their boxes' heights apart (2 · 0.6 m): over each other; a centimetre less, they meet.
    const h = 2 * bodySpec("sedan").half.y;
    expect([over(h - 0.01), over(h + 0.01)]).toEqual([2, 0]);
  });

  // G-1829: the pairs one after another in the ids' order; a car pushed by one pair is met by the next in the same step.
  describe("a chain of cars nose to tail, rammed from behind (G-1829)", () => {
    const half = bodySpec("sedan").half.z;
    /** `n` sedans on the z axis 2 cm into each other, the last at 10 m/s into the rest standing; `ids` theirs from the back. */
    const chain = (ids: number[]): { cars: PairCar[]; hits: ReturnType<typeof collideCars> } => {
      const cars = ids.map((id, k) => ({ id, car: car("sedan", 0, k * (2 * half - 0.02), 0, 0, k === 0 ? 10 : 0) }));
      return { cars, hits: collideCars(cars) };
    };
    const hitIds = (hits: ReturnType<typeof collideCars>): number[] => [...hits.keys()].sort((a, b) => a - b);

    it("her between the ramming car and another: the other is hit in the same step, whatever their ids' order", () => {
      // The front car's id the least, then the most: the same hits, the front car's at the same speed.
      const [low, high] = [chain([3, 2, 1]), chain([1, 2, 3])];
      expect(hitIds(low.hits)).toEqual([1, 2, 3]);
      expect(hitIds(high.hits)).toEqual([1, 2, 3]);
      expect(low.hits.get(1)!.speed).toBeCloseTo(high.hits.get(3)!.speed, 6);
      expect(low.cars[2]!.car.vel.z).toBeCloseTo(high.cars[2]!.car.vel.z, 6);
      // Each hit as hard as the pair's closing speed; the momentum kept.
      const p = (cs: PairCar[]): number => momentum(cs.map((c) => c.car)).z;
      expect(p(low.cars)).toBeCloseTo(1350 * 10, 6);
      expect(p(high.cars)).toBeCloseTo(1350 * 10, 6);
    });

    it("four in a row, the front car's id the least: all four hit in the step", () => {
      expect(hitIds(chain([4, 3, 2, 1]).hits)).toEqual([1, 2, 3, 4]);
    });

    it("a sweep a link: the ramming car's second touch on her, slowed by the front car, waits for the next step", () => {
      // Her slowed by the front car in the last sweep (`n - 1` of them): the ramming car closes on her again, met then.
      const { cars } = chain([3, 2, 1]);
      expect(cars[0]!.car.vel.z - cars[1]!.car.vel.z).toBeGreaterThan(1);
      expect(collideCars(cars).get(3)?.other).toBe(2);
    });
  });
});
