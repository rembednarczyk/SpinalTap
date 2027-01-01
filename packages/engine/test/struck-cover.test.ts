import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CAUGHT } from "../src/renderer/ragdoll/ragdolls";
import { type Actor, type Told, WHOSE, type Who, bodyJumps } from "./body-jumps";
import { type Plan, planThrow } from "./struck-plan";

/*
 * Struck by a car down behind a cover (G-2300): the throw's pose has the whole body, and it was put 0.57 m up in the
 * frame of the blow. Now it goes into the throw from the pose it was struck in, no faster than one struck standing.
 */

const jumps = bodyJumps();
beforeAll(jumps.open, 20_000);
afterAll(jumps.close);

const PLAN = planThrow({ speed: 8 });
const behind = (low: boolean, amount = 1): Told => ({ ...(low ? { crouch: amount } : {}), cover: { low, amount, lateral: 0 } });
/** One of them stands a while as `told`, facing `yaw`. */
const waits = async (full: boolean, who: Who, fps: number, told: Told, yaw: number): Promise<Actor> => {
  const a = await jumps.actor(full, who, fps);
  a.go(0.5, () => ({ yaw }));
  a.go(1.2, () => ({ ...told, yaw }));
  return a;
};
/** The hips' and the head's furthest in the frame of the blow and in any of the first 0.4 s after it, and the deepest joint, a toe as its leg straightens (m). */
const struck = (a: Actor, fps: number, yaw: number): { first: number; far: number; low: number } => {
  const first = a.thrown(PLAN, 0, yaw);
  let [far, low] = [0, 0];
  for (let k = 1; k <= 0.4 * fps; k++) {
    far = Math.max(far, a.thrown(PLAN, k / fps, yaw));
    low = Math.min(low, a.low() + a.at.y);
  }
  return { first, far, low };
};

describe.each([true, false])("every bone shown %s", (full) => {
  it.each(WHOSE)("a %s struck in a cover goes into the throw as one struck standing", async (who) => {
    for (const fps of [60, 30])
      for (const yaw of [0, Math.PI]) {
        const stands = await waits(full, who, fps, {}, yaw);
        const plain = struck(stands, fps, yaw);
        stands.leave();
        for (const [name, told] of [["low", behind(true)], ["half way into a low", behind(true, 0.4)], ["high", behind(false)], ["none, crouched", { crouch: 1 }]] as const) {
          const a = await waits(full, who, fps, told, yaw);
          const rest = a.low();
          const { first, far, low } = struck(a, fps, yaw);
          expect(first, `${name}, ${fps} frames a second`).toBeLessThan(0.05);
          expect(far, `${name}, ${fps} frames a second`).toBeLessThan(plain.far + 0.04);
          expect(low, name).toBeGreaterThan(Math.min(rest, plain.low) - 0.05);
          a.leave();
        }
      }
  });
});

describe("the way into the throw", () => {
  /** The throw the other way: along +X, off her side. */
  const ASIDE: Plan = { ...PLAN, track: PLAN.track.map(({ t, at }) => ({ t, at: { x: at.z, y: at.y, z: at.x } })), rest: { ...PLAN.rest, at: { ...PLAN.rest.at, x: PLAN.rest.at.z, z: PLAN.rest.at.x } } };

  /** The same throw from `by` metres off along both axes. */
  const from = (p: Plan, by: number): Plan => ({ ...p, track: p.track.map(({ t, at }) => ({ t, at: { x: at.x + by, y: at.y, z: at.z + by } })), rest: { ...p.rest, at: { x: p.rest.at.x + by, y: p.rest.at.y, z: p.rest.at.z + by } } });

  it.each([["ahead", PLAN], ["aside", ASIDE]] as const)("thrown %s before the first frame of it is shown, the body goes along with it, wherever it stood", async (_, plan) => {
    for (const fps of [60, 30]) {
      const a = await waits(true, "seki", fps, behind(true), 0);
      a.at.set(3, 0, 3);
      a.go(0.2, () => behind(true));
      expect(a.thrown(from(plan, 3), 1 / fps), `${fps} frames a second`).toBeLessThan(0.05);
      a.leave();
    }
  });

  it("struck again where it lies, it starts from there and not from behind the cover", async () => {
    const a = await waits(true, "seki", 60, behind(true), 0);
    for (let t = 0; t < PLAN.rest.t + 0.3; t += 1 / 60) a.thrown(PLAN, t);
    const lay = a.head().subtract(a.hips());
    const { z } = PLAN.rest.at;
    a.thrown({ ...PLAN, track: PLAN.track.map((q) => ({ ...q, at: { ...q.at, z: q.at.z + z } })), rest: { ...PLAN.rest, at: { ...PLAN.rest.at, z: 2 * z } } }, 1 / 60);
    expect(a.head().subtract(a.hips()).subtract(lay).length()).toBeLessThan(0.1);
    a.leave();
  });

  it("turned about in the step of the blow, the body is still where it was", async () => {
    const a = await waits(true, "seki", 60, behind(true), 0);
    expect(a.thrown(PLAN, 0, 1.5)).toBeLessThan(0.05);
    a.leave();
  });

  it("killed by the blow, one goes into the throw as gently, and flies", async () => {
    for (const who of WHOSE) {
      const a = await waits(true, who, 60, behind(true), 0);
      const from = a.hips().y;
      const next = a.killed(PLAN);
      expect(next(1 / 60), who).toBeLessThan(0.05);
      let [far, high] = [0, from];
      for (let k = 2; k <= 24; k++) {
        far = Math.max(far, next(k / 60));
        high = Math.max(high, a.hips().y + a.at.y);
      }
      expect(far, who).toBeLessThan(0.17);
      expect(high - from, who).toBeGreaterThan(0.3);
      a.leave();
    }
  });

  it("is over in 0.3 s: then a body is where the throw has it, whatever it was struck in", async () => {
    const [a, b] = [await waits(true, "seki", 60, behind(true), 0), await waits(true, "seki", 60, {}, 0)];
    /** How far the two are apart, as low as they are (m). */
    const apart = (t: number): number => {
      for (const c of [a, b]) c.thrown(PLAN, t);
      return Math.abs(a.hips().y - b.hips().y);
    };
    let t = 0;
    for (; t < CAUGHT / 2; t += 1 / 60) apart(t);
    expect(apart(t)).toBeGreaterThan(0.1);
    for (; t < CAUGHT; t += 1 / 60) apart(t);
    expect(CAUGHT).toBe(0.3);
    expect(apart(t + 1 / 60)).toBeLessThan(0.01);
    a.leave();
    b.leave();
  });

  it("not for one first seen in the middle of it", async () => {
    const [a, b] = [await waits(true, "seki", 60, {}, 0), await waits(true, "seki", 60, behind(true), 0)];
    for (const c of [a, b]) c.thrown(PLAN, CAUGHT + 0.05);
    expect(Math.abs(a.hips().y - b.hips().y)).toBeLessThan(0.01);
    a.leave();
    b.leave();
  });
});
