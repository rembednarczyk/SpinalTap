import { MELEE_KNOCKDOWN } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import { Quaternion, Vector3 } from "../src/babylon";
import { setTurn } from "../src/renderer/arm-clear";
import type { CharacterRig } from "../src/renderer/character-rig";
import { startStagger } from "../src/renderer/characters";
import { handsOverGround } from "../src/renderer/clips/hands-over-ground";
import { LYING_LIFTS } from "../src/renderer/clips/lying-lift.generated";
import { rotationOf } from "../src/renderer/clips/pose-lay";
import { armScene, worldOf } from "./arm-scene";
import { handsOf } from "./skin-low";

/*
 * The hands of one knocked out and getting up again are on the ground, not in it (G-2193): the left one of twelve figures
 * was 3 to 8.5 cm in it, and one knocked down again on its way up put its right one 10 cm in. The dead keep the arms their
 * fall gives them, and so do all who were not knocked out.
 */

const s = armScene();
beforeAll(s.warm, 20_000);

type Dressed = Awaited<ReturnType<typeof s.dressed>>;
const EVERYONE = Object.keys(LYING_LIFTS).map((who) => (who === "heroine" ? "seki" : who));
const OUT = { with: { unconscious: true } } as const;
const DEAD = { with: { unconscious: true, dead: true } } as const;
/** Into the ground so far at most, getting up or falling (m). */
const DEEP = -0.02;

/** Every turn of its arms. */
const armsOf = (rig: CharacterRig): number[][] => [rig.armL, rig.elbowL, rig.wristL, rig.armR, rig.elbowR, rig.wristR].map((n) => rotationOf(n).asArray());
/** `cast` knocked out, lying still. */
const out = async (cast: string): Promise<Dressed> => {
  const d = await s.dressed(cast);
  s.go(d, {}, 10);
  s.go(d, OUT, 45);
  return d;
};
/** `cast` knocked down, `frames` ago. */
const down = async (cast: string, frames: number): Promise<Dressed> => {
  const d = await s.dressed(cast);
  s.go(d, {}, 10);
  startStagger(d.rig, MELEE_KNOCKDOWN);
  s.go(d, {}, frames);
  return d;
};
/** The deepest a hand comes in the next `frames`, and the most a wrist goes in one of them (m). */
const watch = (d: Dressed, doing: Parameters<typeof s.go>[1], frames: number): { low: number; fast: number } => {
  const read = handsOf(d);
  const wrists = (): Vector3[] => d.bones.map((b) => worldOf(b.wrist).clone());
  let [low, fast, was] = [Infinity, 0, wrists()];
  for (let i = 0; i < frames; i++) {
    s.go(d, doing, 1);
    low = Math.min(low, ...read());
    const now = wrists();
    fast = Math.max(fast, ...now.map((p, k) => Vector3.Distance(p, was[k]!)));
    was = now;
  }
  return { low, fast };
};

describe("the hands of one knocked out (G-2193)", () => {
  it.each(EVERYONE)("%s: on the ground lying, never in it falling or getting up", async (cast) => {
    const d = await s.dressed(cast);
    s.go(d, {}, 10);
    const falls = watch(d, OUT, 40);
    const lies = handsOf(d)();
    // The first 0.8 s: the clip has the hands off the ground then.
    const rises = watch(d, {}, 25);
    s.leave(d);
    expect(falls.low, "falling").toBeGreaterThan(-0.01);
    for (const hand of lies) {
      expect(hand, "lying, into it").toBeGreaterThan(-0.01);
      // Mori's is 5 cm over it until his file's elbow, bent by 26 degrees at rest, is straight (G-2254; let so by the user, 29.12).
      expect(hand, "lying, over it").toBeLessThan(cast === "mori" ? 0.055 : 0.025);
    }
    expect(rises.low, "getting up").toBeGreaterThan(DEEP);
    expect(rises.fast, "a wrist in a frame, getting up").toBeLessThan(0.13);
  });

  it.each(["goro", "sabu"])("%s, whose arm is lifted the most: the hand lies on the ground to 4 mm", async (cast) => {
    const d = await out(cast);
    expect(Math.abs(handsOf(d)()[0])).toBeLessThan(0.004);
    s.leave(d);
  });

  it.each(["goro", "genzo", "tomo", "ripperdoc", "kaito", "fixer", "kenta", "nobu"])("%s, knocked down again 3.3 s into it, on the way up: the hands go down onto the ground, not into it, nor from side to side", async (cast) => {
    const d = await down(cast, 99);
    startStagger(d.rig, MELEE_KNOCKDOWN);
    const { low, fast } = watch(d, {}, 16);
    s.leave(d);
    expect(low).toBeGreaterThan(DEEP);
    // Turned about the shoulder it lies under, the right one went 46 cm.
    expect(fast, "a wrist in a frame").toBeLessThan(0.12);
  });
});

describe("a hand comes up as it is held (G-2193)", () => {
  // Turned about its length, and open or a fist, another side of it is the lowest: off its middle line by up to 5 cm.
  it.each([[90, "open"], [135, "open"], [225, "open"], [270, "open"], [90, "a fist"]] as const)("rolled %s degrees, the right one %s: each lies on the ground", async (roll, right) => {
    const d = await out("seki");
    const { armL, armR, wristL, wristR, hands } = d.rig;
    for (const arm of [armL, armR]) setTurn(arm, rotationOf(arm).multiply(Quaternion.RotationAxis(Vector3.Right(), -0.2)));
    for (const wrist of [wristL, wristR]) setTurn(wrist, rotationOf(wrist).multiply(Quaternion.RotationAxis(Vector3.Up(), (roll * Math.PI) / 180)));
    for (let i = 0; i < 12; i++) hands.fingers[i] = i < 6 || right === "open" ? 0.28 : 1;
    const read = handsOf(d);
    const show = (): [number, number] => (s.stage.views.models.of(d.rig)!.retarget.update(), read());
    expect(Math.max(...show()), "before").toBeLessThan(-0.02);
    handsOverGround(d.rig, 1 / 30, true);
    const lie = show();
    s.leave(d);
    for (const hand of lie) {
      expect(hand, "into it").toBeGreaterThan(-0.005);
      expect(hand, "over it").toBeLessThan(0.03);
    }
  });
});

describe("whose hands are left as they are (G-2193)", () => {
  /** Whether the arms are turned from how they are. */
  const turned = (d: Dressed, alive: boolean): boolean => {
    const was = armsOf(d.rig);
    handsOverGround(d.rig, 1 / 30, alive);
    return JSON.stringify(armsOf(d.rig)) !== JSON.stringify(was);
  };

  it("one knocked down the first time: its hand is in the ground and stays", async () => {
    const d = await down("goro", 88);
    expect(Math.min(...handsOf(d)())).toBeLessThan(-0.03);
    expect(turned(d, true)).toBe(false);
    // Knocked out there it would come up.
    d.rig.knockout = 0.1;
    expect(turned(d, true)).toBe(true);
    s.leave(d);
  });

  it("one knocked out on the way up from there has its hand out of the ground at once, 4 cm up", async () => {
    const d = await down("goro", 88);
    const { low, fast } = watch(d, OUT, 10);
    s.leave(d);
    // Eased up over 0.3 s it was over 3 cm in for four frames more.
    expect(low).toBeGreaterThan(DEEP);
    expect(fast, "a wrist in a frame").toBeLessThan(0.12);
  });

  it("one knocked down again gets up from that as from the first time", async () => {
    const d = await down("goro", 99);
    startStagger(d.rig, MELEE_KNOCKDOWN);
    s.go(d, {}, 88);
    const left = armsOf(d.rig);
    s.leave(d);
    const first = await down("goro", 88);
    armsOf(first.rig).forEach((q, i) => q.forEach((x, k) => expect(left[i]![k]).toBeCloseTo(x, 6)));
    s.leave(first);
  });

  it("one killed as he gets up slumps with the hands as deep as his fall has them", async () => {
    const d = await out("sabu");
    s.go(d, {}, 60);
    s.go(d, DEAD, 45);
    expect(handsOf(d)()[0]).toBeLessThan(-0.08);
    expect(turned(d, false)).toBe(false);
    s.leave(d);
  });

  it("one killed lying lets go of them in 0.3 s, not in a frame", async () => {
    const d = await out("sabu");
    const read = handsOf(d);
    const heights = Array.from({ length: 12 }, () => (s.go(d, DEAD, 1), read()[0]));
    s.leave(d);
    // 8.5 cm in all.
    heights.slice(1).forEach((y, i) => expect(Math.abs(y - heights[i]!)).toBeLessThan(0.015));
    expect(heights[4]!).toBeGreaterThan(-0.055);
    expect(heights[4]!).toBeLessThan(-0.025);
    expect(heights[8]!).toBeLessThan(-0.08);
    expect(heights[11]!).toBeCloseTo(heights[9]!, 3);
  });

  it("one carried off has them as she carries him", async () => {
    const d = await out("goro");
    const raised = armsOf(d.rig);
    // As the pose has them: they are laid anew each frame.
    s.go(d, DEAD, 12);
    const left = armsOf(d.rig);
    expect(left).not.toEqual(raised);
    d.rig.carried = 1;
    expect(turned(d, true)).toBe(false);
    d.rig.carried = 0;
    expect(turned(d, true)).toBe(true);
    s.leave(d);
  });
});
