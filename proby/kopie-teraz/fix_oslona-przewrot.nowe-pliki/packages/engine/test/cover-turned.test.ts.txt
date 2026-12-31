import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Told, WHOSE, bodyJumps } from "./body-jumps";

/* A cover turned back out of or into half way (G-1387): neither the hips nor the head jump. */

const jumps = bodyJumps();
beforeAll(jumps.open, 20_000);
afterAll(jumps.close);

/** The most the hips and the head may go in a frame, at 30 frames a second or more (m). */
const JUMP = 0.1;
/** The simulation's ways in and out and its crouch's behind a low cover (s, `cover-system.ts`, `ganger-cover.ts`). */
const [IN, OUT, DOWN] = [0.5, 0.4, 0.3];
const clamp01 = (k: number): number => Math.min(1, Math.max(0, k));
const cover = (amount: number, crouch: number, low = true): Told => ({ ...(low ? { crouch: clamp01(crouch) } : {}), ...(amount > 0 ? { cover: { amount: clamp01(amount), lateral: 0, low } } : {}) });
const goesIn = (t: number): Told => cover(t / IN, t / DOWN);
/** Out of it from `amount` of the way in. */
const goesOut = (amount: number) => (t: number): Told => cover(amount - t / OUT, clamp01((amount * IN) / DOWN) - t / DOWN);

describe.each([true, false])("every bone shown %s", (full) => {
  it.each(WHOSE)("a %s turned back out of a low cover or into it rises and goes down evenly (G-1387)", async (who) => {
    for (const fps of [30, 60]) {
      const from = async () => {
        const a = await jumps.actor(full, who, fps);
        a.go(0.8, () => ({}));
        return a;
      };
      for (const amount of [0.2, 0.4, 0.5, 0.75]) {
        const a = await from();
        a.go(amount * IN, goesIn);
        const far = a.go(0.8, goesOut(amount));
        expect(far, `in to ${amount} and out, ${fps} frames a second`).toBeLessThan(JUMP);
        a.leave();
      }
      for (const out of [0.1, 0.2, 0.3]) {
        const a = await from();
        a.go(1.6, goesIn);
        a.go(out, goesOut(1));
        const [amount, crouch] = [1 - out / OUT, 1 - out / DOWN];
        expect(a.go(0.8, (t) => cover(amount + t / IN, crouch + t / DOWN)), `out ${out} s and in, ${fps} frames a second`).toBeLessThan(JUMP);
        a.leave();
      }
    }
  });
});

it("out of a cover he is up as soon as the simulation has him, half way in or all the way", async () => {
  const up = async (seconds: number, out: (t: number) => Told, by: number): Promise<number> => {
    const a = await jumps.actor(true, "ganger", 60);
    a.go(0.8, () => ({}));
    const high = a.head().y;
    a.go(seconds, goesIn);
    a.go(by, out);
    const { y } = a.head();
    a.leave();
    return high - y;
  };
  expect(await up(0.25, goesOut(0.5), 0.32)).toBeLessThan(0.03);
  expect(await up(1.6, goesOut(1), 0.32)).toBeLessThan(0.03);
});
