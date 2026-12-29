import type { EntityId, GrabPhase, Transform } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import type { CharacterRig } from "../src/renderer/character-rig";
import { noteHit } from "../src/renderer/clips/death-clips";
import { handsOverGround } from "../src/renderer/clips/hands-over-ground";
import { LYING_LIFTS } from "../src/renderer/clips/lying-lift.generated";
import { rotationOf } from "../src/renderer/clips/pose-lay";
import { armScene } from "./arm-scene";
import { STAND } from "./finger-measure";
import { handsOf, watchHands } from "./skin-low";

/*
 * The hands of the dead who go down the knockout's way are on the ground, not in it (G-2193): killed lying or as they woke
 * they had the left one up to 9 cm in it, killed in a grab up to 33 on the way down. The other dead keep the arms their
 * fall gives them, also picked up and put down again.
 */

const s = armScene();
beforeAll(s.warm, 20_000);

type Dressed = Awaited<ReturnType<typeof s.dressed>>;
const EVERYONE = Object.keys(LYING_LIFTS).map((who) => (who === "heroine" ? "seki" : who));
const OUT = { with: { unconscious: true } } as const;
const DEAD = { with: { unconscious: true, dead: true } as Partial<Transform> } as const;
const held = (grab: GrabPhase) => ({ with: { grab } }) as const;
/** The one who carries: the one the camera follows (`arm-scene.ts`). */
const HER = 999 as EntityId;

const armsOf = (rig: CharacterRig): number[][] => [rig.armL, rig.elbowL, rig.wristL, rig.armR, rig.elbowR, rig.wristR].map((n) => rotationOf(n).asArray());
/** Whether the arms are turned from how they are. */
const turned = (d: Dressed): boolean => {
  const was = armsOf(d.rig);
  handsOverGround(d.rig, 1 / 30);
  return JSON.stringify(armsOf(d.rig)) !== JSON.stringify(was);
};
const figure = async (cast: string): Promise<Dressed> => {
  const d = await s.dressed(cast);
  s.go(d, {}, 10);
  return d;
};
/** What each does before the death takes it down the knockout's way, frame by frame. */
const WAYS = {
  "killed lying": [[OUT, 45]],
  "killed as it woke": [[OUT, 45], [{}, 8]],
  "killed half way up": [[OUT, 45], [{}, 40]],
  "killed in a grab": [[held("hold"), 12], [held("kill"), 36]],
} as const;
const killed = async (cast: string, way: keyof typeof WAYS): Promise<Dressed> => {
  const d = await figure(cast);
  for (const [doing, frames] of WAYS[way]) s.go(d, doing, frames);
  return d;
};

describe("the hands of one dead down the knockout's way (G-2193)", () => {
  it.each(EVERYONE)("%s: on the ground lying, never in it on the way down", async (cast) => {
    for (const way of Object.keys(WAYS) as (keyof typeof WAYS)[]) {
      const d = await killed(cast, way);
      const { low, fast } = watchHands(s, d, DEAD, 40);
      const lies = handsOf(d)();
      s.leave(d);
      expect(low, `${way}, into it`).toBeGreaterThan(-0.015);
      expect(Math.max(...lies), `${way}, over it`).toBeLessThan(0.025);
      expect(fast, `${way}, a wrist in a frame`).toBeLessThan(0.3);
    }
  });
});
