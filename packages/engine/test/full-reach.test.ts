import type { EntityId } from "@seki/core";
import { afterEach, describe, expect, it } from "vitest";
import { FreeCamera, Vector3 } from "../src/babylon";
import { BASE_FOV } from "../src/camera/camera-rig";
import type { CharacterRig } from "../src/renderer/character-rig";
import type { CharacterDescriptor } from "../src/renderer/character-views";
import { fullShown } from "../src/renderer/clips/full-pose";
import { fullClears, fullShare } from "../src/renderer/clips/full-share";
import { MOST, REACH, mayFull, noFull, reachFull, reachOthers } from "../src/renderer/full-reach";
import { STAND, fingerStage } from "./finger-measure";
import { disposeModelScenes } from "./game-models";

/* Who shows every bone of its clips (G-2252): the followed figure always, grown ones near the camera, the nearest first. */

const figure = (): CharacterRig => ({ roll: null, swing: null, stagger: 0, knockout: 0 }) as unknown as CharacterRig;
const grown = (): CharacterRig => {
  const rig = figure();
  mayFull(rig, false);
  return rig;
};
const LONG = 10;
/** One figure walking so far off, for so long. */
const walks = (rig: CharacterRig, off: number, dt = LONG, speed = 1.4): number => (reachFull([{ rig, off, speed }], dt), fullShare(rig));

describe("how near", () => {
  it("nearer than 18 m it keeps every bone, past it they go", () => {
    expect(REACH).toBe(18);
    expect(walks(grown(), 17.9)).toBe(1);
    const far = grown();
    expect(walks(far, 18.1)).toBe(0);
    expect(far.full).toBe(false);
  });

  it("come nearer it has them again from 16.5 m on, not before: it does not flicker at the edge", () => {
    const rig = grown();
    walks(rig, 30);
    expect(walks(rig, 16.6)).toBe(0);
    expect(rig.full).toBe(false);
    expect(walks(rig, 16.4)).toBe(1);
    expect(rig.full).toBe(true);
    expect(walks(rig, 17.9)).toBe(1);
  });

  it("it goes over in 0.4 s either way, and its feet have as long again to let go", () => {
    const rig = grown();
    expect(walks(rig, 30, 0.1)).toBeCloseTo(0.75, 6);
    expect(walks(rig, 30, 0.2)).toBeCloseTo(0.25, 6);
    walks(rig, 30, 0.2);
    expect([fullShare(rig), rig.full]).toEqual([0, true]);
    walks(rig, 30, 0.29);
    expect(rig.full).toBe(true);
    walks(rig, 30, 0.02);
    expect(rig.full).toBe(false);
    // Back from nothing at once, whatever its feet had left to do.
    expect(walks(rig, 5, 0.1)).toBeCloseTo(0.25, 6);
  });

  it("in the middle of a roll, a blow, a fall or a knockout it stays as it is", () => {
    const busy: Partial<Record<keyof CharacterRig, unknown>>[] = [{ roll: 0.2 }, { swing: {} }, { knockedAt: 0 }, { stagger: 0.1 }, { knockout: 0.5 }];
    for (const what of busy) {
      const rig = Object.assign(grown(), what);
      reachFull([{ rig, off: 30, speed: 0 }], LONG);
      expect([rig.full, fullShare(rig)], JSON.stringify(what)).toEqual([true, 1]);
    }
    // Lying knocked out, or up again, it may go.
    for (const knockout of [0, 1]) expect(walks(Object.assign(grown(), { knockout }), 30)).toBe(0);
  });

  it("one without a model, or whose model is off again, is let be", () => {
    const [bare, off] = [figure(), grown()];
    noFull(off);
    for (const rig of [bare, off]) {
      reachFull([{ rig, off: 1, speed: 1 }], LONG);
      expect([rig.full, fullShare(rig), fullClears(rig)]).toEqual([undefined, 1, false]);
    }
  });

  it("the heroine's clips are her own: only the others keep clear of their bodies", () => {
    const hers = figure();
    mayFull(hers, true);
    expect([hers.full, fullClears(hers), fullClears(grown())]).toEqual([true, false, true]);
  });
});

describe("how many", () => {
  const crowd = (n: number, off: (i: number) => number, speed: (i: number) => number = () => 1.4) => Array.from({ length: n }, (_, i) => ({ rig: grown(), off: off(i), speed: speed(i) }));
  const shows = (all: readonly { rig: CharacterRig }[]): number[] => all.flatMap(({ rig }, i) => (fullShare(rig) === 1 ? [i] : []));

  it("the nearest of those who move, four at the most: with five the walks of a crowd cost over 1 ms a frame more", () => {
    expect(MOST).toBe(4);
    const all = crowd(MOST + 2, (i) => 12 - i);
    reachFull(all, LONG);
    expect(shows(all)).toEqual(Array.from({ length: MOST }, (_, i) => i + 2));
    const enough = crowd(MOST, (i) => 12 - i);
    reachFull(enough, LONG);
    expect(shows(enough)).toHaveLength(MOST);
  });

  it("one who stands takes no one's place: slower than 0.2 m/s", () => {
    const all = crowd(MOST + 1, (i) => 2 + i, (i) => (i === 0 ? 0.19 : 1.4));
    reachFull(all, LONG);
    expect(shows(all)).toHaveLength(MOST + 1);
    const slow = crowd(MOST + 1, (i) => 2 + i, (i) => (i === 0 ? 0.21 : 1.4));
    reachFull(slow, LONG);
    expect(shows(slow)).toHaveLength(MOST);
  });

  it("one who is knocked down keeps its place", () => {
    const all = crowd(MOST + 1, (i) => 2 + i);
    Object.assign(all[0]!.rig, { knockedAt: 0 });
    all[0]!.speed = 0;
    reachFull(all, LONG);
    // The one on the ground goes on as it was, and of the others there is room for one less.
    expect(fullShare(all[0]!.rig)).toBe(1);
    expect(shows(all.slice(1))).toHaveLength(MOST - 1);
  });

  it("the followed one is none of them", () => {
    const all = crowd(MOST + 1, (i) => 2 + i);
    const views = new Map(all.map(({ rig, off, speed }, i) => [i as EntityId, { rig: Object.assign(rig, { root: { position: new Vector3(off, 0, 0) } }), transform: { speed } }]));
    reachOthers(views, 0 as EntityId, Vector3.Zero(), null, LONG);
    expect(shows(all.slice(1))).toHaveLength(MOST);
  });

  it("who has them goes before another up to a metre nearer", () => {
    const all = crowd(MOST + 1, (i) => 2 + i);
    reachFull(all, LONG);
    const [last, out] = [all[MOST - 1]!, all[MOST]!];
    const stands = last.off;
    out.off = stands - 0.9;
    reachFull(all, LONG);
    expect([fullShare(last.rig), fullShare(out.rig)]).toEqual([1, 0]);
    out.off = stands - 1.1;
    reachFull(all, LONG);
    expect([fullShare(last.rig), fullShare(out.rig)]).toEqual([0, 1]);
  });
});

describe("in the picture of the game", () => {
  let stage: ReturnType<typeof fingerStage>;
  afterEach(() => {
    stage.scene.getEngine().dispose();
    disposeModelScenes();
  });
  const MEI = { kind: "npc", preset: "civilian", cast: "mei" } as CharacterDescriptor;
  const spawn = async (all: readonly CharacterDescriptor[], fullMotion = true): Promise<CharacterRig[]> => {
    stage = fingerStage(() => 99 as EntityId, undefined, 0, 16, fullMotion);
    all.forEach((view, i) => stage.views.spawn((i + 1) as EntityId, view, STAND));
    await stage.ready();
    return all.map((_, i) => stage.views.rigOf((i + 1) as EntityId)!);
  };
  /** All of them walk past, the camera so far behind. */
  const walk = (n: number, off: number, frames = 60): void => {
    stage.cam.set(0, 0, -off);
    for (let f = 0; f < frames; f++) {
      for (let i = 1; i <= n; i++) stage.views.move(i as EntityId, { ...STAND, speed: 1.4 });
      stage.views.update(1 / 30);
    }
  };

  it("a grown one near, not a child; none far off, and near again", async () => {
    const [mei, hina] = await spawn([MEI, { ...MEI, cast: "hina" } as CharacterDescriptor]);
    walk(2, 5);
    expect(Math.max(...fullShown(mei!)!.w)).toBeGreaterThan(0.9);
    expect([hina!.full, fullShown(hina!)]).toEqual([undefined, undefined]);
    walk(2, 20);
    expect([mei!.full, fullShown(mei!)]).toEqual([false, undefined]);
    walk(2, 5);
    expect(Math.max(...fullShown(mei!)!.w)).toBeGreaterThan(0.9);
    stage.views.despawn(1 as EntityId, false);
    expect(mei!.full).toBeUndefined();
  });

  it("aimed at, one is as near as it looks", async () => {
    const [mei] = await spawn([MEI]);
    const camera = new FreeCamera("eye", Vector3.Zero(), stage.scene);
    stage.scene.activeCamera = camera;
    camera.fov = BASE_FOV;
    walk(1, 30);
    expect(mei!.full).toBe(false);
    camera.fov = BASE_FOV / 2.5;
    walk(1, 30);
    expect(mei!.full).toBe(true);
  });

  it("nobody with `?ruch=dawny`, the heroine neither", async () => {
    const [mei, seki] = await spawn([MEI, { kind: "heroine" } as CharacterDescriptor], false);
    walk(2, 5);
    expect([mei!.full, seki!.full]).toEqual([undefined, undefined]);
  });
});
