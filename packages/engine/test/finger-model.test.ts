import type { Transform } from "@seki/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CharacterDescriptor } from "../src/renderer/character-views";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { idleClipOf } from "../src/renderer/clips/body-pose";
import { STAND, bendName, bentOf, fingerStage, thumbsAside } from "./finger-measure";

/*
 * G-2017 (the user's note: “the model has its fingers straight all the time, they should be relaxed
 * and answer to what she does”): the importer read of a hand only the middle finger's knuckle, so
 * every model kept the bind pose's straight fingers whatever the clip did with them.
 */

afterEach(() => vi.unstubAllGlobals());

/**
 * Degrees the fingers are bent in the source files (thumb to little finger, left then right hand),
 * measured apart from the importer with three.js at twelve moments of each FBX: the least, the most, the mean.
 */
type Source = { readonly lo: readonly number[]; readonly hi: readonly number[]; readonly mean: readonly number[] };
const SOURCE = {
  idle: {
    lo: [32, 39, 62, 79, 96, 32, 43, 66, 77, 97],
    hi: [47, 45, 68, 101, 118, 46, 48, 72, 99, 118],
    mean: [37, 42, 65, 87, 103, 36, 46, 69, 85, 104],
  },
  idleShift: {
    lo: [47, 32, 51, 53, 57, 53, 31, 47, 58, 59],
    hi: [48, 42, 60, 68, 73, 57, 39, 53, 62, 66],
    mean: [47, 35, 53, 58, 62, 55, 34, 50, 60, 62],
  },
  walk: {
    lo: [18, 11, 55, 60, 64, 25, 44, 81, 77, 134],
    hi: [41, 32, 61, 66, 69, 33, 66, 106, 95, 146],
    mean: [31, 22, 58, 63, 67, 29, 55, 93, 84, 139],
  },
  run: {
    lo: [17, 127, 142, 146, 153, 37, 156, 169, 194, 202],
    hi: [35, 209, 205, 219, 226, 37, 171, 199, 209, 222],
    mean: [26, 170, 177, 184, 191, 38, 162, 179, 200, 210],
  },
} as const satisfies Record<string, Source>;
/** Most degrees a finger may be off its source. */
const OFF = 15;

/**
 * How far to its side of the hand's middle line the thumb's tip is in the source files (over the wrist to
 * the middle knuckle; left hand, right hand), measured apart from the importer over every frame of each FBX.
 */
type Aside = readonly [lo: number, hi: number];
const ASIDE = {
  idle: [[0.18, 0.39], [0.18, 0.4]],
  idleShift: [[0.35, 0.48], [0.39, 0.47]],
  idleM: [[0.4, 0.63], [0.37, 0.65]],
  idleM3: [[0.47, 0.65], [0.44, 0.61]],
  idleM4: [[0.89, 0.9], [0.82, 0.87]],
  idleM5: [[0.66, 0.75], [0.74, 0.82]],
  walk: [[0.41, 0.47], [0.5, 0.74]],
  walkM: [[0.6, 0.6], [0.53, 0.67]],
  run: [[0.53, 0.75], [0.41, 0.65]],
  runM: [[0.75, 0.75], [0.55, 0.66]],
  // All of a talk's gestures.
  talk: [[0.37, 0.8], [0.37, 1]],
} as const satisfies Record<string, readonly [Aside, Aside]>;
/** Most a thumb's tip may be off its source: a thumb's breadth. */
const ASIDE_OFF = 0.15;
const expectAside = (now: readonly [number, number], clip: keyof typeof ASIDE, what: string): void =>
  now.forEach((v, side) => {
    const [lo, hi] = ASIDE[clip][side]!;
    const which = `${what} (${clip}), the ${side ? "right" : "left"} thumb's tip ${v.toFixed(2)} aside`;
    expect(v, which).toBeGreaterThan(lo - ASIDE_OFF);
    expect(v, which).toBeLessThan(hi + ASIDE_OFF);
  });

const FIGURES = [
  { name: "seki.vrm", url: "seki.vrm", who: { kind: "heroine" } as CharacterDescriptor },
  { name: "a passer-by, civilian.vrm", url: "civilian.vrm", who: { kind: "npc", preset: "civilian", cast: "mei" } as CharacterDescriptor },
  { name: "a child, civilian.vrm", url: "civilian.vrm", who: { kind: "npc", preset: "civilian", cast: "nao" } as CharacterDescriptor },
] as const;

/** Both hands' fingers without the thumbs' roots, which `ASIDE` measures. */
const fingersOf = <T>(both: readonly T[]): T[] => both.filter((_, i) => i % 6 > 0);
const NAMES = fingersOf(Array.from({ length: 12 }, (_, i) => bendName(i)));

const FPS = 30;
/** Plays `seconds` of figure 1 going at `speed` and gives `see` each frame past the first second, which goes over from what it did before. */
const watch = (views: ReturnType<typeof fingerStage>["views"], from: number, speed: number, seconds: number, see: (frame: number) => void): number => {
  let z = from;
  for (let f = 0; f < FPS * seconds; f++) {
    z += speed / FPS;
    const at: Transform = { ...STAND, position: { x: 0, y: 0, z }, speed };
    views.move(1, at);
    views.update(1 / FPS);
    if (f >= FPS) see(f);
  }
  return z;
};

describe("the fingers of the models as in their clips (G-2017)", () => {
  it.each(FIGURES)("$name: standing, walking and running each finger is bent as in the source, within 15 degrees", async ({ url, who }) => {
    const { scene, views, ready } = fingerStage(1);
    views.spawn(1, who, STAND);
    // The heroine with nothing in her hands (the prologue).
    views.rigOf(1)!.emptyHand = true;
    await ready();
    expect(views.modelCounts.dressed).toBe(1);
    let z = 0;
    for (const [leg, speed] of [["stand", 0], ["walk", 1.4], ["run", 4.4]] as const) {
      const source: Source = leg === "stand" ? SOURCE[idleClipOf(views.rigOf(1)!) === BODY_CLIPS.idle ? "idle" : "idleShift"] : SOURCE[leg];
      const sum = new Array<number>(10).fill(0);
      let n = 0;
      z = watch(views, z, speed, 3, (f) => {
        n++;
        fingersOf(bentOf(scene, 1, url)).forEach((deg, i) => {
          sum[i]! += deg;
          const what = `${leg}, ${NAMES[i]} at frame ${f}: ${deg.toFixed(0)} degrees`;
          expect(deg, what).toBeGreaterThan(source.lo[i]! - OFF);
          expect(deg, what).toBeLessThan(source.hi[i]! + OFF);
        });
      });
      if (leg !== "stand") sum.forEach((s, i) => expect(Math.abs(s / n - source.mean[i]!), `${leg}, ${NAMES[i]} on average ${(s / n).toFixed(0)}, in the source ${source.mean[i]}`).toBeLessThan(OFF));
    }
    scene.dispose();
  });
  /* The first version bent the thumb's root as far as its two outer joints: a man's left thumb stood straight out of a closed hand (1.18 against 0.51), a talking one lay across the palm (0.05 against 0.57). */
  describe.each([
    { name: "seki.vrm", who: { kind: "heroine" } as CharacterDescriptor, man: false },
    { name: "a passer-by, civilian.vrm", who: { kind: "npc", preset: "civilian", cast: "mei" } as CharacterDescriptor, man: false },
    { name: "kaito.vrm", who: { kind: "npc", preset: "civilian", cast: "kaito" } as CharacterDescriptor, man: true },
    { name: "a ganger, ganger.vrm", who: { kind: "npc", preset: "civilian", cast: "daigo" } as CharacterDescriptor, man: true },
  ])("$name: the thumb's tip is as far aside as in the source", ({ who, man }) => {
    const stage = async () => {
      const { scene, acts, views, ready } = fingerStage(1);
      views.spawn(1, who, STAND);
      const rig = views.rigOf(1)!;
      rig.emptyHand = true;
      await ready();
      expect(views.modelCounts.dressed).toBe(1);
      const see = (clip: keyof typeof ASIDE, what: string) => (f: number) => expectAside(thumbsAside(scene, 1), clip, `${what} at frame ${f}`);
      return { scene, acts, views, rig, see };
    };

    it("standing, walking and running", async () => {
      const { scene, views, rig, see } = await stage();
      expect(rig.masculine ?? false).toBe(man);
      const idle = (Object.keys(ASIDE) as (keyof typeof ASIDE)[]).find((k) => k in BODY_CLIPS && BODY_CLIPS[k as keyof typeof BODY_CLIPS] === idleClipOf(rig));
      expect(idle, "the idle's thumbs are measured").toBeDefined();
      let z = watch(views, 0, 0, 5, see(idle!, "standing"));
      z = watch(views, z, 1.4, 3, see(man ? "walkM" : "walk", "walking"));
      watch(views, z, 4.4, 3, see(man ? "runM" : "run", "running"));
      scene.dispose();
    });

    it("in a talk", async () => {
      const { scene, acts, views, see } = await stage();
      const z = watch(views, 0, 0, 1.5, () => undefined);
      acts.set(1, "talk");
      watch(views, z, 0, 14, see("talk", "talking"));
      scene.dispose();
    });
  });
});
