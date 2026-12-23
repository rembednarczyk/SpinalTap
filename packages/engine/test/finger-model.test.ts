import type { Transform } from "@seki/core";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { CharacterDescriptor } from "../src/renderer/character-views";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { idleClipOf } from "../src/renderer/clips/body-pose";
import { GAME, STAND, bendName, bentOf, fingerStage, thumbsAside } from "./finger-measure";

/*
 * G-2017 (the user's note: “the model has its fingers straight all the time, they should be relaxed
 * and answer to what she does”): the importer read of a hand only the middle finger's knuckle, so
 * every model kept the bind pose's straight fingers whatever the clip did with them.
 */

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
  idleM: [[0.63, 0.63], [0.63, 0.63]],
  idleM3: [[0.47, 0.65], [0.44, 0.61]],
  idleM4: [[0.34, 0.38], [0.21, 0.38]],
  idleM5: [[0.55, 0.6], [0.51, 0.55]],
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

type Cast = Extract<CharacterDescriptor, { kind: "npc" }>["cast"];
const npc = (cast: Cast): CharacterDescriptor => ({ kind: "npc", preset: "civilian", cast });
const FIGURES = {
  "seki.vrm": { id: 1, url: "seki.vrm", who: { kind: "heroine" } },
  "a passer-by, civilian.vrm": { id: 2, url: "civilian.vrm", who: npc("mei") },
  "a child, civilian.vrm": { id: 3, url: "civilian.vrm", who: npc("nao") },
  "kaito.vrm": { id: 4, url: "kaito.vrm", who: npc("kaito") },
  "a ganger, ganger.vrm": { id: 5, url: "ganger.vrm", who: npc("daigo") },
} as const satisfies Record<string, { id: number; url: string; who: CharacterDescriptor }>;

/*
 * All of them on one stage, each file read once, in a hook of its own: read anew for each test they took 89 s of a
 * CI shard. No pools: the first passer-by would wait for every file in them.
 */
let stage: ReturnType<typeof fingerStage>;
let watched = 0;
beforeAll(() => {
  stage = fingerStage(() => watched, { ...GAME, pools: {} });
});
for (const { id, who } of Object.values(FIGURES))
  beforeAll(async () => {
    stage.views.spawn(id, who, STAND);
    // The heroine with nothing in her hands (the prologue).
    stage.views.rigOf(id)!.emptyHand = true;
    await stage.ready();
    expect(stage.views.modelCounts.dressed).toBe(id);
  });
afterAll(() => {
  stage.scene.dispose();
  vi.unstubAllGlobals();
});

/** Both hands' fingers without the thumbs' roots, which `ASIDE` measures. */
const fingersOf = <T>(both: readonly T[]): T[] => both.filter((_, i) => i % 6 > 0);
const NAMES = fingersOf(Array.from({ length: 12 }, (_, i) => bendName(i)));

const FPS = 30;
/** Plays `seconds` of figure `watched` going at `speed` and gives `see` each frame past the first second, which goes over from what it did before. */
const watch = (from: number, speed: number, seconds: number, see: (frame: number) => void): number => {
  let z = from;
  for (let f = 0; f < FPS * seconds; f++) {
    z += speed / FPS;
    const at: Transform = { ...STAND, position: { x: 0, y: 0, z }, speed };
    stage.views.move(watched, at);
    stage.views.update(1 / FPS);
    if (f >= FPS) see(f);
  }
  return z;
};

describe("the fingers of the models as in their clips (G-2017)", () => {
  it.each(["seki.vrm", "a passer-by, civilian.vrm", "a child, civilian.vrm"] as const)("%s: standing, walking and running each finger is bent as in the source, within 15 degrees", (name) => {
    const { id, url } = FIGURES[name];
    watched = id;
    const rig = stage.views.rigOf(id)!;
    let z = 0;
    for (const [leg, speed] of [["stand", 0], ["walk", 1.4], ["run", 4.4]] as const) {
      const source: Source = leg === "stand" ? SOURCE[idleClipOf(rig) === BODY_CLIPS.idle ? "idle" : "idleShift"] : SOURCE[leg];
      const sum = new Array<number>(10).fill(0);
      let n = 0;
      z = watch(z, speed, 3, (f) => {
        n++;
        fingersOf(bentOf(stage.scene, id, url)).forEach((deg, i) => {
          sum[i]! += deg;
          const what = `${leg}, ${NAMES[i]} at frame ${f}: ${deg.toFixed(0)} degrees`;
          expect(deg, what).toBeGreaterThan(source.lo[i]! - OFF);
          expect(deg, what).toBeLessThan(source.hi[i]! + OFF);
        });
      });
      if (leg !== "stand") sum.forEach((s, i) => expect(Math.abs(s / n - source.mean[i]!), `${leg}, ${NAMES[i]} on average ${(s / n).toFixed(0)}, in the source ${source.mean[i]}`).toBeLessThan(OFF));
    }
  });
  /* The first version bent the thumb's root as far as its two outer joints: a man's left thumb stood straight out of a closed hand (1.18 against 0.51), a talking one lay across the palm (0.05 against 0.57). */
  describe.each([
    { name: "seki.vrm", man: false },
    { name: "a passer-by, civilian.vrm", man: false },
    { name: "kaito.vrm", man: true },
    { name: "a ganger, ganger.vrm", man: true },
  ] as const)("$name: the thumb's tip is as far aside as in the source", ({ name, man }) => {
    const { id } = FIGURES[name];
    const see = (clip: keyof typeof ASIDE, what: string) => (f: number) => expectAside(thumbsAside(stage.scene, id), clip, `${what} at frame ${f}`);

    it("standing, walking and running", () => {
      watched = id;
      const rig = stage.views.rigOf(id)!;
      expect(rig.masculine ?? false).toBe(man);
      const idle = (Object.keys(ASIDE) as (keyof typeof ASIDE)[]).find((k) => k in BODY_CLIPS && BODY_CLIPS[k as keyof typeof BODY_CLIPS] === idleClipOf(rig));
      expect(idle, "the idle's thumbs are measured").toBeDefined();
      let z = watch(0, 0, 5, see(idle!, "standing"));
      z = watch(z, 1.4, 3, see(man ? "walkM" : "walk", "walking"));
      watch(z, 4.4, 3, see(man ? "runM" : "run", "running"));
    });

    it("in a talk", () => {
      watched = id;
      const z = watch(0, 0, 1.5, () => undefined);
      stage.acts.set(id, "talk");
      watch(z, 0, 14, see("talk", "talking"));
      stage.acts.forget(id);
    });
  });
});
