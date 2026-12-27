import { describe, expect, it } from "vitest";
import { Quaternion, Vector3 } from "../src/babylon";
import { ankleOf, footUnder, moveAnkle } from "../src/renderer/clips/ground";
import { rotationOf } from "../src/renderer/clips/pose-lay";
import { type Steps, layStep, stepsFrom, stepsThroughFrom } from "../src/renderer/clips/stop-steps";
import { legLengths, solesOf } from "../src/renderer/soles";
import { type Figure, figure } from "./stance-rig";

/*
 * The steps a figure comes to a stand in (G-2070) or goes through in a short windup (G-2071), foot by foot: each number
 * told from both sides, for either foot. The whole figure's changes are in `gait-changes.test.ts`.
 */

type Feet = readonly [Vector3, Vector3];
const SUNK = 0.32;
const other = (side: 0 | 1): 0 | 1 => (side === 0 ? 1 : 0);
const SIDES = [0, 1] as const;
const pair = <T,>(side: 0 | 1, mine: T, others: T): readonly [T, T] => (side === 0 ? [mine, others] : [others, mine]);
const put = (f: Figure, feet: Feet): void => SIDES.forEach((side) => moveAnkle(f.rig, side, feet[side].subtract(ankleOf(f.rig, side))));
const feetOf = (f: Figure): Feet => [ankleOf(f.rig, 0), ankleOf(f.rig, 1)];

/** A man stopped with foot `up` in the air `far` behind where it stands, `high` over it, and the other `ahead` of its place; `steps` to the stand he has now. */
const stopped = (up: 0 | 1, far = 0.3, ahead = 0.26, high = 0.2, lies = 0): { f: Figure; steps: Steps; from: Feet; to: Feet } => {
  const f = figure("man", 0, "nothing", 0.3);
  const to = feetOf(f);
  // On bent knees, for the legs to reach the widest of the steps.
  f.rig.body.position.y -= SUNK;
  put(f, pair(up, to[up].add(new Vector3(0, high, -far)), to[other(up)].add(new Vector3(0, lies, ahead))));
  const from = feetOf(f);
  const steps = stepsFrom(f.rig);
  put(f, to);
  steps.stand(f.rig, 0);
  return { f, steps, from, to };
};
const ANY = Infinity;
const near = (value: number, want: number, by: number, when = ""): void => expect(Math.abs(value - want), `${value} for ${want} ${when}`).toBeLessThan(by);
/** How far along the ground each foot still has to go at `t` (m). */
const leftAt = (steps: Steps, f: Figure, to: Feet, t: number): readonly [number, number] => {
  const at = steps.at(f.rig, t, ANY);
  return [0, 1].map((s) => Math.hypot(at[s]!.x - to[s]!.x, at[s]!.z - to[s]!.z)) as [number, number];
};

describe.each(SIDES)("the steps to a stand, foot %s in the air (G-2070)", (up) => {
  const down = other(up);

  it.each([[0.42, 0.07], [0.6, 0.1], [0.1, 0.066], [0.02, 0.066]] as const)("%s m off, it is down in %s s: at 6 m/s, but no sooner than in 4 frames", (far, seconds) => {
    const { f, steps, from, to } = stopped(up, far, 0.2);
    expect(leftAt(steps, f, to, 0)[up]).toBeCloseTo(far, 3);
    // It goes as fast as it was at first and slows down: a quarter of the way is left half way in.
    expect(leftAt(steps, f, to, seconds / 2)[up] / far).toBeCloseTo(0.25, 1);
    expect(leftAt(steps, f, to, seconds * 0.85)[up] / far).toBeGreaterThan(0.01);
    expect(steps.at(f.rig, seconds * 1.02, ANY)[up].subtract(to[up]).length()).toBeLessThan(1e-3);
    expect(from[up].y - to[up].y).toBeCloseTo(0.2, 3);
  });

  it.each([[0.52, 0.2], [0.39, 0.15], [0.13, 0.1], [0.05, 0.1]] as const)("the other, %s m off, waits till that one is down and takes %s s: at 2.6 m/s, but no less than 0.1 s", (ahead, seconds) => {
    const { f, steps, from, to } = stopped(up, 0.6, ahead);
    const lands = 0.1;
    for (const t of [0, 0.05, 0.099]) expect(steps.at(f.rig, t, ANY)[down].subtract(from[down]).length(), `${t} s`).toBeLessThan(1e-3);
    expect(leftAt(steps, f, to, lands + seconds / 2)[down] / ahead).toBeCloseTo(0.5, 1);
    expect(leftAt(steps, f, to, lands + seconds * 0.85)[down] / ahead).toBeGreaterThan(0.04);
    expect(steps.at(f.rig, lands + seconds * 1.01, ANY)[down].subtract(to[down]).length()).toBeLessThan(1e-3);
    // Of the whole way to the stand.
    expect(steps.left(0)).toBe(1);
    expect(steps.left((lands + seconds) / 2)).toBeCloseTo(0.5, 2);
    expect(steps.left((lands + seconds) * 0.95)).toBeGreaterThan(0);
    expect(steps.left((lands + seconds) * 1.01)).toBe(0);
  });

  it.each([[0.12, 0.03], [0.2, 0.05], [0.4, 0.08], [0.6, 0.08]] as const)("over a step of %s m a foot goes %s m up, a quarter of it and 8 cm at most; the one left behind 1.6 times as high", (long, lift) => {
    const first = stopped(up, long, 0.05, 0.03);
    // Half its time in it is three quarters of the way there.
    const seconds = Math.max(0.066, long / 6);
    near(first.steps.at(first.f.rig, seconds / 2, ANY)[up].y - first.to[up].y, 0.03 / 4 + lift * 0.75, 2e-3);
    const second = stopped(up, 0.6, long);
    near(second.steps.at(second.f.rig, 0.1 + Math.max(0.1, long / 2.6) / 2, ANY)[down].y - second.to[down].y, lift * 1.6, 2e-3);
  });

  it("the other, off the ground too, comes down on its toes while the first lands, its ankle 10 cm up; lower than that it stays as it is", () => {
    const { f, steps, to } = stopped(up, 0.6, 0.2, 0.3, 0.22);
    const upAt = (t: number): number => steps.at(f.rig, t, ANY)[down].y - to[down].y;
    expect(upAt(0)).toBeCloseTo(0.22, 3);
    expect(upAt(0.05)).toBeCloseTo(0.16, 2);
    expect(upAt(0.0999)).toBeCloseTo(0.1, 3);
    const low = stopped(up, 0.6, 0.2, 0.3, 0.06);
    expect(low.steps.at(low.f.rig, 0.0999, ANY)[down].y - low.to[down].y).toBeCloseTo(0.06, 3);
  });

  it("where the root slides on, turned any way and of any size, the foot on the ground stays where it was on it", () => {
    for (const [turn, size] of [[0, 1], [1.1, 1], [-2, 1.12], [0.4, 0.6]] as const) {
      const f = figure("man", 0, "nothing", 0.3);
      f.rig.root.scaling.setAll(size);
      if (f.rig.root.rotationQuaternion) f.rig.root.rotationQuaternion = Quaternion.RotationYawPitchRoll(turn, 0, 0);
      else f.rig.root.rotation.y = turn;
      const to = feetOf(f);
      f.rig.body.position.y -= SUNK;
      put(f, pair(up, to[up].add(new Vector3(0, 0.2, -0.6)), to[down].add(new Vector3(0, 0, 0.2))));
      const world = (at: Vector3): Vector3 => at.scale(size).applyRotationQuaternion(rotationOf(f.rig.root)).add(f.rig.root.position);
      const before = world(ankleOf(f.rig, down));
      const steps = stepsFrom(f.rig);
      put(f, to);
      steps.stand(f.rig, 0);
      f.rig.root.position.addInPlaceFromFloats(0.03, 0.02, 0.07);
      const after = world(steps.at(f.rig, 0.05, ANY)[down]);
      expect(Math.hypot(after.x - before.x, after.z - before.z), `turned ${turn}, ${size} times the size`).toBeLessThan(1e-3);
      // The ground it is on goes up with the root on a stair: it does not sink into it.
      expect(after.y - before.y, `up a stair, turned ${turn}`).toBeCloseTo(0.02, 4);
    }
  });

  it("goes no further than it may in a frame from where it was shown, and is there once it has got there", () => {
    const { f, steps, from, to } = stopped(up, 0.6, 0.26);
    const at = steps.at(f.rig, 0.1, 0.14);
    expect(Vector3.Distance(at[up], from[up])).toBeCloseTo(0.14, 6);
    // Shown nowhere else yet, it is not there however long it has been.
    expect(steps.there(1)).toBe(false);
    put(f, to);
    steps.shown(f.rig);
    expect(steps.there(1)).toBe(true);
    expect(steps.there(0.1)).toBe(false);
    expect(Vector3.Distance(steps.at(f.rig, 1, 0.14)[up], to[up])).toBeLessThan(1e-3);
  });

  it("over a stride too wide the hips come down at 1.5 m/s till the leg is 1.5% short of straight, less and less so to the end", () => {
    const { thigh, shin } = legLengths(figure("man", 0, "nothing", 0.1).rig);
    const long = (f: Figure, side: 0 | 1): number => {
      const hip = solesOf(f.rig).feet[side].hip.applyRotationQuaternion(rotationOf(f.rig.body)).add(f.rig.body.position);
      return Vector3.Distance(hip, ankleOf(f.rig, side)) / (thigh + shin);
    };
    const { f, steps } = stopped(up, 0.62, 0.42, 0.02);
    const high = f.rig.body.position.y + SUNK;
    let was = 0;
    let there = 0;
    for (let k = 0; k <= 13; k++) {
      f.rig.body.position.y = high;
      layStep(f.rig, steps, k / 100, ANY);
      steps.shown(f.rig);
      const low = high - f.rig.body.position.y;
      expect(low - was, `${k / 100} s`).toBeLessThan(0.0151);
      if (k === 2) near(low, 0.03, 1e-3);
      const [leg, wants] = [Math.max(long(f, 0), long(f, 1)), 1 - 0.015 * steps.left(k / 100)];
      // Straight till they are low enough.
      if (there === 0 && leg > 0.995) expect(k).toBeLessThan(9);
      else {
        there ||= k;
        if (k > there) near(leg, wants, 2e-3, `at ${k / 100} s`);
      }
      was = low;
    }
    expect(there).toBeGreaterThan(2);
  });

  it("never goes into the ground, should the pose it goes to lie in it", () => {
    const { f, steps } = stopped(up, 0.3, 0.1, 0.02, -0.09);
    f.rig.body.position.y += SUNK;
    layStep(f.rig, steps, 0.01, ANY);
    near(footUnder(f.rig), 0, 1e-3);
  });
});

describe.each(SIDES)("the steps through into a blow, foot %s ahead (G-2071)", (front) => {
  const WINDUP = 0.2;
  const back = other(front);
  /** Foot `front` goes from 25 cm ahead to 20 behind, the other the other way; their own pose has them 10 cm further aside. */
  const through = () => {
    const f = figure("seki", 0, "baton", 0.3);
    const own = feetOf(f);
    const mid = own.map((p) => new Vector3(p.x, p.y, 0)) as unknown as Feet;
    put(f, pair(front, mid[front].add(new Vector3(0, 0, 0.25)), mid[back].add(new Vector3(0, 0, -0.25))));
    const from = feetOf(f);
    const aim = pair(front, mid[front].add(new Vector3(0, 0, -0.2)), mid[back].add(new Vector3(0, 0, 0.2)));
    const steps = stepsThroughFrom(f.rig, WINDUP, aim);
    const stands = aim.map((p) => p.add(new Vector3(0.1, 0, 0))) as unknown as Feet;
    put(f, stands);
    return { f, steps, from, aim, stands };
  };
  /** How much of its way ahead or back a foot has gone `share` of the windup in. */
  const gone = (side: 0 | 1, share: number): number => {
    const { f, steps, from, aim } = through();
    steps.stand(f.rig, share * WINDUP);
    return (steps.at(f.rig, share * WINDUP, ANY)[side].z - from[side].z) / (aim[side].z - from[side].z);
  };

  it("the front foot goes back at once, by 0.56 of the windup; the other sets off at 0.45 of it and is down as the blow lands", () => {
    expect(gone(front, 0.05)).toBeGreaterThan(0.04);
    expect(gone(front, 0.28)).toBeCloseTo(0.5, 1);
    expect(gone(front, 0.5)).toBeLessThan(0.97);
    expect(gone(front, 0.57)).toBeCloseTo(1, 2);
    expect(gone(back, 0.44)).toBeCloseTo(0, 3);
    expect(gone(back, 0.5)).toBeGreaterThan(0.05);
    expect(gone(back, 0.725)).toBeCloseTo(0.5, 1);
    expect(gone(back, 0.95)).toBeLessThan(0.98);
    expect(gone(back, 1)).toBeCloseTo(1, 3);
  });

  it("starts and lands a little softer than at one speed", () => {
    // A quarter of its time in: 0.25 at one speed, 0.156 with a whole ease; 0.4 of the way from the one to the other.
    expect(gone(front, 0.56 / 4)).toBeCloseTo(0.2125, 2);
    expect(gone(back, 0.45 + 0.55 / 4)).toBeCloseTo(0.2125, 2);
  });

  it("goes where the blow will have it, and from 0.45 and 0.7 of the windup on more and more where its own pose does", () => {
    const aside = (side: 0 | 1, share: number): number => {
      const { f, steps, aim } = through();
      steps.stand(f.rig, share * WINDUP);
      // Its place at the end of its way: there at once.
      return (steps.at(f.rig, 10, ANY)[side].x - aim[side].x) / 0.1;
    };
    expect(aside(front, 0.44)).toBeCloseTo(0, 3);
    expect(aside(front, 0.725)).toBeCloseTo(0.5, 1);
    expect(aside(front, 1)).toBeCloseTo(1, 2);
    expect(aside(back, 0.69)).toBeCloseTo(0, 3);
    expect(aside(back, 0.85)).toBeCloseTo(0.5, 1);
    expect(aside(back, 1)).toBeCloseTo(1, 2);
  });

  it("lifts both no higher than a step to a stand, the one left behind no higher than the other", () => {
    const { f, steps, aim } = through();
    steps.stand(f.rig, 0);
    const high = (side: 0 | 1, share: number): number => steps.at(f.rig, share * WINDUP, ANY)[side].y - aim[side].y;
    expect(high(front, 0.28)).toBeCloseTo(0.08, 2);
    expect(high(back, 0.725)).toBeCloseTo(0.08, 2);
  });
});

describe("a leg that takes a stride (G-2070)", () => {
  const bent = (side: 0 | 1, aside: number, stride: number): Vector3 => {
    const f = figure("man", 0, "nothing", 0.3);
    const thigh = side === 0 ? f.rig.legL : f.rig.legR;
    const knee = side === 0 ? f.rig.kneeL : f.rig.kneeR;
    // The knee `aside` out of a straight leg's line, to the side.
    const { thigh: long } = solesOf(f.rig).feet[side];
    const turn = Math.asin(aside / long);
    f.rig.body.rotationQuaternion = Quaternion.Identity();
    thigh.rotationQuaternion = Quaternion.RotationAxis(Vector3.Forward(), turn);
    knee.rotationQuaternion = Quaternion.RotationAxis(Vector3.Forward(), -2 * turn);
    const by = new Vector3(0, 0.12, 0);
    moveAnkle(f.rig, side, by, stride);
    return new Vector3(0, -long, 0).applyRotationQuaternion(rotationOf(thigh));
  };
  /** How far ahead the knee points against how far aside, degrees. */
  const ahead = (v: Vector3): number => (Math.atan2(v.z, Math.abs(v.x)) * 180) / Math.PI;

  it.each(SIDES)("foot %s: nearly straight it bends its knee ahead, the more the less it was bent; 3 cm out of line half ahead", (side) => {
    expect(ahead(bent(side, 0.03, 1))).toBeGreaterThan(38);
    expect(ahead(bent(side, 0.03, 1))).toBeLessThan(52);
    expect(ahead(bent(side, 0.005, 1))).toBeGreaterThan(70);
    expect(ahead(bent(side, 0.15, 1))).toBeLessThan(20);
    // Moved a few centimetres, not a stride, the knee stays on its side.
    expect(Math.abs(ahead(bent(side, 0.03, 0)))).toBeLessThan(2);
  });
});
