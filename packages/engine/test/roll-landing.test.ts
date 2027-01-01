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
/** They begin in its step after the landing's, which a frame shows with it or, as a rule, after it (s). */
const STEP = 1 / 60;
interface Drop {
  readonly name: string;
  readonly speed: number;
  readonly fall: number;
  readonly slows?: boolean;
  readonly with?: Told;
  /** So long (s) the toes of one who comes down crouched touch first, rolling or not. */
  readonly toes?: number;
}
const DROPS: readonly Drop[] = [
  { name: "on the run", speed: 3.5, fall: 0.55, slows: true },
  { name: "sprinting", speed: 5, fall: 0.45, slows: true },
  { name: "from too low to slow her", speed: 5, fall: 0.45 },
  { name: "crouch held", speed: 3.5, fall: 0.55, slows: true, with: { crouch: 1 }, toes: 0.1 },
];

/** How fast it goes `t` seconds after it lands, slowed `after` seconds into it. */
const landed = ({ speed, slows }: Drop, t: number, after: number): number => (slows && t > after - 1e-6 && t < SLOW ? speed * SLOWED : speed);

/** One of them runs, falls and lands, its slow steps from `after` seconds on: the deepest joint, the most the hips or the head go in a frame past the landing's own, and the most the hips go up in one of the first 0.1 s (m). */
const land = (a: Actor, fps: number, drop: Drop, after: number, each?: () => void): { low: number; far: number; up: number } => {
  const { speed, fall, with: more } = drop;
  a.go(0.4, () => ({ speed }));
  a.go(fall, (t) => ({ speed, air: -GRAVITY * t, ...more }));
  let [low, far, up, hips] = [0, 0, 0, 0];
  for (let k = 0; k < Math.round(1.3 * fps); k++) {
    const gone = a.step({ speed: landed(drop, k / fps, after), ...more });
    if (k > 0) far = Math.max(far, gone);
    if (k > 0 && k / fps < 0.1) up = Math.max(up, a.hips().y - hips);
    hips = a.hips().y;
    if (k > 0) each?.();
    if (after === 0 || k / fps >= (drop.toes ?? 0)) low = Math.min(low, a.low());
  }
  return { low, far, up };
};
/** The most the head and the hips go in a frame (m), 60, 30 and 120 a second: of one slowed, and of one who runs on. */
const MOST = { seki: [[0.14, 0.27, 0.08], [0.165, 0.31, 0.09]], ganger: [[0.165, 0.31, 0.12], [0.205, 0.41, 0.12]], policeman: [[0.165, 0.31, 0.12], [0.205, 0.41, 0.12]] } as const;

describe("the roll of a hard landing (G-2303)", () => {
  it.each(WHOSE)("a %s with every bone shown: no joint in the ground, the head and the hips no faster than in a dodge", async (who) => {
    for (const [i, fps] of [60, 30].entries())
      for (const drop of DROPS.filter((d) => d.slows)) {
        const a = await jumps.actor(true, who, fps);
        const { low, far } = land(a, fps, drop, 0);
        expect(low, `${drop.name}, ${fps} frames a second`).toBeGreaterThan(-0.02);
        expect(far, `${drop.name}, ${fps} frames a second`).toBeLessThan([0.14, 0.29][i]!);
        a.leave();
      }
  });

  it.each(WHOSE)("a %s slowed a step after it lands, or not at all, goes down from where it landed and does not stand up first", async (who) => {
    for (const [i, fps] of [60, 30, 120].entries())
      for (const drop of DROPS)
        // Four steps late is the latest the roll still goes over into them, before its clip has all of the figure.
        for (const after of drop.slows && fps === 60 ? [STEP, 4 * STEP] : [STEP]) {
          const a = await jumps.actor(true, who, fps);
          const { low, far, up } = land(a, fps, drop, after);
          const told = `${drop.name}, slowed after ${after.toFixed(3)} s, ${fps} frames a second`;
          expect(up, told).toBeLessThan(drop.toes ? 0.12 : 0.06);
          expect(low, told).toBeGreaterThan(-0.02);
          expect(far, told).toBeLessThan(MOST[who][drop.slows ? 0 : 1][i]!);
          a.leave();
        }
  });

  it("landing as hard at a walk is no roll: nobody goes down to the ground for it, and the clip has the crouch of it", async () => {
    for (const who of WHOSE) {
      const a = await jumps.actor(true, who, 60);
      a.go(0.4, () => ({ speed: 1.5 }));
      a.go(0.55, (t) => ({ speed: 1.5, air: -GRAVITY * t }));
      let hips = 1;
      a.step({ speed: 1.5 });
      expect(a.rig.landing, `${who}: the crouch is its clip's`).toBe(0);
      a.go(1.3, () => {
        hips = Math.min(hips, a.hips().y);
        return { speed: 1.5 };
      });
      expect(hips, who).toBeGreaterThan(0.7);
      a.leave();
    }
  });

  it.each(WHOSE)("a %s as before them: the head is not in the ground, and it goes down no faster", async (who) => {
    for (const drop of DROPS) {
      const a = await jumps.actor(false, who, 60);
      let head = 1;
      const { far, up } = land(a, 60, drop, STEP, () => (head = Math.min(head, a.head().y)));
      expect(head, drop.name).toBeGreaterThan(0);
      expect(up, drop.name).toBeLessThan(drop.toes ? 0.12 : 0.06);
      expect(far, drop.name).toBeLessThan(MOST[who][drop.slows ? 0 : 1][0]);
      a.leave();
    }
  });
});
