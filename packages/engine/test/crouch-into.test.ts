import { afterEach, expect, it } from "vitest";
import type { Vector3 } from "../src/babylon";
import { CROUCHED, type Course, DEG, HIPS, KNEE_L, KNEE_R, crouchCourse } from "./crouch-course";

/*
 * Down into the crouched walk and up out of it in the middle of a step (ADR-0145 stage 5a), from a run and back to one, in the
 * simulation's 0.22 s: no knee goes round to the other side of its leg at once, and the hips go down and up evenly. Out of a sprint
 * too, which the crouch ends at once.
 */

let c: Course | null = null;
afterEach(() => {
  c?.close();
  c = null;
});
/** Degrees round from ahead, and the most a knee may go (cm): a twentieth over what it does. */
const WAYS = [[0, 8.4], [45, 7.3], [90, 7.6], [135, 7.3], [180, 6.8], [225, 7.8], [270, 9], [315, 6]] as const;
const MOMENTS = [0.05, 0.25, 0.45];
/** Her sprint (m/s); crouching she is out of it at once, at her run's pace (`player-control-system.ts`). */
const SPRINT = 5.95;
const AHEAD = [0, 45, 315] as const;

/** How much higher the hips are than the frame before (cm) from the frame she crouches in at a sprint on, `into` frames of it after she `stood` so long (s), down on her knee before that. */
const ducks = (course: Course, fps: number, way: number, into: number, stood = 0): number[] => {
  const on = { way: way * DEG };
  if (stood > 0) for (let i = 0; i < 12; i++) course.step({ speed: CROUCHED, crouch: 1, ...on }, 0.05);
  for (let i = 0; i < Math.max(8, stood * 20); i++) course.step({ speed: 0, crouch: 0 }, 0.05);
  const high: number[] = [];
  for (let i = -into; i < 0.3 * fps; i++) {
    const crouch = i < 0 ? 0 : Math.min(1, (i + 1) / fps / 0.22);
    const { joints } = course.step({ speed: i < 0 ? SPRINT : 2 * CROUCHED - CROUCHED * crouch, crouch, ...on }, 1 / fps);
    if (i >= -1) high.push(100 * joints[HIPS]!.y);
  }
  return high.slice(1).map((y, i) => y - high[i]!);
};

/** The most the hips and the knees go over the figure's own way in a sixtieth of a second (cm), from just before it crouches or gets up at `at`. */
const most = (course: Course, fps: number, way: number, up: boolean, at: number): { hips: number; knees: number } => {
  const out = { hips: 0, knees: 0 };
  let was: readonly Vector3[] | null = null;
  for (let i = -Math.round(0.6 * fps); i < (at + 0.3) * fps; i++) {
    const k = Math.min(1, Math.max(0, (i / fps - at) / 0.22));
    const crouch = up ? 1 - k : k;
    const { joints } = course.step({ speed: 2 * CROUCHED - CROUCHED * crouch, crouch, way: way * DEG }, 1 / fps);
    const own = joints.map((j) => j.subtract(course.at));
    if (was && i / fps > at - 0.05) {
      const goes = (j: number): number => (100 * own[j]!.subtract(was![j]!).length() * fps) / 60;
      out.hips = Math.max(out.hips, goes(HIPS));
      out.knees = Math.max(out.knees, goes(KNEE_L), goes(KNEE_R));
    }
    was = own;
  }
  return out;
};

it.each([[60, false], [60, true], [30, false], [30, true]])("at %i frames a second, up %s: in any way and moment of a step nothing jumps", async (fps, up) => {
  c = await crouchCourse();
  for (const [way, far] of WAYS) {
    for (const at of MOMENTS) {
      const { hips, knees } = most(c, fps, way, up, at);
      expect(hips, `hips, ${way} degrees, ${at} s`).toBeLessThan(4.5);
      expect(knees, `knees, ${way} degrees, ${at} s`).toBeLessThan(far);
    }
  }
});

it.each([[60, 2], [30, 3]])("at %i frames a second, crouched at a sprint, she does not drop in the first frame", async (fps, far) => {
  c = await crouchCourse();
  for (const way of AHEAD) {
    for (let m = 0; m < 14; m++) expect(-ducks(c, fps, way, Math.round(0.6 * fps) + (m * fps) / 30)[0]!, `${way} degrees, moment ${m}`).toBeLessThan(far);
  }
});

it("up for a moment only and down again out of a sprint, her hips go down without a stop on the way", async () => {
  c = await crouchCourse();
  for (const way of AHEAD) {
    for (let m = 0; m < 6; m++) {
      const d = ducks(c, 60, way, 12 + m, 1);
      const turns = d.slice(1).map((v, i) => Math.abs(v - d[i]!));
      // The frame she is half way down in, and goes over from the rise she was still in.
      expect(-d[6]!, `half way, ${way} degrees, moment ${m}`).toBeLessThan(1.8);
      expect(Math.max(...turns), `${way} degrees, moment ${m}`).toBeLessThan(5.5);
    }
  }
});
