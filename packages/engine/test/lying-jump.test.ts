import { MELEE_KNOCKDOWN, type Transform } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import type { Vector3 } from "../src/babylon";
import { startStagger } from "../src/renderer/characters";
import { armScene, worldOf } from "./arm-scene";

/*
 * The hips of a figure on the ground and getting up off it, frame by frame, when what it does there is cut short: woken,
 * killed, knocked down again. They went up to 1.3 m in one of them (G-2236, G-2237).
 */

const s = armScene();
beforeAll(s.warm, 20_000);

type Dressed = Awaited<ReturnType<typeof s.dressed>>;
/** Women and men, a broad one, a Hebi and two of the corporation. */
const CAST = ["seki", "hana", "ume", "goro", "tomo", "ganger", "fixer", "kurosawa"] as const;

/** Where the hips of the model itself are. */
const hips = (d: Dressed): Vector3 => worldOf(d.legs[0]![0]!).add(worldOf(d.legs[1]![0]!)).scaleInPlace(0.5);
const OUT = { with: { unconscious: true } } as const;
const DEAD = { with: { unconscious: true, dead: true } as Partial<Transform> } as const;

/** The most the hips went in a frame of the next `seconds`, any way and to the side (m), and where they were at the end. */
const most = (d: Dressed, doing: Parameters<typeof s.go>[1], seconds: number): { any: number; side: number; end: Vector3 } => {
  let [any, side, was] = [0, 0, hips(d)];
  for (let i = 0; i < Math.round(seconds * 30); i++) {
    s.go(d, doing, 1);
    const now = hips(d);
    any = Math.max(any, now.subtract(was).length());
    side = Math.max(side, Math.abs(now.x - was.x));
    was = now;
  }
  return { any, side, end: was };
};
const figure = async (cast: string): Promise<Dressed> => {
  const d = await s.dressed(cast);
  s.go(d, {}, 10);
  return d;
};
const down = (d: Dressed, seconds: number): void => {
  startStagger(d.rig, MELEE_KNOCKDOWN);
  s.go(d, {}, Math.round(seconds * 30));
};

describe("knocked out while down and woken (G-2236)", () => {
  it.each(CAST)("%s gets up over where it stands, not a metre to the side and back", async (cast) => {
    const d = await figure(cast);
    const stood = hips(d);
    down(d, 1.5);
    s.go(d, OUT, 45);
    const { side, end } = most(d, {}, 3.5);
    s.leave(d);
    expect(side, "to the side in a frame").toBeLessThan(0.06);
    expect(Math.abs(end.x - stood.x), "from where it stood").toBeLessThan(0.15);
  });
});
