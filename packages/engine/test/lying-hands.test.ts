import { MELEE_KNOCKDOWN } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import { Quaternion, Vector3 } from "../src/babylon";
import { setTurn } from "../src/renderer/arm-clear";
import type { CharacterRig } from "../src/renderer/character-rig";
import { startStagger } from "../src/renderer/characters";
import { handsOverGround } from "../src/renderer/clips/hands-over-ground";
import { LYING_LIFTS } from "../src/renderer/clips/lying-lift.generated";
import { rotationOf } from "../src/renderer/clips/pose-lay";
import { armScene } from "./arm-scene";
import { handsOf, watchHands } from "./skin-low";

/*
 * The hands of one knocked out and getting up again are on the ground, not in it (G-2193): the left one of twelve figures
 * was 3 to 8.5 cm in it, and one knocked down again on its way up put its right one 10 cm in. All who were not knocked out
 * keep the arms their pose gives them; the dead are in `dead-hands.test.ts`.
 */

const s = armScene();
/** As far from the camera, or with `?ruch=dawny`: the clips without every bone of theirs. */
const plain = armScene(false);
beforeAll(async () => {
  await s.warm();
  await plain.warm();
}, 20_000);

type Dressed = Awaited<ReturnType<typeof s.dressed>>;
const EVERYONE = Object.keys(LYING_LIFTS).map((who) => (who === "heroine" ? "seki" : who));
const OUT = { with: { unconscious: true } } as const;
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
const down = async (cast: string, frames: number, on = s): Promise<Dressed> => {
  const d = await on.dressed(cast);
  on.go(d, {}, 10);
  startStagger(d.rig, MELEE_KNOCKDOWN);
  on.go(d, {}, frames);
  return d;
};
describe("the hands of one knocked out (G-2193)", () => {
  it.each(EVERYONE)("%s: on the ground lying, never in it falling or getting up", async (cast) => {
    const d = await s.dressed(cast);
    s.go(d, {}, 10);
    const falls = watchHands(s, d, OUT, 40);
    const lies = handsOf(d)();
    // The first 0.8 s: the clip has the hands off the ground then.
    const rises = watchHands(s, d, {}, 25);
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

  it("one still upright, his back bent: the hand comes up from where his shoulders are, 5 cm more with them 5 cm lower", async () => {
    const d = await s.dressed("sabu");
    s.go(d, {}, 10);
    const { rig } = d;
    const read = handsOf(d);
    // Sunk until the lower hand is 5 cm in the ground.
    rig.body.position.y -= Math.min(...read()) + 0.05;
    rig.knockout = 0.1;
    const [nodes, { armsOut }] = [[rig.armL, rig.elbowL], rig];
    const pose = nodes.map((n) => rotationOf(n).clone());
    const height = (lower: number): number => {
      nodes.forEach((n, i) => setTurn(n, pose[i]!));
      rig.armsOut = { ...armsOut, figure: { ...armsOut.figure!, down: armsOut.figure!.down + lower } };
      handsOverGround(rig);
      s.stage.views.models.of(rig)!.retarget.update();
      return read()[0];
    };
    const [as, bent] = [height(0), height(0.05)];
    s.leave(d);
    expect(Math.abs(as)).toBeLessThan(0.015);
    expect(bent - as).toBeGreaterThan(0.04);
    expect(bent - as).toBeLessThan(0.06);
  });

  it.each(["goro", "sabu"])("%s, whose arm is lifted the most: the hand lies on the ground to 4 mm", async (cast) => {
    const d = await out(cast);
    expect(Math.abs(handsOf(d)()[0])).toBeLessThan(0.004);
    s.leave(d);
  });

  it.each(["goro", "genzo", "tomo", "ripperdoc", "kaito", "fixer", "kenta", "nobu"])("%s, knocked down again 3.3 s into it, on the way up: the hands go down onto the ground, not into it, nor from side to side", async (cast) => {
    const d = await down(cast, 99);
    startStagger(d.rig, MELEE_KNOCKDOWN);
    const { low, fast } = watchHands(s, d, {}, 16);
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
    handsOverGround(d.rig);
    const lie = show();
    s.leave(d);
    for (const hand of lie) {
      expect(hand, "into it").toBeGreaterThan(-0.005);
      expect(hand, "over it").toBeLessThan(0.03);
    }
  });
});

describe("picked up knocked out (G-2193)", () => {
  it("a hand in the ground is let go of as she swings him up: half of the way up at half of it, none of it on her shoulder", async () => {
    const d = await out("goro");
    const { armL, armR, elbowL, elbowR } = d.rig;
    for (const arm of [armL, armR]) setTurn(arm, rotationOf(arm).multiply(Quaternion.RotationAxis(Vector3.Right(), -0.2)));
    const nodes = [armL, armR, elbowL, elbowR];
    const [pose, read] = [nodes.map((n) => rotationOf(n).clone()), handsOf(d)];
    const at = (carried: number): [number, number] => {
      nodes.forEach((n, i) => setTurn(n, pose[i]!));
      d.rig.carried = carried;
      handsOverGround(d.rig);
      s.stage.views.models.of(d.rig)!.retarget.update();
      return read();
    };
    const [lying, half, late, up] = [at(0), at(0.5), at(0.98), at(1)];
    // On her shoulder not even reckoned.
    const left = armsOf(d.rig);
    handsOverGround(d.rig);
    expect(armsOf(d.rig)).toEqual(left);
    s.leave(d);
    for (const k of [0, 1] as const) {
      expect(up[k], "deep enough to tell").toBeLessThan(-0.03);
      expect((half[k] - up[k]) / (lying[k] - up[k])).toBeCloseTo(0.5, 1);
      expect(late[k] - up[k]).toBeLessThan(0.003);
    }
  });
});

describe("whose hands are left as they are (G-2193)", () => {
  /** Whether the arms are turned from how they are. */
  const turned = (d: Dressed): boolean => {
    const was = armsOf(d.rig);
    handsOverGround(d.rig);
    return JSON.stringify(armsOf(d.rig)) !== JSON.stringify(was);
  };

  it("one knocked down the first time, far off: its hand is in the ground and stays", async () => {
    const d = await down("goro", 88, plain);
    expect(Math.min(...handsOf(d)())).toBeLessThan(-0.03);
    expect(turned(d)).toBe(false);
    // Knocked out there it would come up.
    d.rig.knockout = 0.1;
    expect(turned(d)).toBe(true);
    plain.leave(d);
  });

  it("near, with every bone of the clip, the hand that carries him lies on the ground by itself (G-2252)", async () => {
    const d = await down("goro", 88);
    const low = Math.min(...handsOf(d)());
    expect(low, "into it").toBeGreaterThan(-0.005);
    expect(low, "over it").toBeLessThan(0.01);
    expect(turned(d)).toBe(false);
    s.leave(d);
  });

  it("one knocked out on the way up from there has its hand out of the ground at once, 4 cm up", async () => {
    const d = await down("goro", 88);
    const { low, fast } = watchHands(s, d, OUT, 10);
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
});
