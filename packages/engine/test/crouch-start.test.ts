import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ENEMY_TYPES, appearanceOfEnemy } from "@seki/core";
import { figure } from "./stance-rig";
import { ANKLE_L, CROUCHED, type Course, DEG, type Frame, HIPS, KNEE_L, SEKI, crouchCourse, swept } from "./crouch-course";

/*
 * From the knee into the crouched walk and back down (ADR-0145 stage 5a), Seki and a guard, whose legs are longer: one boot is on the ground all the
 * while, and setting off in the middle of a turn on the spot, at any moment of the step she last went with, throws no foot.
 */

const WAYS = [0, 45, 90, 135, 180, 225, 270, 315] as const;
const cm = (v: number): number => 100 * v;
/** How high the lower boot is at most and at least (cm). */
const lower = (f: readonly Frame[]): readonly [number, number] => {
  const low = f.map((q) => cm(Math.min(...q.boots)));
  return [Math.max(...low), Math.min(...low)];
};

describe.each(["Seki", "a guard"] as const)("%s", (who) => {
  let c: Course;
  beforeAll(async () => {
    c = await crouchCourse(who === "Seki" ? SEKI : { kind: "enemy", preset: "corpo", look: 5 }, who !== "Seki");
    if (who !== "Seki") c.stage.views.setAppearance(c.id, appearanceOfEnemy(ENEMY_TYPES.tessen_guard));
  }, 20_000);
  afterAll(() => c.close());
  const aim = who === "Seki" ? {} : { aim: 1 };

  it.each([60, 30])("%i frames a second: off the knee, at once or in 0.15 s, and on, the lower boot is on the ground", (fps) => {
    for (const speed of [1.2, CROUCHED]) for (const way of WAYS) for (const over of [0, 0.15]) {
      const f = c.go(fps, 1.4, (t) => ({ speed: speed * (over ? Math.min(1, Math.max(0, t / over)) : t >= 0 ? 1 : 0), crouch: 1, way: way * DEG, ...aim }), 1.3);
      const [high, deep] = lower(f);
      const name = `${way} degrees, ${speed} m/s in ${over} s`;
      expect(high, name).toBeLessThan(1.8);
      expect(deep, name).toBeGreaterThan(-0.5);
    }
  });

  it.each([60, 30])("%i frames a second: stopped at any moment of the step the lower boot is on the ground", (fps) => {
    for (const speed of [1.2, CROUCHED]) for (const way of WAYS) for (const at of [0, 0.15, 0.3, 0.45]) {
      const f = c.go(fps, at + 0.9, (t) => ({ speed: t < at ? speed : 0, crouch: 1, way: way * DEG, ...aim }), 1.2);
      const [high, deep] = lower(f);
      const name = `${way} degrees, ${speed} m/s, at ${at}`;
      expect(high, name).toBeLessThan(1.7);
      expect(deep, name).toBeGreaterThan(-0.8);
      // The hips come down for it, they do not drop.
      const hips = f.slice(1).map((q, i) => cm(Math.abs(q.joints[HIPS]!.y - f[i]!.joints[HIPS]!.y)) * (fps / 60));
      expect(Math.max(...hips), name).toBeLessThan(2.8);
    }
  });

  it.each([60, 30])("%i frames a second: setting off in the middle of a turn on the spot no foot and no knee is thrown", (fps) => {
    for (const degrees of [90, -90]) for (const at of [0.3, 0.36, 0.42]) for (let k = 0; k < 12; k++) {
      const walks = 0.5 + k * 0.07;
      const place: { x: number; z: number }[] = [];
      const f = c.go(fps, at + 0.6, (t) => {
        place.push({ x: c.at.x, z: c.at.z });
        return { speed: t < -1.2 ? CROUCHED : CROUCHED * swept(t, at, 0.1), crouch: 1, yaw: degrees * DEG * swept(t, 0, 0.6), ...aim };
      }, walks + 1.2);
      // Where the figure was after each of the frames.
      const own = place.slice(1).concat({ x: c.at.x, z: c.at.z }).slice(-f.length);
      const name = `${degrees} degrees, after a walk of ${walks.toFixed(2)} s, off at ${at}`;
      for (const j of [ANKLE_L, ANKLE_L + 1, KNEE_L, KNEE_L + 1]) {
        const far = f.slice(1).map((q, i) => Math.hypot(q.joints[j]!.x - own[i + 1]!.x - f[i]!.joints[j]!.x + own[i]!.x, q.joints[j]!.y - f[i]!.joints[j]!.y, q.joints[j]!.z - own[i + 1]!.z - f[i]!.joints[j]!.z + own[i]!.z));
        expect(cm(Math.max(...far)) * (fps / 60), name).toBeLessThan(who === "Seki" ? 11 : 15);
      }
      const [high, deep] = lower(f);
      expect(high, name).toBeLessThan(2);
      expect(deep, name).toBeGreaterThan(-0.3);
    }
  });
});

it("a baton in the hand, going about crouched lifts no foot and puts none in the ground", () => {
  for (const who of ["man", "seki"] as const) {
    const f = figure(who, 0, "baton");
    for (let k = 0; k < 90; k++) f.frame(0, 1);
    for (let k = 0; k < 90; k++) {
      f.frame(1.2, 1);
      expect(cm(f.foot()), `${who}, frame ${k}`).toBeLessThan(1.5);
      expect(cm(f.foot()), `${who}, frame ${k}`).toBeGreaterThan(-0.5);
    }
  }
});

it("running with a baton drawn both boots come as far off the ground as with empty hands", () => {
  for (const who of ["man", "seki"] as const) {
    const [flies, bare] = (["baton", "nothing"] as const).map((held) => {
      const f = figure(who, 0, held);
      return Math.max(...Array.from({ length: 120 }, () => (f.frame(5, 0), cm(f.foot()))));
    });
    expect(bare, who).toBeGreaterThan(2);
    expect(Math.abs(flies! - bare!), who).toBeLessThan(0.5);
  }
});

it("stopping crouched as the weapon comes out, the boot that is down stays on the ground", () => {
  for (const who of ["man", "seki"] as const) for (const held of ["fists", "baton"] as const) for (const walks of [75, 85, 95]) {
    const f = figure(who, 0, held);
    f.rig.drawTarget = false;
    for (let k = 0; k < walks; k++) f.frame(1.2, 1);
    f.rig.drawTarget = true;
    for (let k = 0; k < 44; k++) {
      f.frame(k < 24 ? 1.2 : 0, 1);
      expect(cm(f.foot()), `${who}, ${held}, ${walks}, frame ${k}`).toBeLessThan(1);
      expect(cm(f.foot()), `${who}, ${held}, ${walks}, frame ${k}`).toBeGreaterThan(-0.3);
    }
  }
});
