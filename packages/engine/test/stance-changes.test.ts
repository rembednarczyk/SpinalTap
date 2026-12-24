import { MELEE_KNOCKDOWN } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Vector3 } from "../src/babylon";
import { startStagger } from "../src/renderer/characters";
import { poseAtCar } from "../src/renderer/clips/car-clips";
import { stepCover } from "../src/renderer/clips/cover-clips";
import { poseKnockdown } from "../src/renderer/clips/knockdown-clips";
import { toesUp } from "../src/renderer/toes-up";
import { DT, type Figure, type Held, at, facing, figure, furthest, joints, shoes } from "./stance-rig";

/*
 * Going over from one pose to another: down on the knee and up, behind a cover and out, hit on the
 * way (G-2057 to G-2063). The lower foot stays on the ground and no joint jumps: badly hurt, a figure
 * sank to its waist, and one that turned back half way out of a cover threw its hands 72 cm in a frame.
 */

/** The furthest a joint goes in a frame of 1/60 s, how far the lower foot may be in the ground and over it (m). */
const [JUMP, UNDER, OVER] = [0.15, 0.01, 0.015];
const WHO = [["man", 0], ["man", 1], ["man", 2], ["man", 3], ["man", 4], ["seki", 0], ["seki", 1]] as const;
/** For so many seconds: crouched (0..1) and how far behind the cover (0..1; null none), both eased as the simulation does. */
type Span = readonly [seconds: number, crouch: number, cover?: number];
interface Way {
  readonly hurt?: number;
  readonly low?: boolean;
  readonly aim?: number;
  /** What happens to it, and when (s). */
  readonly at?: readonly [number, (f: Figure) => void];
  readonly look?: (f: Figure, t: number) => void;
}
const towards = (v: number, to: number, by: number): number => v + Math.sign(to - v) * Math.min(Math.abs(to - v), by);

const goes = (held: Held, spans: readonly Span[], way: Way = {}, who: readonly (typeof WHO)[number][] = WHO): void => {
  for (const [whose, idle] of who) {
    const f = figure(whose, idle, held, 1);
    f.rig.hurt = way.hurt ?? 0;
    for (let t = 0; t < 1.5; t += DT) f.frame(0, 0, {}, way.aim);
    let [crouch, t, was, happened] = [0, 0, joints(f.rig), false];
    for (const [seconds, down, cover] of spans)
      for (let k = 0; k < Math.round(seconds / DT); k++) {
        t += DT;
        crouch = towards(crouch, down, DT / 0.22);
        if (way.at && !happened && t >= way.at[0]) {
          happened = true;
          way.at[1](f);
        }
        const amount = towards(f.rig.cover?.amount ?? 0, cover ?? 0, DT / (cover ? 0.5 : 0.4));
        f.rig.cover = amount > 0 ? { amount, lateral: 0, low: way.low ?? true } : null;
        f.frame(0, stepCover(f.rig, crouch, DT), {}, way.aim);
        const now = joints(f.rig);
        const when = `${whose} ${idle} at ${t.toFixed(2)} s`;
        expect(furthest(now, was), `a joint, ${when}`).toBeLessThan(JUMP);
        const foot = Math.min(...shoes(f.rig));
        expect(foot, `the foot, ${when}`).toBeGreaterThan(-UNDER);
        expect(foot, `the foot, ${when}`).toBeLessThan(OVER);
        way.look?.(f, t);
        was = now;
      }
  }
};

const KNEEL: readonly Span[] = [[1.5, 1], [2, 0]];
const hit = (f: Figure): void => void (f.rig.flinch = 1);
const stun = (f: Figure): void => {
  startStagger(f.rig, 0.45);
  hit(f);
};
/** How far up the head looks, degrees (down negative). */
const pitch = (f: Figure): number => {
  at(f.rig, f.rig.head);
  return (Math.asin(Vector3.TransformNormal(Vector3.Forward(), f.rig.head.getWorldMatrix()).normalize().y) * 180) / Math.PI;
};

describe("down on the knee and up", () => {
  it.each([["nothing", 0], ["nothing", 0.5], ["nothing", 1], ["fists", 1]] as const)("%s, hurt %s: the feet stay on the ground (G-2057)", (held, hurt) => goes(held, KNEEL, { hurt }));

  it.each(["nothing", "fists"] as const)("hurt, %s: the hips go down as low as unhurt and are back up without a drop at the end (G-2057)", (held) => {
    const [hurt, well, stands] = [1, 0, 1].map((h) => {
      const f = figure("man", 2, held, 1);
      f.rig.hurt = h;
      for (let t = 0; t < 1.5; t += DT) f.frame();
      return f;
    }) as [Figure, Figure, Figure];
    const hips = (f: Figure): number => at(f.rig, f.rig.legL).y;
    const run = (seconds: number, crouch: number, look: () => void = () => {}): void => {
      for (let t = 0; t < seconds; t += DT) {
        hurt.frame(0, crouch);
        well.frame(0, crouch);
        stands.frame();
        look();
      }
    };
    run(1.5, 1);
    expect(Math.abs(hips(hurt) - hips(well))).toBeLessThan(0.02);
    const gaps: number[] = [hips(hurt) - hips(stands)];
    run(2.5, 0, () => gaps.push(hips(hurt) - hips(stands)));
    // The rise's clip ends upright, over the stoop of the wounded.
    expect(Math.max(...gaps)).toBeLessThan(0.13);
    expect(Math.max(...gaps.slice(60).map((g, i) => Math.abs(g - gaps[59 + i]!)))).toBeLessThan(0.02);
    expect(Math.abs(gaps.at(-1)!)).toBeLessThan(0.005);
  });

  it.each([["nothing", 0], ["nothing", 1], ["pistol", 0], ["pistol", 1], ["fists", 0]] as const)("%s, hurt %s: hit and staggered on the way (G-2058)", (held, hurt) => {
    // Each in another of its moves: down, down on it, up.
    for (const [n, t] of [0.08, 0.3, 0.6, 1.6, 1.9, 2.4].entries()) goes(held, KNEEL, { hurt, at: [t, stun] }, WHO.filter((_, i) => i % 3 === n % 3));
  });

  it.each([["nothing", 1], ["pistol", 0], ["pistol", 1], ["rifle", 1], ["fists", 1]] as const)("%s, hurt %s: the first frame of it is no jump (G-2059)", (held, hurt) => goes(held, [[0.6, 1]], { hurt }));

  it("the kneel comes in over some 0.15 s: neither at a stroke nor at a crawl (G-2059)", () => {
    const f = figure("man", 0, "pistol");
    let [was, crouch, fastest] = [joints(f.rig), 0, 0];
    for (let k = 0; k < 16; k++) {
      crouch = Math.min(1, crouch + DT / 0.22);
      f.frame(0, crouch);
      const now = joints(f.rig);
      fastest = Math.max(fastest, furthest(now, was));
      was = now;
    }
    // In half the time a joint goes 9 cm in a frame, in three times as long 1.5 cm.
    expect(fastest).toBeGreaterThan(0.035);
    expect(fastest).toBeLessThan(0.07);
  });
});

describe("behind a cover", () => {
  it.each([["out of it", 0.05], ["out of it", 0.1], ["out of it", 0.2], ["out of it", 0.3], ["into it", 0.1], ["into it", 0.25], ["into it", 0.4]] as const)("turned back %s after %s s, no joint jumps (G-2062)", (way, t) => {
    const spans: readonly Span[] = way === "out of it" ? [[1.2, 1, 1], [t, 0, 0], [1.2, 1, 1]] : [[t, 1, 1], [1.5, 0, 0]];
    for (const held of ["pistol", "rifle"] as const) goes(held, spans, { aim: 0 }, WHO.filter((_, i) => i % 3 === 0));
  });

  it("turned back out of it he goes on from where he was at ease, neither at a stroke nor at a crawl (G-2062)", () => {
    let fastest = 0;
    let was: Vector3[] | null = null;
    goes("pistol", [[1.2, 1, 1], [0.2, 0, 0], [0.5, 1, 1]], {
      aim: 0,
      look: (f, t) => {
        const now = joints(f.rig);
        if (was && t > 1.4 && t < 1.49) fastest = Math.max(fastest, furthest(now, was));
        was = now;
      },
    }, [["man", 0]]);
    // In half the time a joint goes 11 cm in a frame, in one and a half times as long 2 cm.
    expect(fastest).toBeGreaterThan(0.03);
    expect(fastest).toBeLessThan(0.07);
  });

  it.each(["nothing", "pistol", "rifle"] as const)("high, %s: he stands on the ground and looks at whoever is over it (G-2060)", (held) => {
    let [most, up, down] = [0, -90, 90];
    goes(held, [[2, 0, 1], [1.5, 0, 0]], {
      low: false,
      aim: 0,
      look: (f, t) => {
        if (t < 0.6 || t > 2) return;
        most = Math.max(most, Math.abs(facing(f.rig, f.rig.head)));
        [up, down] = [Math.max(up, pitch(f)), Math.min(down, pitch(f))];
      },
    });
    expect(most).toBeLessThan(20);
    expect(up).toBeLessThan(10);
    expect(down).toBeGreaterThan(-10);
  });

  it.each(["pistol", "rifle"] as const)("low, %s: he looks level over it, neither down nor up (G-2065)", (held) => {
    let [up, down] = [-90, 90];
    goes(held, [[1.5, 1, 1]], {
      aim: 0,
      look: (f, t) => {
        if (t > 0.7) [up, down] = [Math.max(up, pitch(f)), Math.min(down, pitch(f))];
      },
    });
    expect(up).toBeLessThan(5);
    expect(down).toBeGreaterThan(-5);
  });

  it.each([["hit", hit], ["staggered", stun]] as const)("%s in it, the feet stay on the ground (G-2063)", (_, act) => {
    for (const held of ["pistol", "rifle"] as const) goes(held, [[2.5, 1, 1]], { aim: 0, at: [1.5, act] });
    goes("pistol", [[2.5, 0]], { at: [1.5, act] });
  });
});

describe("another pose with the legs (G-2061)", () => {
  /** How far each foot is turned at the ankle, at most (degrees). */
  const turned = (f: Figure): number => Math.max(...toesUp(f.rig).map((a) => (Math.abs(a) * 180) / Math.PI));

  it("at the wheel the feet are as stiff as they were, back on them flat again", () => {
    const f = figure("man", 0, "rifle", 1);
    expect(turned(f)).toBeGreaterThan(5);
    f.frame();
    poseAtCar(f.rig, { act: "drive", t: 1, yaw: 0, seat: { x: 0, y: 0.5, z: 0 }, floor: 0 });
    expect(turned(f)).toBe(0);
    f.frame();
    expect(turned(f)).toBeGreaterThan(5);
  });

  it("knocked down they go with the fall, no faster than the body does", () => {
    const f = figure("man", 0, "rifle", 1);
    startStagger(f.rig, MELEE_KNOCKDOWN);
    let was = turned(f);
    let least = was;
    for (let t = 0; t < MELEE_KNOCKDOWN + 1; t += DT) {
      f.frame();
      poseKnockdown(f.rig);
      expect(Math.abs(turned(f) - was)).toBeLessThan(15);
      was = turned(f);
      if (t > 0.8 && t < 1.2) least = Math.min(least, was);
    }
    expect(least).toBeLessThan(0.5);
    expect(was).toBeGreaterThan(5);
  });
});
