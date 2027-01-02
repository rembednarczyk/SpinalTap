import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CROUCH_LEGS } from "../src/renderer/clips/crouch-legs.generated";
import { sampleFeet } from "../src/renderer/clips/crouch-feet";
import { strideOf } from "../src/renderer/clips/crouch-walk";
import { sampleFingers } from "../src/renderer/clips/finger-sample";
import { LEG_CLIPS } from "../src/renderer/clips/leg-clips.generated";
import { gaitOf, legWeights } from "../src/renderer/clips/leg-pose";
import { tipsOf } from "../src/renderer/toes-up";
import { ANKLE_L, CROUCHED, type Course, DEG, type Frame, KNEE_R, crouchCourse, goes, slides, swept } from "./crouch-course";

/*
 * The parts the crouched walk, the turn on the spot and the stop are made of (ADR-0145 stage 5a), each threshold of
 * theirs from both sides: what the whole of it looks like is in `crouch-steps`, `crouch-turn` and `crouch-moves`.
 */

let c: Course;
beforeAll(async () => void (c = await crouchCourse()), 20_000);
afterAll(() => c.close());
const cm = (v: number): number => 100 * v;

describe("the boots of the clips", () => {
  const FRAMES = 30;
  const feet = (way: number, f: number) => sampleFeet(way * DEG, f / FRAMES);

  it("come down on the heel: as the tip tells, not the ankle's height", () => {
    // Stepping to the right the left boot lands with its toes up: on the ground at 10 degrees, its ankle still higher than flat.
    expect(feet(90, 8).tip[0]).toBeGreaterThan(0.15);
    expect(feet(90, 8).lift[0]).toBeLessThan(0.004);
    expect(feet(90, 5).tip[0]).toBeGreaterThan(0.4);
    expect(feet(90, 5).lift[0]).toBeGreaterThan(0.041);
    expect(feet(90, 5).lift[0]).toBeLessThan(0.048);
  });

  it("tip over the toes by 0.7 at most, and that far some do", () => {
    const tips = [0, 45, 90, 135, 180, 225, 270, 315].map((way) => Math.min(...Array.from({ length: FRAMES }, (_, f) => feet(way, f).tip).flat()));
    for (const tip of tips) {
      expect(tip).toBeGreaterThan(-0.701);
      expect(tip).toBeLessThan(-0.67);
    }
  });

  it("a foot the clip drags along is off the ground, ahead to the right the left one further; one that stands is not", () => {
    for (const [way, side, f] of [[180, 1, 8], [180, 1, 10], [0, 0, 6], [270, 1, 9], [315, 1, 20]] as const) {
      expect(feet(way, f).lift[side], `${way} degrees, frame ${f}`).toBeGreaterThan(0.028);
      expect(feet(way, f).lift[side], `${way} degrees, frame ${f}`).toBeLessThan(0.036);
    }
    for (const f of [0, 3, 6, 25, 29]) {
      expect(feet(45, f).lift[0]).toBeGreaterThan(0.05);
      expect(feet(45, f).lift[0]).toBeLessThan(0.06);
    }
    for (const [way, side, from, to] of [[0, 0, 10, 24], [90, 0, 8, 21], [135, 0, 7, 22], [180, 0, 7, 22], [225, 0, 6, 19], [270, 0, 7, 21]] as const)
      for (let f = from; f <= to; f++) expect(feet(way, f).lift[side], `${way} degrees, frame ${f}`).toBeLessThan(0.0045);
  });
});

it("a mix of the crouched steps goes as far as they go together, one of the upright ones as far as each on the whole", () => {
  const { walk, walkRight } = LEG_CLIPS;
  const [ahead, right] = [Math.hypot(walk.stride.x, walk.stride.z), Math.hypot(walkRight.stride.x, walkRight.stride.z)];
  expect(strideOf([[walk, 0.5], [walkRight, 0.5]])).toBeCloseTo((ahead + right) / 2, 9);
  expect(strideOf([[CROUCH_LEGS.crouchFwd, 0.5], [CROUCH_LEGS.crouchFwdRight, 0.5]])).toBeCloseTo(Math.hypot(1.634 / 2, (2.31 + 1.634) / 2), 9);
});

describe("the crouched walk", () => {
  it("faster than that, in a roll's or a sprint's duck, the legs of before go the same way", () => {
    const low = (degrees: number) => legWeights(degrees * DEG, 0, 1, false, 0, 0).map(([clip, w]) => [clip, Math.round(100 * w)]);
    expect(low(0)).toEqual([[LEG_CLIPS.crouch, 100]]);
    expect(low(90)).toEqual([[LEG_CLIPS.crouchRight, 100]]);
    expect(low(135)).toEqual([[LEG_CLIPS.crouchBackRight, 50], [LEG_CLIPS.crouchRight, 50]]);
    expect(low(-135)).toEqual([[LEG_CLIPS.crouchBackLeft, 50], [LEG_CLIPS.crouchLeft, 50]]);
  });

  it("has the eight directions' steps up to 3 m/s and none of them from 3.5 on", () => {
    for (const [speed, share] of [[2.9, 1], [3.25, 0.5], [3.6, 0]] as const) {
      c.go(60, 0.3, () => ({ speed, crouch: 1 }));
      expect(tipsOf(c.rig).w, `${speed} m/s`).toBeCloseTo(share, 6);
    }
  });

  it("a little aside the steps go round with the way; by more than half a radian they are another way's at once", () => {
    const turned = (degrees: number): { heading: number; on: number }[] => {
      c.go(60, 0, () => ({ speed: CROUCHED, crouch: 1 }));
      const from = gaitOf(c.rig)!;
      let [heading, phase] = [from.heading, from.phase];
      return Array.from({ length: 6 }, () => {
        c.step({ speed: CROUCHED, crouch: 1, way: degrees * DEG }, 1 / 60);
        const g = gaitOf(c.rig)!;
        const q = { heading: (g.heading - heading) / DEG, on: g.phase - phase };
        [heading, phase] = [g.heading, g.phase];
        return q;
      });
    };
    for (const degrees of [20, 27]) {
      const g = turned(degrees);
      // A sixth of what is left in each frame, the loop going on evenly.
      expect(g[0]!.heading).toBeCloseTo(degrees / 6, 1);
      for (const { on } of g) expect(Math.abs(on - g[5]!.on)).toBeLessThan(0.001);
    }
    for (const degrees of [30, 60]) {
      const g = turned(degrees);
      expect(g[0]!.heading).toBeCloseTo(degrees, 1);
      expect(g[1]!.heading).toBeCloseTo(0, 6);
    }
  });

  it("slowing down to go on slower is no stop: she does not go down on the knee", () => {
    const f = c.go(60, 1, (t) => ({ speed: CROUCHED - 0.75 * swept(t, 0.1, 0.5), crouch: 1 }));
    expect(Math.min(...f.map((q) => q.joints[KNEE_R]!.y))).toBeGreaterThan(0.2);
  });

  it("gone over into a roll, its boots come flat in a twentieth of a second, never through the ground", () => {
    c.go(60, 0.4, () => ({ speed: CROUCHED, crouch: 1 }));
    expect(tipsOf(c.rig).w).toBe(1);
    const left = [1, 2, 3].map((i) => {
      c.step({ speed: 2.5, crouch: 1, moves: { roll: i / 60 } }, 1 / 60);
      return tipsOf(c.rig).w;
    });
    left.forEach((w, i) => expect(w).toBeCloseTo(1 - (i + 1) / 3, 6));
  });
});

describe("the stop", () => {
  /** The frames after the stop in which each ankle goes, the first and the last of them, and how high each boot is then. */
  const stop = (way: number, at: number) => {
    const f = c.go(60, at + 1, (t) => ({ speed: t < at - 1e-6 ? CROUCHED : 0, crouch: 1, way: way * DEG }), 1.2);
    const from = f.findIndex((q) => q.t >= at - 1e-6);
    const on = f.slice(from);
    const went = ([0, 1] as const).map((side) => slides(f, ANKLE_L + side).flatMap((v, i) => (i + 1 >= from && v > 0.002 ? [i + 1 - from] : [])));
    return { before: f[from - 1]!.boots, went, high: ([0, 1] as const).map((side) => cm(Math.max(...on.map((q) => q.boots[side])))) };
  };

  it("the boot in the air steps first and in a third of a second; the other one is carried after it, as it is all but down", () => {
    for (const way of [0, 90, 180, 270]) for (const at of [0, 0.1, 0.2, 0.3, 0.4, 0.5]) {
      const { before, went, high } = stop(way, at);
      const name = `${way} degrees, at ${at}`;
      const first = went[0]![0]! < went[1]![0]! ? 0 : 1;
      const [one, two] = [went[first]!, went[first ? 0 : 1]!];
      if (Math.max(...before) > 0.025) expect(first, name).toBe(before[0] > before[1] ? 0 : 1);
      expect(one.at(-1)!, name).toBeLessThan(20);
      expect(two[0]!, name).toBeGreaterThan(0.75 * one.at(-1)!);
      expect(two[0]!, name).toBeLessThanOrEqual(one.at(-1)!);
      if (first === 0) expect(high[1]!, name).toBeGreaterThan(2.2);
      expect(high[first ? 0 : 1]!, name).toBeLessThan(6);
      // Nor does a boot that comes flat in the air go up for it: no higher than the walk had it.
      expect(high[first]!, name).toBeLessThan(way === 90 || way === 270 ? 14.5 : 9.5);
    }
  });

  it("halted in the very frame she stops in, the boot in the air stays there", () => {
    for (const way of [0, 90, 180, 270]) for (const at of [0, 0.1, 0.2, 0.3, 0.4, 0.5]) {
      const before = c.go(60, at, () => ({ speed: CROUCHED, crouch: 1, way: way * DEG }), 1.2).at(-1)!.boots;
      const now = c.step({ speed: 0, crouch: 1, way: way * DEG }, 0).boots;
      for (const side of [0, 1] as const) if (before[side] > 0.025) expect(cm(Math.abs(now[side] - before[side])), `${way} degrees, at ${at}`).toBeLessThan(0.5);
    }
  });
});

describe("the turn on the spot", () => {
  const evenly = (degrees: number, over: number): Frame[] => c.go(60, over + 1, (t) => ({ speed: 0, crouch: 1, yaw: degrees * DEG * Math.min(1, Math.max(0, (t - 0.2) / over)) }));

  it("a jerk of the mouse by 14 degrees in one frame is no turn to step for", () => {
    for (const degrees of [14, -14]) {
      const f = c.go(60, 1, (t) => ({ speed: 0, crouch: 1, yaw: t >= 0.2 ? degrees * DEG : 0 }));
      for (const side of [0, 1] as const) expect(Math.max(...goes(f, ANKLE_L + side))).toBeLessThan(0.008);
    }
  });

  it("the left boot is carried nearer to her as she turns to the left, as in the clip", () => {
    const f = evenly(-90, 0.6);
    const out = f.map((q) => Math.hypot(q.joints[ANKLE_L]!.x - c.at.x, q.joints[ANKLE_L]!.z - c.at.z));
    expect(Math.min(...out) / out[0]!).toBeLessThan(0.87);
    expect(Math.min(...out) / out[0]!).toBeGreaterThan(0.7);
  });

  it("the boot behind goes up softly and is carried nearer, by two fifths and more", () => {
    for (const degrees of [90, -90]) {
      const f = evenly(degrees, 1.5);
      const first = goes(f, ANKLE_L + 1).findIndex((v) => v > 0.003);
      expect(cm(f[first + 1]!.boots[1])).toBeLessThan(1.4);
      expect(cm(f[first + 2]!.boots[1])).toBeGreaterThan(1.5);
      const out = f.map((q) => Math.hypot(q.joints[ANKLE_L + 1]!.x - c.at.x, q.joints[ANKLE_L + 1]!.z - c.at.z));
      expect(Math.min(...out) / out[0]!).toBeLessThan(0.6);
      expect(Math.min(...out) / out[0]!).toBeGreaterThan(0.4);
    }
  });
});

it("crouched on the move the hands' fingers are the sneaking walk's: the rifle pack's hold a gun", () => {
  for (const [way, clip] of [[90, LEG_CLIPS.crouchRight], [270, LEG_CLIPS.crouchLeft]] as const) {
    c.go(60, 1, () => ({ speed: CROUCHED, crouch: 1, way: way * DEG }));
    const free = sampleFingers(clip.legs, clip.frames, (gaitOf(c.rig)!.phase % 1) * clip.frames)!;
    c.rig.hands.fingers.forEach((v, i) => expect(v, `${way} degrees, ${i}`).toBeCloseTo(free[i]!, 2));
  }
});
