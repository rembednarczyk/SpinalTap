import { MELEE_KNOCKDOWN, type Transform } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import type { Vector3 } from "../src/babylon";
import { startStagger } from "../src/renderer/characters";
import { armScene, worldOf } from "./arm-scene";
import { lowest } from "./skin-low";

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

/** What cuts it short, and how it goes on: how long, and that the hips are down at the end or up where they were. */
const CUTS: readonly (readonly [string, (d: Dressed) => void, Parameters<typeof s.go>[1], number])[] = [
  ...[0.4, 0.8, 1.3, 1.8, 2.6].map((t) => [`killed ${t} s into getting up off its chest`, (d: Dressed) => (s.go(d, OUT, 45), s.go(d, {}, Math.round(t * 30))), DEAD, 1.2] as const),
  ...[0.4, 1.2].map((t) => [`killed ${t} s into getting up, knocked out on its back`, (d: Dressed) => (down(d, 1.5), s.go(d, OUT, 45), s.go(d, {}, Math.round(t * 30))), DEAD, 1.2] as const),
  ["killed 3.5 s into the knockdown, half up", (d) => down(d, 3.5), DEAD, 1.2],
  ["killed 0.07 s into the second knockdown", (d) => (down(d, 2), down(d, 0.07)), DEAD, 1.2],
  ...[1.5, 2.5, 3.3, 3.75].map((t) => [`knocked down again ${t} s into it`, (d: Dressed) => (down(d, t), startStagger(d.rig, MELEE_KNOCKDOWN)), {}, MELEE_KNOCKDOWN + 0.5] as const),
];

describe("cut short on the ground or on the way up, it goes on from there (G-2237)", () => {
  it.each(CUTS.flatMap(([what, to, doing, seconds]) => CAST.map((cast) => [cast, what, to, doing, seconds] as const)))("%s, %s", async (cast, _, to, doing, seconds) => {
    const d = await figure(cast);
    const stood = hips(d).y;
    to(d);
    const { any, end } = most(d, doing, seconds);
    s.leave(d);
    expect(any, "in a frame").toBeLessThan(0.1);
    if (doing === DEAD) expect(end.y, "lying").toBeLessThan(0.2);
    else expect(Math.abs(end.y - stood), "on its feet").toBeLessThan(0.1);
  });
});

describe("knocked out again on the way up and woken before it lies, it gets up on from there (G-2237)", () => {
  const AGAIN = [[0.8, 0.3], [1, 0.1], [1, 0.6], [1.3, 0.9], [1.8, 0.9]] as const;
  it.each(CAST.flatMap((cast) => AGAIN.map(([up, out]) => [cast, up, out] as const)))("%s, %s s into getting up, for %s s", async (cast, up, out) => {
    const d = await figure(cast);
    const stood = hips(d).y;
    s.go(d, OUT, 45);
    s.go(d, {}, Math.round(up * 30));
    const falls = most(d, OUT, out);
    const { any, end } = most(d, {}, 3.5);
    s.leave(d);
    // The hips went 33 to 70 cm in the frame it was woken in.
    expect(Math.max(falls.any, any), "in a frame").toBeLessThan(0.075);
    expect(Math.abs(end.y - stood), "on its feet").toBeLessThan(0.1);
  });

  it("0.6 s on it is as far up as if never knocked out again, and 0.4 s on not yet", async () => {
    /** How high the hips are 1.4 s and 1.6 s into getting up off the chest, knocked out for `out` frames 1 s into it. */
    const rise = async (out: number): Promise<number[]> => {
      const d = await figure("seki");
      s.go(d, OUT, 45);
      s.go(d, {}, 30);
      s.go(d, OUT, out);
      const ys = [12, 6].map((n) => (s.go(d, {}, n), hips(d).y));
      s.leave(d);
      return ys;
    };
    const [whole, cut] = [await rise(0), await rise(12)];
    expect(cut[0]! - whole[0]!).toBeGreaterThan(0.01);
    expect(cut[1]!).toBeCloseTo(whole[1]!, 3);
  });
});

describe("cut short, it goes no deeper into the ground than it did (G-2237)", () => {
  it.each((["seki", "ganger", "fixer"] as const).flatMap((cast) => [1.3, 1.8, 2.6].map((t) => [cast, t] as const)))("%s, killed %s s into getting up, slumps on its boots, not 10 to 18 cm under them", async (cast, t) => {
    const d = await figure(cast);
    s.go(d, OUT, 45);
    s.go(d, {}, Math.round(t * 30));
    let low = Infinity;
    for (let i = 0; i < 36; i += 3) {
      s.go(d, DEAD, 3);
      low = Math.min(low, lowest(d).rest);
    }
    s.leave(d);
    expect(low).toBeGreaterThan(-0.045);
  });
});

describe("knocked down again when it is back on its feet (G-2237)", () => {
  /** How high the hips are in every frame of the next second. */
  const fall = async (before: (d: Dressed) => void): Promise<number[]> => {
    const d = await figure("seki");
    before(d);
    startStagger(d.rig, MELEE_KNOCKDOWN);
    const ys = Array.from({ length: 30 }, () => (s.go(d, {}, 1), hips(d).y));
    s.leave(d);
    return ys;
  };
  it.each([
    ["3.9 s into the first one, as the first time", (d: Dressed) => down(d, 3.9), true],
    ["3.87 s into the first one, its hips 6 cm down yet, as the first time", (d: Dressed) => down(d, 3.87), true],
    ["3.75 s into the first one, from where it is", (d: Dressed) => down(d, 3.75), false],
    ["knocked out in the first one, woken and up again, as the first time", (d: Dressed) => (down(d, 1.5), s.go(d, OUT, 40), s.go(d, {}, 45)), true],
  ] as const)("%s", async (_, before, same) => {
    const [first, again] = [await fall((d) => s.go(d, {}, 15)), await fall(before)];
    // From a quarter of a second on: the fade in is over.
    const off = Math.max(...first.slice(8).map((y, i) => Math.abs(y - again[i + 8]!)));
    if (same) expect(off).toBeLessThan(0.02);
    else expect(off).toBeGreaterThan(0.05);
  });
});
