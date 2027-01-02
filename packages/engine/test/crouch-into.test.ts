import { afterEach, expect, it } from "vitest";
import type { Vector3 } from "../src/babylon";
import { CROUCHED, type Course, DEG, HIPS, KNEE_L, KNEE_R, crouchCourse } from "./crouch-course";

/*
 * Down into the crouched walk and up out of it in the middle of a step (ADR-0145 stage 5a), from a run and back to one, in the
 * simulation's 0.22 s: no knee goes round to the other side of its leg at once, and the hips go down and up evenly.
 */

let c: Course | null = null;
afterEach(() => {
  c?.close();
  c = null;
});
/** Degrees round from ahead, and the most a knee may go (cm): a twentieth over what it does. */
const WAYS = [[0, 8.4], [45, 7.3], [90, 7.6], [135, 7.3], [180, 6.8], [225, 7.8], [270, 9], [315, 6]] as const;
const MOMENTS = [0.05, 0.25, 0.45];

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
