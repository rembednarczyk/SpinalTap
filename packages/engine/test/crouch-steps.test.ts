import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Vector3 } from "../src/babylon";
import { CROUCH_LEGS } from "../src/renderer/clips/crouch-legs.generated";
import type { LegClip } from "../src/renderer/clips/leg-clip";
import { legWeights } from "../src/renderer/clips/leg-pose";
import { planted } from "../src/renderer/clips/planted";
import { ANKLE_L, CROUCHED, type Course, DEG, type Frame, HIPS, KNEE_L, KNEE_R, bootSlides, crouchCourse, goes, jolts } from "./crouch-course";

/*
 * About crouched in eight directions (ADR-0145 stage 5a), Seki's model as the game shows it: a boot on the ground stays
 * there, neither goes into it, and no joint jumps as the way changes in the middle of a step or she comes to a stand.
 */

let c: Course;
beforeAll(async () => void (c = await crouchCourse()), 20_000);
afterAll(() => c.close());

const cm = (v: number): number => 100 * v;
const most = (v: readonly number[]): number => cm(Math.max(...v));
const WAYS = [0, 45, 90, 135, 180, 225, 270, 315] as const;
/** How far the foot that stands slides in a metre of the way at most (cm), by the way: to the sides the steps of before had 10 and 14, ahead 14, the others 30 to 74. */
const SLIDE = [8, 9, 5.5, 9, 7, 10, 7, 9] as const;
/** How far a boot goes over the ground from when it touches it (cm): the heel first, ahead the right one rolls. */
const TOUCHED = [12, 8.5, 3, 8, 9, 9.5, 3, 8] as const;
const touched = (f: readonly Frame[], side: 0 | 1): number => {
  let [far, now] = [0, 0];
  bootSlides(f, side).forEach((v, i) => {
    now = f[i]!.boots[side] < 0.005 && f[i + 1]!.boots[side] < 0.005 ? now + v : 0;
    far = Math.max(far, now);
  });
  return cm(far);
};

describe.each([60, 30])("crouched, %i frames a second", (fps) => {
  it.each(WAYS.map((way, i) => [way, SLIDE[i]!, TOUCHED[i]!] as const))("%i degrees round: the boot on the ground stands, the other is carried over it", (way, slide, down) => {
    for (const speed of [1.1, CROUCHED]) {
      const f = c.go(fps, 2.4, () => ({ speed, crouch: 1, way: way * DEG }), 1);
      const [left, right] = [bootSlides(f, 0), bootSlides(f, 1)];
      expect(cm(left.reduce((sum, v, i) => sum + Math.min(v, right[i]!), 0) / (2.4 * speed)), `${speed} m/s, a metre`).toBeLessThan(slide);
      for (const side of [0, 1] as const) {
        expect(touched(f, side), `${speed} m/s, boot ${side} down`).toBeLessThan(down);
        const high = f.map((q) => cm(q.boots[side]));
        expect(Math.min(...high), `boot ${side} in the ground`).toBeGreaterThan(-0.2);
        expect(Math.max(...high), `boot ${side} carried`).toBeGreaterThan(4);
        expect(Math.max(...high)).toBeLessThan(13);
        expect(most(goes(f, KNEE_L + side)) * (fps / 60), `knee ${side}`).toBeLessThan(9);
        expect(most(goes(f, ANKLE_L + side)) * (fps / 60), `ankle ${side}`).toBeLessThan(10);
      }
      // The hips go by the walk, hardly up and down.
      expect(most(f.map((q) => q.joints[HIPS]!.y)) + most(f.map((q) => -q.joints[HIPS]!.y))).toBeLessThan(4.5);
    }
  });

  it("another way in the middle of a step: neither the hips, the knees nor the ankles jump", () => {
    for (const ways of [[90, 270], [0, 180], [0, 90], [90, 225], [180, 315]] as const)
      for (const at of [0, 0.13, 0.26, 0.39]) {
        const f = c.go(fps, 1.2, (t) => ({ speed: CROUCHED, crouch: 1, way: (t < at ? ways[0] : ways[1]) * DEG }), 1.2);
        const name = `${ways.join(" to ")} at ${at}`;
        // The simulation turns her way at once, and the hips go with it: what is over that is the pose's.
        const own = f.map((q, i): Frame => {
          const gone = new Vector3();
          for (const p of f.slice(1, i + 1)) gone.addInPlaceFromFloats(Math.sin((p.t < at ? ways[0] : ways[1]) * DEG), 0, Math.cos((p.t < at ? ways[0] : ways[1]) * DEG));
          return { ...q, joints: q.joints.map((j) => j.subtract(gone.scale(CROUCHED / fps))) };
        });
        expect(most(goes(own, HIPS)) * (fps / 60), name).toBeLessThan(0.8);
        for (const j of [KNEE_L, KNEE_R]) expect(most(goes(own, j)) * (fps / 60), `${name}, knee`).toBeLessThan(8.5);
        for (const j of [ANKLE_L, ANKLE_L + 1]) expect(most(goes(own, j)) * (fps / 60), `${name}, ankle`).toBeLessThan(10.5);
        for (const q of f) expect(Math.min(...q.boots), name).toBeGreaterThan(-0.004);
      }
  });
});

it("another way in the middle of a step: the boot on the ground stays there till it is lifted, and goes off softly", () => {
  for (const ways of [[90, 270], [0, 180], [0, 90], [90, 225]] as const)
    for (const at of [0, 0.13, 0.26, 0.39]) {
      const f = c.go(60, 1.2, (t) => ({ speed: CROUCHED, crouch: 1, way: (t < at ? ways[0] : ways[1]) * DEG }), 1.2);
      const from = Math.max(1, f.findIndex((q) => q.t >= at - 1e-9));
      const [left, right] = f[from - 1]!.boots;
      const side = left < right ? 0 : 1;
      const name = `${ways.join(" to ")} at ${at}, boot ${side}`;
      let slid = 0;
      for (let i = from; i < from + 6 && f[i]!.boots[side] < 0.005; i++) slid += cm(bootSlides(f, side)[i - 1]!);
      expect(slid, name).toBeLessThan(3.8);
      expect(most(jolts(f, ANKLE_L + side).slice(from)), name).toBeLessThan(5);
    }
});

it("stopped at once or in 0.15 s at any moment of the step, no knee changes its speed by 5 cm a frame, and she ends down on the knee", () => {
  for (const over of [0, 0.15])
    for (const way of [0, 90, 180, 270])
      for (const at of [0, 0.1, 0.2, 0.3, 0.4, 0.5]) {
        const left = (t: number): number => (over ? 1 - Math.min(1, Math.max(0, (t - at) / over)) : t < at ? 1 : 0);
        const f = c.go(60, at + 1, (t) => ({ speed: CROUCHED * left(t), crouch: 1, way: way * DEG }), 1.2);
        const name = `${way} degrees, at ${at} in ${over} s`;
        for (const j of [KNEE_L, KNEE_R]) expect(most(jolts(f, j)), name).toBeLessThan(5);
        for (const j of [ANKLE_L, ANKLE_L + 1]) expect(most(goes(f, j)), name).toBeLessThan(10);
        const after = f.filter((q) => q.t >= at);
        // The hips only go down.
        let low = Infinity;
        for (const q of after) {
          expect(q.joints[HIPS]!.y, name).toBeLessThan(low + 0.003);
          low = Math.min(low, q.joints[HIPS]!.y);
        }
        const end = f[f.length - 1]!;
        expect(end.joints[KNEE_R]!.y, name).toBeLessThan(0.2);
        expect(end.joints[KNEE_L]!.y, name).toBeGreaterThan(0.3);
        // Two steps, done within so long, each boot off the ground for its own.
        const [one, two] = [goes(f, ANKLE_L), goes(f, ANKLE_L + 1)];
        const last = one.reduce((to, v, i) => (v + two[i]! > 0.004 ? i + 1 : to), 0);
        expect(f[last]!.t - at, name).toBeLessThan(0.75);
      }
});

describe("the planted steps to the sides", () => {
  const over = (clip: LegClip, f: number, joint: number, axis: 0 | 2): number => {
    const at = (n: number): number => clip.legs[(n % clip.frames) * 24 + joint * 3 + axis]!;
    return at(f + 1) - at(f) + clip.stride[axis === 0 ? "x" : "z"] / clip.frames;
  };
  it.each(["crouchToLeft", "crouchToRight"] as const)("%s: an ankle that is down stands still, and its step is as long and as high", (name) => {
    const was: LegClip = CROUCH_LEGS[name];
    const now = planted(was);
    for (const ankle of [2, 6]) {
      const high = Array.from({ length: was.frames }, (_, f) => was.legs[f * 24 + ankle * 3 + 1]! + was.bob[f]!);
      const down = high.map((h, f) => Math.max(h, high[(f + 1) % was.frames]!) - Math.min(...high) < 0.005);
      const way = (clip: LegClip, f: number): number => Math.hypot(over(clip, f, ankle, 0), over(clip, f, ankle, 2));
      expect(down.filter(Boolean).length).toBeGreaterThan(3);
      down.forEach((d, f) => d && expect(way(now, f), `frame ${f}`).toBeLessThan(0.002));
      // It goes the same way in a loop: what it slid is in the air now.
      for (const axis of [0, 2] as const) expect(down.reduce((sum, _, f) => sum + over(now, f, ankle, axis), 0)).toBeCloseTo(was.stride[axis === 0 ? "x" : "z"], 9);
      for (let f = 0; f < was.frames; f++) {
        expect(now.legs[f * 24 + ankle * 3 + 1]).toBe(was.legs[f * 24 + ankle * 3 + 1]);
        expect(Math.hypot(now.legs[f * 24 + ankle * 3]! - was.legs[f * 24 + ankle * 3]!, now.legs[f * 24 + ankle * 3 + 2]! - was.legs[f * 24 + ankle * 3 + 2]!)).toBeLessThan(0.14);
      }
    }
  });
});

describe("who does not crouch", () => {
  it("upright, a child, a passer-by or a guard takes no crouched step at any way or pace", () => {
    const crouched = new Set<LegClip>(Object.values(CROUCH_LEGS).filter((q): q is (typeof CROUCH_LEGS)["crouchFwd"] => "legs" in q));
    for (const way of WAYS) for (const run of [0, 0.5, 1]) for (const masculine of [false, true]) for (const hurt of [0, 0.6]) {
      const mix = legWeights(way * DEG, run, 0, masculine, hurt);
      expect(mix.some(([clip]) => crouched.has(clip))).toBe(false);
      expect(mix.reduce((sum, [, w]) => sum + w, 0)).toBeCloseTo(1, 9);
    }
  });
  it("faster than a crouched walk, a roll's or a duck's legs are those of before", () => {
    const share = (tread: number): number => legWeights(0, 0, 1, false, 0, tread).filter(([clip]) => clip === CROUCH_LEGS.crouchFwd).reduce((sum, [, w]) => sum + w, 0);
    expect([share(0), share(0.5), share(1)]).toEqual([0, 0.5, 1]);
  });
});
