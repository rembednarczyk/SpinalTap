import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Actor, type Told, WHOSE, bodyJumps } from "./body-jumps";

/*
 * A hard landing on the run rolls as the dodge does, no deeper in the ground and no faster (G-2303): taken for steps, it had
 * the head of a ganger 0.45 m under it, and the run's torso came over it upside down and threw the head aside by 0.34 m.
 */

const jumps = bodyJumps();
beforeAll(jumps.open, 20_000);
afterAll(jumps.close);

const GRAVITY = 20;
/** The simulation's slow steps after a hard landing: how long (s) and how slow. */
const [SLOW, SLOWED] = [0.35, 0.4];
interface Drop {
  readonly name: string;
  readonly speed: number;
  readonly fall: number;
  readonly slows?: boolean;
  readonly with?: Told;
}
const DROPS: readonly Drop[] = [
  { name: "on the run", speed: 3.5, fall: 0.55, slows: true },
  { name: "sprinting", speed: 5, fall: 0.45, slows: true },
  { name: "from too low to slow her", speed: 5, fall: 0.45 },
  { name: "crouch held", speed: 3.5, fall: 0.55, slows: true, with: { crouch: 1 } },
];

/** One of them runs, falls and lands: the deepest joint and the most the hips or the head go in a frame from the landing's own on (m). */
const land = (a: Actor, fps: number, { speed, fall, slows, with: more }: Drop): { low: number; far: number } => {
  a.go(0.4, () => ({ speed }));
  a.go(fall, (t) => ({ speed, air: -GRAVITY * t, ...more }));
  let [low, far] = [0, 0];
  for (let k = 1; k <= Math.round(1.3 * fps); k++) {
    const gone = a.step({ speed: slows && k / fps < SLOW ? speed * SLOWED : speed, ...more });
    if (k > 1) far = Math.max(far, gone);
    low = Math.min(low, a.low());
  }
  return { low, far };
};

describe("the roll of a hard landing (G-2303)", () => {
  it.each(WHOSE)("a %s with every bone shown: no joint in the ground, the head and the hips no faster than in a dodge", async (who) => {
    for (const fps of [60, 30])
      for (const drop of DROPS) {
        const a = await jumps.actor(true, who, fps);
        const { low, far } = land(a, fps, drop);
        expect(low, `${drop.name}, ${fps} frames a second`).toBeGreaterThan(-0.02);
        if (drop.slows) expect(far, `${drop.name}, ${fps} frames a second`).toBeLessThan(fps === 60 ? 0.14 : 0.29);
        a.leave();
      }
  });

  it("landing as hard at a walk is no roll: nobody goes down to the ground for it", async () => {
    for (const who of WHOSE) {
      const a = await jumps.actor(true, who, 60);
      a.go(0.4, () => ({ speed: 1.5 }));
      a.go(0.55, (t) => ({ speed: 1.5, air: -GRAVITY * t }));
      let hips = 1;
      a.go(1.3, () => {
        hips = Math.min(hips, a.hips().y);
        return { speed: 1.5 };
      });
      expect(hips, who).toBeGreaterThan(0.7);
      a.leave();
    }
  });

  it.each(WHOSE)("a %s as before them: the head is not in the ground", async (who) => {
    for (const drop of DROPS) {
      const a = await jumps.actor(false, who, 60);
      a.go(0.4, () => ({ speed: drop.speed }));
      a.go(drop.fall, (t) => ({ speed: drop.speed, air: -GRAVITY * t, ...drop.with }));
      let head = 1;
      a.go(1.3, (t) => {
        if (t > 1 / 50) head = Math.min(head, a.head().y);
        return { speed: drop.slows && t < SLOW ? drop.speed * SLOWED : drop.speed, ...drop.with };
      });
      expect(head, drop.name).toBeGreaterThan(0);
      a.leave();
    }
  });
});
