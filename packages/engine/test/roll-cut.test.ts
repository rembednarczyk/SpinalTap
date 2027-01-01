import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Quaternion, Scene, TransformNode, Vector3 } from "../src/babylon";
import { startSwing } from "../src/renderer/characters";
import { calmLeft, turnOn } from "../src/renderer/clips/cut-blow";
import { type Actor, type Told, WHOSE, bodyJumps } from "./body-jumps";

/*
 * A roll that ends before its time (off an edge, into a car, a jump out of a landing's) goes over to the next pose
 * in some tenths of a second: at once, it threw the head up by 0.6 m in a frame, off a landing by more than a metre
 * (G-2273).
 */

const jumps = bodyJumps();
beforeAll(jumps.open, 20_000);
afterAll(jumps.close);

/** The simulation's way along the clip is not even; near enough here (m/s). */
const PACE = 3.3;
const GRAVITY = 20;
const rolls = (t: number): Told => ({ speed: PACE, crouch: Math.min(1, t / 0.12), moves: { roll: t } });
const falls = (t: number): Told => ({ speed: PACE, crouch: Math.max(0, 1 - t / 0.22), air: -GRAVITY * t });
/** Runs and rolls until `end` seconds into the roll. */
const rolling = async (full: boolean, who: (typeof WHOSE)[number], fps: number, end: number): Promise<Actor> => {
  const a = await jumps.actor(full, who, fps);
  a.go(0.8, () => ({ speed: 5 }));
  a.go(end, rolls);
  return a;
};
/** The most the hips and the head go in a frame, at 60 and at 30 frames a second (m): a whole roll has them go 0.14 and 0.29. */
const JUMP = [[60, 0.115], [30, 0.2]] as const;

describe.each([true, false])("every bone shown %s", (full) => {
  it.each(WHOSE)("a %s's roll cut short: neither the head nor the hips jump", async (who) => {
    for (const [fps, limit] of JUMP)
      for (const [end, name, next] of [[0.3, "off an edge", falls], [0.45, "to a stand", () => ({})], [0.6, "to a walk", () => ({ speed: 2, crouch: 1 })], [0.7, "off an edge", falls], [0.78, "to a stand", () => ({})]] as const) {
        const a = await rolling(full, who, fps, end);
        expect(a.go(0.8, next), `${name} ${end} s in, ${fps} frames a second`).toBeLessThan(limit);
        a.leave();
      }
  });

  it("a jump out of the roll of a landing: the head does not go up by a metre", async () => {
    for (const after of [0.3, 0.45]) {
      const a = await jumps.actor(full, "seki", 60);
      a.go(0.45 + after, (t) => (t < 0.45 ? { speed: 5, air: -GRAVITY * t } : { speed: 4 }));
      expect(a.go(0.6, (t) => ({ speed: 4, air: 7 - GRAVITY * t })), `${after} s after`).toBeLessThan(0.12);
      expect(calmLeft(a.rig)).toBe(0);
      a.leave();
    }
  });
});

describe("how a roll cut short gives way", () => {
  it("at once where the figure was put elsewhere, calmly where it only went on fast", async () => {
    for (const [aside, calm] of [[1.9, true], [2.1, false]] as const) {
      const a = await rolling(true, "seki", 30, 0.45);
      a.step({}, aside);
      expect(calmLeft(a.rig) > 0, `${aside} m aside`).toBe(calm);
      a.leave();
    }
  });

  it("not where it was all but over", async () => {
    for (const [end, calm] of [[0.78, true], [0.82, false]] as const) {
      const a = await rolling(true, "seki", 100, end);
      a.step({ crouch: 1 });
      expect(calmLeft(a.rig) > 0, `${end} s in`).toBe(calm);
      a.leave();
    }
  });

  it("nor a landing's, nor where it lands without one", async () => {
    for (const [speed, after, calm] of [[5, 0.7, true], [5, 0.86, false], [0, 0.3, false]] as const) {
      const a = await jumps.actor(true, "seki", 60);
      a.go(0.45, (t) => ({ speed, air: -GRAVITY * t }));
      a.go(after, () => ({ speed: speed * 0.8 }));
      a.step({ speed: speed * 0.8, air: 7 });
      expect(calmLeft(a.rig) > 0, `${speed} m/s, ${after} s after`).toBe(calm);
      a.leave();
    }
  });

  it("at once to a blow, which does not wait for it", async () => {
    const a = await rolling(true, "seki", 60, 0.45);
    a.step({});
    expect(calmLeft(a.rig)).toBeGreaterThan(0.5);
    startSwing(a.rig, 0, 0.2, 0.3, { own: true });
    a.step({});
    expect(calmLeft(a.rig)).toBe(0);
    a.leave();
  });

  it("in 0.2 s at the soonest, and within 0.7 s from head down", async () => {
    /** Seconds until nothing of the roll shows. */
    const gone = async (end: number): Promise<number> => {
      const a = await rolling(true, "seki", 60, end);
      let t = 0;
      do {
        a.step({ speed: PACE, crouch: 1 });
        t += 1 / 60;
      } while (calmLeft(a.rig) > 0 && t < 2);
      a.leave();
      return t;
    };
    const [near, far] = [await gone(0.08), await gone(0.45)];
    expect(near).toBeGreaterThan(0.15);
    expect(near).toBeLessThan(0.3);
    expect(far).toBeGreaterThan(0.2);
    expect(far).toBeLessThan(0.7);
  });

  it("the way round it began, past upside down too", () => {
    const scene = new Scene(new NullEngine());
    const about = (degrees: number): Quaternion => Quaternion.RotationAxis(Vector3.Right(), (degrees * Math.PI) / 180);
    /** How far a node standing upright is turned half way to `to` (degrees), begun towards `from`. */
    const half = (to: number, from: number, w = 0.5): number => {
      const node = new TransformNode("chest", scene);
      node.rotationQuaternion = new Quaternion();
      turnOn(node, about(to), w, about(from));
      return (2 * Math.atan2(node.rotationQuaternion.x, node.rotationQuaternion.w) * 180) / Math.PI;
    };
    expect(half(170, 170)).toBeCloseTo(85);
    expect(half(200, 170)).toBeCloseTo(100);
    expect(half(200, -160)).toBeCloseTo(-80);
    expect(half(0, 170)).toBeCloseTo(0);
    scene.getEngine().dispose();
  });

  it("on to both feet: the hips do not drop under those of one who never rolled as it ends", async () => {
    const [a, b] = [await rolling(true, "seki", 60, 0.45), await jumps.actor(true, "seki", 60)];
    b.go(1.25, () => ({ speed: 5 }));
    let low = 0;
    for (let t = 0; t < 1; t += 1 / 60) {
      const left = calmLeft(a.rig);
      const was = a.hips().y;
      a.step({});
      if (left > 0 && t > 0.05) low = Math.min(low, a.hips().y - was);
    }
    b.go(1, () => ({}));
    expect(low).toBeGreaterThan(-0.02);
    expect(Math.abs(a.hips().y - b.hips().y)).toBeLessThan(0.02);
    a.leave();
    b.leave();
  });
});
