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
  handsOverGround(d.rig);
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
      // Mori's file has the elbow bent at rest, which every pose adds to (G-2254).
      expect(low, `${way}, into it`).toBeGreaterThan(cast === "mori" && way === "killed in a grab" ? -0.035 : -0.015);
      expect(Math.max(...lies), `${way}, over it`).toBeLessThan(cast === "mori" ? 0.055 : 0.025);
      expect(fast, `${way}, a wrist in a frame`).toBeLessThan(0.26);
    }
  });
});

/** Shot from the front on its feet, lying: the death clip's fall. */
const shot = async (cast: string): Promise<Dressed> => {
  const d = await figure(cast);
  const { x, z } = d.rig.root.position;
  noteHit(d.rig, { x, y: 1.2, z: z + 0.3 }, false);
  s.go(d, DEAD, 75);
  return d;
};
/** Carried off on her shoulder and put down again; how high the hands were in the last frame on it. */
const carriedAndPutDown = async (d: Dressed): Promise<number> => {
  s.stage.views.spawn(HER, { kind: "heroine" }, STAND);
  await s.stage.ready();
  s.go(d, DEAD, 30);
  const high = Math.min(...handsOf(d)());
  s.stage.views.despawn(HER, false);
  s.go(d, DEAD, 45);
  return high;
};

describe("where the hands of the dead are left (G-2193)", () => {
  it.each(["sabu", "goro"])("%s, killed lying: they stay where they lay, to a millimetre", async (cast) => {
    const d = await killed(cast, "killed lying");
    const read = handsOf(d);
    const was = read();
    for (let i = 0; i < 30; i++) {
      s.go(d, DEAD, 1);
      read().forEach((y, k) => expect(Math.abs(y - was[k]!)).toBeLessThan(0.001));
    }
    s.leave(d);
  });

  it("killed lying where the ground is higher: as high over it as on the flat", async () => {
    const d = await killed("sabu", "killed lying");
    s.go(d, DEAD, 20);
    const flat = handsOf(d)();
    const { x, z } = d.rig.root.position;
    s.go(d, { with: { ...DEAD.with, position: { x, y: 1.5, z } } }, 20);
    handsOf(d)().forEach((y, k) => expect(y - 1.5).toBeCloseTo(flat[k]!, 4));
    s.leave(d);
  });

  it("gone with its chunk or a load and back: the arms as they were, on the ground", async () => {
    const d = await killed("goro", "killed in a grab");
    s.go(d, DEAD, 60);
    const [arms, hands] = [armsOf(d.rig), handsOf(d)()];
    const { x, z } = d.rig.root.position;
    s.leave(d);
    s.stage.views.spawn(d.id, { kind: "npc", preset: "civilian", cast: "goro" } as never, { ...STAND, position: { x, y: 0, z }, ...DEAD.with });
    await s.stage.ready();
    const back = s.look(d);
    s.go(back, DEAD, 5);
    armsOf(back.rig).forEach((q, i) => q.forEach((v, k) => expect(v).toBeCloseTo(arms[i]![k]!, 5)));
    expect(Math.min(...hands)).toBeGreaterThan(-0.015);
    handsOf(back)().forEach((y, k) => expect(y).toBeCloseTo(hands[k]!, 3));
    s.leave(back);
  });

  it("killed lying, carried off and put down: on the ground again, on her shoulder as the carry has them", async () => {
    const d = await killed("goro", "killed lying");
    s.go(d, DEAD, 5);
    expect(await carriedAndPutDown(d)).toBeGreaterThan(0.3);
    const lies = handsOf(d)();
    s.leave(d);
    expect(Math.min(...lies)).toBeGreaterThan(-0.015);
    expect(Math.max(...lies)).toBeLessThan(0.025);
  });

  it("shot on its feet, carried off and put down: its arms are left as they are, the hand in the ground", async () => {
    const d = await shot("goro");
    await carriedAndPutDown(d);
    expect(handsOf(d)()[0]).toBeLessThan(-0.04);
    expect(turned(d)).toBe(false);
    s.leave(d);
  });
});
