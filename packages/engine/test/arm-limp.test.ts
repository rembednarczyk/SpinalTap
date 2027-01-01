import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Vector3 } from "../src/babylon";
import { limpPace, pacedArm } from "../src/renderer/arm-room";
import { setWeaponDrawn } from "../src/renderer/characters";
import { type Doing, armScene, worldOf } from "./arm-scene";
import { ownArms } from "./own-arms";

/*
 * G-2104, hurt at a jog. Below half her health Seki goes at 3.5 m/s down to 2.45: a jogger's arm, held back, came on
 * top of a chest bent over the wound, and the right elbow stood out behind, 37 to 70 degrees back on every step.
 */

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
/** How far back from straight down each upper arm is now, and how far its elbow is bent (degrees). */
const armsOf = (d: Dressed): { back: number; bend: number }[] => {
  const into = d.rig.root.computeWorldMatrix(true).clone().invert();
  return d.bones.map(({ shoulder, elbow, wrist }) => {
    const [s, e, w] = [shoulder, elbow, wrist].map((n) => Vector3.TransformCoordinates(worldOf(n), into)) as [Vector3, Vector3, Vector3];
    const [arm, fore] = [e.subtract(s).normalize(), w.subtract(e).normalize()];
    return { back: (Math.atan2(-arm.z, -arm.y) * 180) / Math.PI, bend: (Math.acos(Vector3.Dot(arm, fore)) * 180) / Math.PI };
  });
};
/** Each side's mean, least and most back over `frames`, and the least and most bent. */
const over = (d: Dressed, doing: Doing, frames: number) => {
  const all: ReturnType<typeof armsOf>[] = [];
  for (let i = 0; i < frames; i++) {
    scene.go(d, doing, 1);
    all.push(armsOf(d));
  }
  return [0, 1].map((side) => {
    const [backs, bends] = [all.map((a) => a[side]!.back), all.map((a) => a[side]!.bend)];
    return { mean: backs.reduce((a, b) => a + b, 0) / frames, back: [Math.min(...backs), Math.max(...backs)], bend: [Math.min(...bends), Math.max(...bends)] } as const;
  });
};

describe("limping at a jog", () => {
  /** How fast a figure hurt so far goes, or is driven, and between which the right arm is back on average (degrees). */
  const PACES = [
    [2.45, 1, 17, 26],
    [2.65, 0.8, 21, 29],
    [2.97, 0.5, 24, 37],
    [3.5, 1, 26, 34],
  ] as const;
  /** The furthest the right wrist may go in a frame at each pace (m): as on main, but Ume's, 40 to 42 mm there, 5 to 14 mm deep in her skirt. */
  const JUMP: Readonly<Record<string, readonly number[]>> = { seki: [0.043, 0.05, 0.058, 0.071], hana: [0.055, 0.047, 0.055, 0.069], kaito: [0.075, 0.06, 0.068, 0.094], ume: [0.048, 0.046, 0.045, 0.045] };
  /** And how far off the clothes the hands may be on average (m): the left, which goes round the bad leg's thigh, at each pace, and the right, no nearer either. Seki: in wide trousers, between a skirt and a man's trousers (ADR-0132 E8s). */
  const NEAR: Readonly<Record<string, { readonly left: readonly number[]; readonly right: readonly [number, number] }>> = {
    seki: { left: [0.073, 0.074, 0.082, 0.087], right: [0.0435, 0.065] },
    hana: { left: [0.072, 0.079, 0.09, 0.083], right: [0.062, 0.085] },
    kaito: { left: [0.094, 0.091, 0.093, 0.098], right: [0.0435, 0.052] },
    ume: { left: [0.087, 0.089, 0.091, 0.094], right: [0.0335, 0.057] },
  };

  it.each(Object.keys(JUMP).flatMap((cast) => PACES.map((pace, at) => [cast, at, ...pace] as const)))("%s, pace %d, %d m/s, hurt %d: both arms hang and swing, neither further back than unhurt", async (cast, at, speed, hurt, least, most) => {
    const d = await figure(cast);
    scene.go(d, { speed }, 45);
    const well = over(d, { speed }, 24);
    const limp: Doing = { speed, with: { hurt } };
    scene.go(d, limp, 60);
    const arms = over(d, limp, 30);
    arms.forEach(({ mean, back }, side) => {
      expect(mean).toBeLessThan(well[side]!.mean);
      // Ume's short steps take her chest a degree further than her arm goes unhurt.
      expect(back[1]).toBeLessThan(well[side]!.back[1] + 1.2);
      expect(back[1] - back[0]).toBeGreaterThan(12);
    });
    const [left, right] = arms;
    expect(left!.mean).toBeGreaterThan(11);
    expect(left!.mean).toBeLessThan(21);
    expect(right!.mean).toBeGreaterThan(least);
    expect(right!.mean).toBeLessThan(most);
    expect(right!.bend[0]).toBeGreaterThan(27);
    expect(right!.bend[1]).toBeLessThan(33);
    const seen = scene.watch(d, limp, 40, 2);
    for (const side of [0, 1] as const) {
      expect(seen.hand[side], seen.into[side]).toBeLessThan(0.006);
      expect(seen.mean[side]).toBeLessThan(side === 0 ? NEAR[cast]!.left[at]! : NEAR[cast]!.right[1]);
    }
    expect(seen.jump[1]).toBeLessThan(JUMP[cast]![at]!);
    expect(seen.jump[0]).toBeLessThan(0.058);
    expect(seen.mean[1]).toBeGreaterThan(NEAR[cast]!.right[0]);
    scene.leave(d);
  });

  // Her long skirt swings out past the hand within a frame or two, not at every step: the right hand was 20 mm in it at 2.97 m/s, the left 17 and 16.
  it.each([[2.97, 0.5, 151, 24], [2.97, 0.5, 175, 24], [2.45, 1, 167, 22], [2.45, 1, 189, 22]])("hana at %d m/s, hurt %d, from frame %d: no step brings a hand into the skirt", async (speed, hurt, before, frames) => {
    const d = await figure("hana");
    const limp: Doing = { speed, with: { hurt } };
    scene.go(d, {}, 10);
    scene.go(d, limp, before);
    const seen = scene.watch(d, limp, frames, 1);
    for (const side of [0, 1] as const) {
      expect(seen.hand[side], seen.into[side]).toBeLessThan(0.006);
      expect(seen.mean[side]).toBeLessThan(0.094);
    }
    scene.leave(d);
  });

  // A scratch does not drag the leg: her hands stand off the skirt for as much as she limps, neither as for the worst wound nor as for none.
  it("hana, barely hurt at 3.185 m/s: the hands stand off by a part of a limp's room", async () => {
    const d = await figure("hana");
    const limp: Doing = { speed: 3.185, with: { hurt: 0.3 } };
    scene.go(d, limp, 60);
    const seen = scene.watch(d, limp, 60, 2);
    for (const [side, least, most] of [[0, 0.064, 0.074], [1, 0.05, 0.0595]] as const) {
      expect(seen.hand[side], seen.into[side]).toBeLessThan(0.002);
      expect(seen.mean[side]).toBeGreaterThan(least);
      expect(seen.mean[side]).toBeLessThan(most);
    }
    scene.leave(d);
  });

  it("seki, hurt and healed in the middle of it: the arms go over smoothly", async () => {
    const d = await figure("seki");
    const well: Doing = { speed: 3.5 };
    const limp: Doing = { ...well, with: { hurt: 1 } };
    scene.go(d, well, 45);
    const hurt = scene.watch(d, limp, 30, 10).jump;
    const healed = scene.watch(d, well, 30, 10).jump;
    for (const jump of [...hurt, ...healed]) expect(jump).toBeLessThan(0.052);
    scene.leave(d);
  });

  it("a limping figure's arm comes in sooner than a jogger's, wholly at 2.45 m/s", () => {
    expect(limpPace(0)).toBe(0);
    expect(limpPace(0.2)).toBeCloseTo(0.48);
    expect(limpPace(0.4)).toBeLessThan(1);
    expect(limpPace(0.42)).toBe(1);
    // Unhurt, a jogger's as far as the jog goes; hurt, no turn out, and the shoulder no further back than its lean needs.
    expect(pacedArm(0, 0.5, 0)).toEqual({ armX: 0.7, turn: 0.35, elbowX: -1.3, share: 0.5 });
    const hurt = pacedArm(0, 1, 1);
    expect([hurt.turn, hurt.share]).toEqual([0, 1]);
    expect(hurt.elbowX).toBeCloseTo(-0.45);
    expect(hurt.armX).toBeCloseTo(0.14);
    // Ahead with the opposite leg, a third as far as a jogger's; at 2.45 m/s it hangs from the chest.
    expect(hurt.armX - pacedArm(1, 1, 1).armX).toBeCloseTo(0.15);
    expect(pacedArm(0, 0.43, 1).armX).toBeCloseTo(-0.02);
    const half = pacedArm(0, 0.5, 0.5);
    expect(half.share).toBeCloseTo(0.75);
    expect(half.armX).toBeCloseTo(0.35);
  });
});
