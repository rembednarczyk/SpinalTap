import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Vector3 } from "../src/babylon";
import { jogOf, jogShown } from "../src/renderer/arm-room";
import { setWeaponDrawn, startReload } from "../src/renderer/characters";
import { CAST, type Doing, armScene, worldOf } from "./arm-scene";
import { ownArms } from "./own-arms";

/*
 * G-2104 in Seki's usual pace, 3.5 m/s, and limping: the hands stood 5 to 9 cm off the clothes on average, as far as
 * on main, the arms straight at a runner's legs, and off a limping body 2 to 5 cm further than on main.
 */

const IN = 0.0005;
const JOG: Doing = { speed: 3.5 };

const scene = armScene();
beforeAll(scene.warm, 20_000);
afterAll(() => scene.stage.scene.getEngine().dispose());
afterEach(() => vi.unstubAllGlobals());

type Dressed = Awaited<ReturnType<typeof scene.dressed>>;
const figure = async (cast: string): Promise<Dressed> => {
  const d = await scene.dressed(cast);
  if (cast === "seki") setWeaponDrawn(d.rig, false, true);
  return ownArms(d);
};

/** How far each elbow is bent (degrees) and each wrist before its shoulder (m), now. */
const armsOf = (d: Dressed): { bend: number; ahead: number }[] => {
  const into = d.rig.root.computeWorldMatrix(true).clone().invert();
  return d.bones.map(({ shoulder, elbow, wrist }) => {
    const [s, e, w] = [shoulder, elbow, wrist].map((n) => Vector3.TransformCoordinates(worldOf(n), into)) as [Vector3, Vector3, Vector3];
    return { bend: (Math.acos(Vector3.Dot(e.subtract(s).normalize(), w.subtract(e).normalize())) * 180) / Math.PI, ahead: w.z - s.z };
  });
};
/** The least and the most of both over `frames`, for each side. */
const over = (d: Dressed, doing: Doing, frames: number) => {
  const seen = [0, 1].map(() => ({ bend: [Infinity, -Infinity] as [number, number], ahead: [Infinity, -Infinity] as [number, number] }));
  for (let i = 0; i < frames; i++) {
    scene.go(d, doing, 1);
    armsOf(d).forEach((a, side) => {
      for (const k of ["bend", "ahead"] as const) seen[side]![k] = [Math.min(seen[side]![k][0], a[k]), Math.max(seen[side]![k][1], a[k])];
    });
  }
  return seen;
};

describe("a jog", () => {
  it.each([[2, 0], [2.5, 0.5], [3, 1], [4.5, 1], [5, 0.5], [5.5, 0]])("at %d m/s its arms are %d of the way in", (speed, share) => {
    expect(jogOf(speed)).toBeCloseTo(share);
  });

  // In the walk each hand is 14 to 29 mm off on average; straight at a jog 52 to 88.
  it.each(CAST)("%s at 3.5 m/s: the hands go by the waist, no further off the clothes than in a walk", async (cast) => {
    const d = await figure(cast);
    scene.go(d, { speed: 1.4 }, 90);
    const walk = scene.watch(d, { speed: 1.4 }, 40, 4);
    scene.go(d, JOG, 45);
    const jog = scene.watch(d, JOG, 36, 3);
    for (const side of [0, 1] as const) {
      expect(jog.hand[side], jog.into[side]).toBeLessThan(IN);
      expect(jog.mean[side]).toBeLessThan(Math.max(0.0235, walk.mean[side] + 0.003));
      // A finger off the cloth, not on it.
      expect(jog.mean[side]).toBeGreaterThan(0.012);
      expect(jog.far[side]).toBeLessThan(0.037);
      expect(jog.out[side]).toBeLessThan(15.5);
      // In a straight arm's swing 29 to 80.
      expect(jog.jump[side]).toBeLessThan(0.034);
    }
    scene.leave(d);
  });

  it("the arms are bent at the elbow, the hands go from behind the hip to before it", async () => {
    const d = await figure("mei");
    scene.go(d, JOG, 45);
    for (const { bend, ahead } of over(d, JOG, 20)) {
      expect(bend[0]).toBeGreaterThan(65);
      expect(bend[1]).toBeLessThan(89);
      // It closes as the hand goes back over the hip and opens forward: both by some degrees.
      expect(bend[1] - bend[0]).toBeGreaterThan(9);
      expect(bend[1] - bend[0]).toBeLessThan(22);
      expect(ahead[0]).toBeGreaterThan(-0.15);
      expect(ahead[0]).toBeLessThan(-0.08);
      expect(ahead[1]).toBeGreaterThan(-0.01);
      expect(ahead[1]).toBeLessThan(0.05);
    }
    scene.leave(d);
  });

  // Her speed is there within a frame.
  it.each(["seki", "kaito"])("%s setting off and stopping: the arms go over into it and back in a moment, not in a frame", async (cast) => {
    const d = await figure(cast);
    scene.go(d, {}, 77);
    for (const jump of scene.watch(d, JOG, 5, 5).jump) expect(jump).toBeLessThan(0.06);
    scene.go(d, JOG, 8);
    for (const { bend } of armsOf(d)) expect(bend).toBeGreaterThan(55);
    scene.go(d, JOG, 40);
    for (const jump of scene.watch(d, {}, 8, 8).jump) expect(jump).toBeLessThan(0.08);
    scene.go(d, {}, 5);
    for (const { bend } of armsOf(d)) expect(bend).toBeLessThan(35);
    scene.leave(d);
  });

  it("is there from the first frame of a figure met running, and not in a crouch as fast", async () => {
    const d = await figure("mei");
    scene.go(d, JOG, 1);
    expect(jogShown(d.rig)).toBe(1);
    scene.go(d, { ...JOG, with: { crouch: 1 } }, 30);
    expect(jogShown(d.rig)).toBe(0);
    scene.leave(d);
  });

  it("a hand that holds something up stays with it", async () => {
    const d = await figure("mei");
    d.rig.leftHold = [-0.55, -1.45];
    const [walk, jog] = [{ speed: 1.4 }, JOG].map((doing) => {
      scene.go(d, doing, 45);
      return over(d, doing, 20);
    });
    expect(Math.abs(jog![0]!.bend[0] - walk![0]!.bend[0])).toBeLessThan(2);
    expect(Math.abs(jog![0]!.ahead[1] - walk![0]!.ahead[1])).toBeLessThan(0.02);
    expect(jog![1]!.bend[0]).toBeGreaterThan(65);
    d.rig.leftHold = null;
    scene.leave(d);
  });

  it("seki, the pistol drawn: the free arm jogs, the other carries the pistol, and both aim it", async () => {
    const d = await scene.dressed("seki");
    scene.go(d, JOG, 60);
    const [left, right] = over(d, JOG, 20);
    expect(left!.bend[0]).toBeGreaterThan(65);
    expect(right!.bend[1]).toBeLessThan(50);
    expect(right!.ahead[0]).toBeGreaterThan(0.2);
    const aiming: Doing = { ...JOG, with: { aim: 1 } };
    scene.go(d, aiming, 45);
    for (const { bend, ahead } of over(d, aiming, 10)) {
      expect(bend[1]).toBeLessThan(32);
      expect(ahead[0]).toBeGreaterThan(0.35);
    }
    scene.leave(d);
  });
});

it("seki reloading at a jog: the free hand goes for the magazine as it does in a walk", async () => {
  const d = await scene.dressed("seki");
  const reached = (speed: number) => {
    scene.go(d, { speed }, 60);
    startReload(d.rig, 1.5);
    scene.go(d, { speed }, 22);
    return armsOf(d)[0]!;
  };
  const [walk, jog] = [reached(1.4), reached(3.5)];
  expect(walk.ahead).toBeGreaterThan(0.2);
  // With her own, longer arms 30 mm; 20 with the ones of the shared file (ADR-0132 E8s).
  expect(Math.abs(jog.ahead - walk.ahead)).toBeLessThan(0.032);
  expect(Math.abs(jog.bend - walk.bend)).toBeLessThan(5);
  scene.leave(d);
});

describe("limping", () => {
  /**
   * How far off the clothes each hand is on average at most (m), and the upper arm out (degrees). The left goes round
   * the bad leg's thigh: on main 20 to 27 mm off a skirt, but 25 to 58 mm deep in it once a stride, and 62 to 80 off trousers (Seki is in trousers too since ADR-0132 E8s). The right: on main 21 to 44 and 34 to 72.
   */
  const NEAR: Readonly<Record<string, readonly [left: number, right: number, out: number]>> = {
    seki: [0.046, 0.039, 24], mei: [0.034, 0.033, 25], hina: [0.027, 0.0255, 25], hana: [0.053, 0.041, 29], ume: [0.057, 0.031, 18], tetsu: [0.062, 0.036, 17], kaito: [0.055, 0.034, 17], kurosawa: [0.077, 0.041, 28.5],
  };
  /** The deepest each may be (m): the skirt swings into Hana's right hand for a frame, on main 54 mm; Seki's left is 7.5 mm in the swinging leg of her wide trousers for one. */
  const HAND = 0.006;
  it.each(CAST)("%s: the arms stand off the body no further than they have to", async (cast) => {
    const d = await figure(cast);
    const limp: Doing = { speed: 1.4, with: { hurt: 1 } };
    scene.go(d, limp, 70);
    const seen = scene.watch(d, limp, 66, 3);
    const [left, right, out] = NEAR[cast]!;
    expect(seen.mean[0]).toBeLessThan(left);
    expect(seen.mean[1]).toBeLessThan(right);
    expect(seen.out[0]).toBeLessThan(out);
    expect(seen.out[1]).toBeLessThan(17);
    expect(seen.hand[0], seen.into[0]).toBeLessThan(cast === "seki" ? 0.008 : HAND);
    expect(seen.hand[1], seen.into[1]).toBeLessThan(cast === "hana" ? 0.018 : HAND);
    for (const side of [0, 1] as const) {
      expect(seen.fore[side], seen.into[side]).toBeLessThan(HAND);
      expect(seen.jump[side]).toBeLessThan(0.062);
    }
    scene.leave(d);
  });

  // Without any room for the folds of his hip 10 mm.
  it("tetsu: the left hand goes round the bad leg's thigh as it comes up", async () => {
    const d = await figure("tetsu");
    const limp: Doing = { speed: 1.4, with: { hurt: 1 } };
    scene.go(d, {}, 10);
    scene.go(d, limp, 60);
    const { hand, into } = scene.watch(d, limp, 6, 1);
    expect(hand[0], into[0]).toBeLessThan(0.008);
    scene.leave(d);
  });

  // Running, the thighs come too fast for the arms to follow: the left hand was 41 mm in the skirt for a frame.
  it("hana, running hurt: the hands stay out of the skirt", async () => {
    const d = await figure("hana");
    const run: Doing = { ...JOG, with: { hurt: 1 } };
    scene.go(d, run, 70);
    const seen = scene.watch(d, run, 50, 1);
    for (const side of [0, 1] as const) {
      expect(seen.hand[side], seen.into[side]).toBeLessThan(HAND);
      // Nearer, 7 cm, now and then a step had a hand up to 24 mm in it (`arm-limp.test.ts`).
      expect(seen.mean[side]).toBeLessThan(0.093);
    }
    scene.leave(d);
  });
});
