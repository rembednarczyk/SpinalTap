import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { type Doing, armScene } from "./arm-scene";
import { ownArms } from "./own-arms";

/*
 * G-2097: hurt, crouched, going aside, turning, seated, smoking, at a tablet, drinking and carrying the free arms
 * went through the skirt, the belly and the thighs up to 6 cm deep. Measured on the meshes as skinned.
 */

/** A hand may lie on the cloth (m), a forearm press its loose sleeve. */
const [HAND, FORE] = [0.005, 0.0055];
type Limits = Readonly<Record<string, readonly [hand: number, fore: number]>>;
/** What a pose takes: what it does, how long before looking, how long looking and how often. */
interface Pose {
  readonly doing: Doing;
  readonly warm: number;
  readonly frames: number;
  readonly every: number;
  readonly cast: readonly string[];
  /** What a figure does not get clear of without an ugly pose. */
  readonly but?: Limits;
  /** How far off the clothes a hand is on average at most (m): clear of them, not held away. */
  readonly off?: Readonly<Record<string, number>>;
}
const FILES = ["mei", "hana", "ume", "kaito", "kurosawa"] as const;
const POSES: Readonly<Record<string, Pose>> = {
  // The whole of its clips: arm-rest.test.ts.
  "hurt, standing": { doing: { with: { hurt: 1 } }, warm: 60, frames: 64, every: 8, cast: FILES, but: { kurosawa: [HAND, 0.034] } },
  "hurt, walking": { doing: { speed: 1.4, with: { hurt: 1 } }, warm: 60, frames: 36, every: 3, cast: FILES, but: { hana: [0.01, FORE] } },
  "crouched, walking": { doing: { speed: 1.4, with: { crouch: 1 } }, warm: 45, frames: 30, every: 3, cast: FILES },
  "going aside": { doing: { speed: 1.4, way: [-1, 0] }, warm: 45, frames: 30, every: 3, cast: FILES },
  // Hana's wide skirt swings out into the hand for some frames.
  "turning on the spot": { doing: { spin: -2.5 }, warm: 45, frames: 40, every: 4, cast: FILES, but: { hana: [0.02, FORE] } },
  seated: { doing: { activity: "sit" }, warm: 45, frames: 20, every: 10, cast: FILES, off: { mei: 0.04, hana: 0.03, kaito: 0.012, kurosawa: 0.014 } },
  smoking: { doing: { activity: "smoke" }, warm: 45, frames: 240, every: 20, cast: FILES, but: { kurosawa: [HAND, 0.01], ume: [HAND, 0.009] } },
  "at a tablet": { doing: { activity: "terminal" }, warm: 45, frames: 40, every: 20, cast: FILES },
  drinking: { doing: { activity: "drink" }, warm: 45, frames: 150, every: 10, cast: FILES },
};

const scene = armScene();
// The first figure's file is read here: the first case took it on its own time, 64% of its limit in CI. A test's 20 s, not a hook's 10.
beforeAll(scene.warm, 20_000);
afterAll(() => scene.stage.scene.getEngine().dispose());
afterEach(() => vi.unstubAllGlobals());

describe.each(Object.entries(POSES))("%s (G-2097)", (_, { doing, warm, frames, every, cast, but, off }) => {
  it.each(cast)("%s: no hand and no forearm in the body or the clothes", async (who) => {
    const d = ownArms(await scene.dressed(who));
    scene.go(d, doing, warm);
    const seen = scene.watch(d, doing, frames, every);
    const [hand, fore] = but?.[who] ?? [HAND, FORE];
    for (const side of [0, 1] as const) {
      expect(seen.hand[side], seen.into[side]).toBeLessThan(hand);
      expect(seen.fore[side], seen.into[side]).toBeLessThan(fore);
      expect(seen.mean[side]).toBeLessThan(off?.[who] ?? Infinity);
    }
    scene.leave(d);
  });
});

// Degrees; at a tablet 34 and 35 with 8 cm of room for a loose sleeve, smoking 40 without the most an arm turns out.
it.each([["terminal", 28], ["smoke", 32]] as const)("hana, %s: her arms are not held away from her", async (activity, most) => {
  const d = await scene.dressed("hana");
  const doing: Doing = { activity };
  scene.go(d, {}, 40);
  scene.go(d, doing, 60);
  for (const out of scene.watch(d, doing, 40, 4).out) expect(out).toBeLessThan(most);
  scene.leave(d);
});
