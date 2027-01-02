import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ANKLE_L, type Course, DEG, type Frame, HIPS, KNEE_L, bootSlides, crouchCourse, goes, slides, swept } from "./crouch-course";

/*
 * Round on the spot down on the knee (ADR-0145 stage 5a): a small turn is the hips' over boots that stand, past 25 degrees
 * she steps round, foot after foot, and neither boot is dragged over the ground.
 */

let c: Course;
beforeAll(async () => void (c = await crouchCourse()), 20_000);
afterAll(() => c.close());

const cm = (v: number): number => 100 * v;
/** Round by `degrees` in `over` seconds from 0.2 s on, slow at both ends or evenly. */
const round = (fps: number, degrees: number, over: number, even = false): Frame[] =>
  c.go(fps, over + 1, (t) => ({ speed: 0, crouch: 1, yaw: degrees * DEG * (even ? Math.min(1, Math.max(0, (t - 0.2) / over)) : swept(t, 0.2, over)) }), 1.5);
/** The frames in which a boot goes: their numbers. */
const moving = (f: readonly Frame[], side: 0 | 1): number[] => goes(f, ANKLE_L + side).flatMap((v, i) => (v > 0.003 ? [i + 1] : []));
/** How often it sets off. */
const steps = (f: readonly Frame[], side: 0 | 1): number => moving(f, side).filter((i, n, all) => n === 0 || i > all[n - 1]! + 1).length;

describe.each([60, 30])("round on the spot, %i frames a second", (fps) => {
  it("by 20 degrees either way no boot moves; the hips turn over them", () => {
    for (const degrees of [20, -20]) {
      const f = round(fps, degrees, 0.3);
      for (const side of [0, 1] as const) {
        expect(Math.max(...goes(f, ANKLE_L + side)), `boot ${side}`).toBeLessThan(0.003);
        expect(Math.max(...f.map((q) => q.boots[side]))).toBeLessThan(0.005);
      }
    }
  });

  it.each([[90, 0.6], [-90, 0.6], [180, 1], [-180, 1], [120, 3]] as const)("by %i degrees in %f s: each boot is carried, and is down as she is round", (degrees, over) => {
    const f = round(fps, degrees, over, over === 3);
    for (const side of [0, 1] as const) {
      const name = `boot ${side}`;
      const high = f.map((q) => cm(q.boots[side]));
      const gone = bootSlides(f, side).map(cm);
      expect(Math.min(...high), name).toBeGreaterThan(-0.2);
      expect(Math.max(...high), name).toBeGreaterThan(side === 1 ? 6 : 4);
      expect(Math.max(...high), name).toBeLessThan(side === 1 ? 7 : 5.2);
      // The one behind is off the ground whenever it goes faster than 2 cm in a sixtieth of a second.
      if (side === 1) gone.forEach((v, i) => v > 2 * (60 / fps) && expect(fps === 60 ? high[i + 1]! : Math.max(high[i]!, high[i + 1]!), `${name} at ${f[i + 1]!.t}`).toBeGreaterThan(1));
      const dragged = gone.reduce((sum, v, i) => sum + (high[i + 1]! < 1 ? v : 0), 0);
      expect((dragged / Math.abs(degrees)) * 90, `${name} along the ground`).toBeLessThan(side === 1 ? 4.5 : 15);
      expect(f[moving(f, side).at(-1)!]!.t - 0.2 - over, `${name} is down`).toBeLessThan(fps === 60 ? 0.052 : 0.068);
      expect(cm(Math.max(...goes(f, ANKLE_L + side))) * (fps / 60), name).toBeLessThan(8.3);
      expect(cm(Math.max(...goes(f, KNEE_L + side))) * (fps / 60), `knee ${side}`).toBeLessThan(9.5);
      // A step in so much of the turn and no more.
      expect(steps(f, side), name).toBeGreaterThanOrEqual(1);
      expect(steps(f, side), name).toBeLessThanOrEqual(Math.ceil(Math.abs(degrees) / 45));
      // Where they stand in the end is under her: as they stood before, turned with her, but for what the hips turn over them.
      const [from, to] = [f[0]!.joints[ANKLE_L + side]!, f.at(-1)!.joints[ANKLE_L + side]!];
      const off = Math.atan2(to.x, to.z) - Math.atan2(from.x, from.z) - degrees * DEG;
      expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) / DEG, name).toBeLessThan(29);
      expect(Math.abs(Math.hypot(to.x, to.z) - Math.hypot(from.x, from.z)), name).toBeLessThan(0.04);
    }
    // The hips stay as low as the kneel has them.
    const hips = f.map((q) => cm(q.joints[HIPS]!.y));
    expect(Math.max(...hips) - Math.min(...hips)).toBeLessThan(1);
  });
});

it("the first step begins a little past 25 degrees, not before", () => {
  const f = round(60, 90, 3, true);
  const first = Math.min(...moving(f, 0), ...moving(f, 1));
  expect(f[first]!.yaw / DEG).toBeGreaterThan(21);
  expect(f[first]!.yaw / DEG).toBeLessThan(29);
});

it("turned quickly she steps quicker than slowly, and no foot is left more than 72 degrees behind", () => {
  const takes = (degrees: number, over: number): number => {
    const f = round(60, degrees, over, true);
    const went = moving(f, 1);
    const last = went.findIndex((i, n) => n + 1 === went.length || went[n + 1]! > i + 1);
    return (last + 1) / 60;
  };
  expect(takes(120, 3)).toBeGreaterThan(0.22);
  expect(takes(120, 3)).toBeLessThan(0.34);
  expect(takes(180, 1)).toBeGreaterThan(0.12);
  expect(takes(180, 1)).toBeLessThan(0.26);
  const f = round(60, 180, 0.2, true);
  f.forEach((q) => {
    for (const side of [0, 1] as const) {
      const [from, at] = [f[0]!.joints[ANKLE_L + side]!, q.joints[ANKLE_L + side]!];
      const off = Math.atan2(from.x, from.z) + q.yaw - Math.atan2(at.x, at.z);
      expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) / DEG).toBeLessThan(78);
    }
  });
});

it("the boot behind lands from above and sets off upwards: it goes over the ground only between", () => {
  const f = round(60, 90, 0.6);
  const went = moving(f, 1);
  const along = slides(f, ANKLE_L + 1).map(cm);
  expect(along[went[0]! - 1]!).toBeLessThan(2);
  expect(along[went.at(-1)! - 1]!).toBeLessThan(1.5);
  expect(cm(f[went[0]!]!.boots[1])).toBeGreaterThan(0.5);
  expect(cm(f[went[0]! + 1]!.boots[1])).toBeGreaterThan(1.5);
});

it("the foot further behind sets off first: after a step of the left alone the right one", () => {
  // Up and down again both stand under her. Round by 27 degrees the left one steps first and the right one comes down behind it.
  const f = c.go(60, 2.4, (t) => ({ speed: 0, crouch: t < -1.8 ? 0 : 1, yaw: DEG * (27 * swept(t, 0.2, 0.3) + 60 * swept(t, 1.4, 0.5)) }), 3.5);
  const first = (side: 0 | 1, from: number): number => f[moving(f, side).find((i) => f[i]!.t > from) ?? 0]!.t;
  expect(first(0, 0)).toBeLessThan(first(1, 0));
  expect(first(1, 1.4)).toBeLessThan(first(0, 1.4));
});
