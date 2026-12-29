import { beforeAll, describe, expect, it } from "vitest";
import { type TransformNode, Vector3 } from "../src/babylon";
import { noteHit } from "../src/renderer/clips/death-clips";
import { armScene, worldOf } from "./arm-scene";

/*
 * Shot as it walks, a figure's hand goes over from its swing to the fall round the thigh, not through it (G-2160):
 * Mori's right hand was up to 8 cm in his trousers for a frame or three. The other hands' tests go 30 frames a second
 * and saw 2 cm of it; a fault of one frame is told at the frame rates of the game.
 */

const s = armScene();
beforeAll(s.warm, 20_000);

const HITS = { front: [1.2, 0.3, false], back: [1.2, -0.3, false], head: [1.6, 0.2, true] } as const;
interface Shot {
  readonly cast: string;
  readonly hit: keyof typeof HITS;
  readonly speed: number;
  /** Frames of 1/60 s further on in the stride. */
  readonly moment?: number;
  readonly seed?: number;
}
/** How far an elbow is bent (radians). */
const bendOf = ({ shoulder, elbow, wrist }: Record<"shoulder" | "elbow" | "wrist", TransformNode>): number => {
  const at = worldOf(elbow).clone();
  return Math.acos(Math.min(1, Vector3.Dot(at.subtract(worldOf(shoulder)).normalize(), worldOf(wrist).subtract(at).normalize())));
};
/** Shot dead and watched for `seconds` at `fps`: how deep a hand was in the clothes at the most, how fast a wrist went, and went after the first frame (m/s), how fast an elbow bent after it (radians a second), and how far aside each hand came. */
const shoot = async ({ cast, hit, speed, moment = 0, seed = 1 }: Shot, fps: number, seconds: number) => {
  const dt = 1 / fps;
  const d = await s.dressed(cast, seed);
  s.go(d, { speed }, 30);
  s.go(d, { speed, dt: 1 / 60 }, moment);
  s.go(d, { speed, dt }, 2);
  const { x, z } = d.rig.root.position;
  const [y, ahead, head] = HITS[hit];
  noteHit(d.rig, { x, y, z: z + ahead }, head);
  let [was, bent, deep, fast, later, bends] = [d.bones.map((b) => worldOf(b.wrist).clone()), d.bones.map(bendOf), 0, 0, 0, 0];
  for (let k = 0; k < fps * seconds; k++) {
    s.go(d, { dt, with: { unconscious: true, dead: true } }, 1);
    const { hand } = d.arms.read();
    deep = Math.max(deep, hand[0].depth, hand[1].depth);
    const now = d.bones.map((b) => worldOf(b.wrist).clone());
    const went = Math.max(...now.map((p, i) => Vector3.Distance(p, was[i]!) * fps));
    fast = Math.max(fast, went);
    const bend = d.bones.map(bendOf);
    if (k > 0) [later, bends] = [Math.max(later, went), Math.max(bends, ...bend.map((b, i) => Math.abs(b - bent[i]!) * fps))];
    [was, bent] = [now, bend];
  }
  s.leave(d);
  return { deep, fast, later, bends, aside: was.map((p) => p.x) };
};

/** Moments of a walk when the right hand comes ahead past the thigh. */
const MOMENTS = [0, 5, 10];

describe("the hands of one shot dead (G-2160)", () => {
  // Turned out of the thigh the nearest way, before it and then behind it, a hand went 13 cm in a frame of 1/120 s.
  it.each([30, 60, 120])("as it walks, at %i frames a second: not a centimetre in the clothes, and no wrist jumps", async (fps) => {
    for (const cast of ["mori", "kaito"])
      for (const moment of MOMENTS) {
        const { deep, fast } = await shoot({ cast, hit: "front", speed: 1.4, moment }, fps, 1 / 15);
        expect(deep, `${cast}, ${moment} frames on`).toBeLessThan(0.01);
        expect(fast, `${cast}, ${moment} frames on`).toBeLessThan(fps === 120 ? 10 : 10.8);
      }
  });

  // One on its feet has a hand beside the thigh too: hit from behind, the thigh came into it.
  it.each([["kaito", 60, [4, 7, 10]], ["mori", 30, [2, 5]], ["mori", 60, [2, 5]], ["mori", 120, [2, 5]], ["tetsu", 60, [3, 6]]] as const)("%s on its feet, hit from behind, at %i frames a second: not a centimetre in the clothes", async (cast, fps, seeds) => {
    for (const seed of seeds) expect((await shoot({ cast, hit: "back", speed: 0, seed }, fps, 1 / 15)).deep, `seed ${seed}`).toBeLessThan(0.01);
  });

  it.each([["hana", "head", 14], ["hana", "back", 21], ["kaito", "head", 42], ["mori", "head", 42]] as const)("%s in mid stride, hit %s: not a centimetre in the clothes, a wide skirt's too", async (cast, hit, moment) => {
    expect((await shoot({ cast, hit, speed: 1.4, moment }, 60, 1 / 10)).deep).toBeLessThan(0.01);
  });

  // Seen for the first quarter of a second only, no test told that with its feet held where they stood a thigh came 4 cm into the hand 0.65 s in (G-1153).
  // The bounds are what the falls had before, no hand in the clothes that late: 0, and 58 mm in Hana's wide skirt.
  // Mori hit from behind has the right hand up to 7 mm in the loose flap of his apron for two frames (ADR-0132 E7); `ripperdoc` is the figure he was. An arm's pose changes only as the user agrees.
  it.each([["mori", "front", 0.005], ["ripperdoc", "back", 0.005], ["kurosawa", "front", 0.005], ["ganger", "front", 0.005], ["mori", "back", 0.0075], ["hana", "head", 0.06]] as const)("%s on its feet, hit from the %s, the whole way down: no more than %f m in the clothes", async (cast, hit, most) => {
    expect((await shoot({ cast, hit, speed: 0, seed: 8 }, 30, 2)).deep).toBeLessThan(most);
  });

  it("a forearm turned out of the clothes comes back by itself, not in a frame", async () => {
    expect((await shoot({ cast: "kurosawa", hit: "back", speed: 1.4, moment: 49 }, 120, 0.2)).bends).toBeLessThan(15);
  });

  it.each([35, 42])("hit from behind %i frames on, a hand beside the thigh in mid stride has room for the cloth it is measured too thin in", async (moment) => {
    // With 1.5 cm of room it was 5 mm in it.
    expect((await shoot({ cast: "mori", hit: "back", speed: 1.4, moment }, 60, 1 / 3)).deep).toBeLessThan(0.003);
  });

  it("a wide skirt's own fall leaves a hand room over it", async () => {
    // At 30 frames a second it was 1 cm in it with 2 cm of room more than one alive has.
    expect((await shoot({ cast: "hana", hit: "head", speed: 0, seed: 7 }, 30, 0.2)).deep).toBeLessThan(0.0065);
  });

  it("past the skirt they come back to the fall by themselves, not in a frame", async () => {
    // One 19 cm of it, as the hand was over the edge of the skirt; one 13, as the pose she died in was gone.
    const walks = await shoot({ cast: "hana", hit: "head", speed: 1.4, moment: 7 }, 120, 0.115);
    const stands = await shoot({ cast: "hana", hit: "head", speed: 0, seed: 7 }, 120, 0.3);
    expect(walks.fast).toBeLessThan(11);
    expect(walks.later).toBeLessThan(8);
    // Nor do they lag: 28 cm out to the left at first, it is over on the right by now, near where the fall has it.
    expect(walks.aside[0]).toBeGreaterThan(0.035);
    expect(stands.fast).toBeLessThan(8.5);
    expect(Math.max(walks.deep, stands.deep)).toBeLessThan(0.01);
  });
});
