import type { Transform } from "@seki/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CharacterDescriptor } from "../src/renderer/character-views";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { idleClipOf } from "../src/renderer/clips/body-pose";
import { FINGERS, STAND, bentOf, fingerStage } from "./finger-measure";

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

const FIGURES = [
  { name: "seki.vrm", url: "seki.vrm", who: { kind: "heroine" } as CharacterDescriptor },
  { name: "a passer-by, civilian.vrm", url: "civilian.vrm", who: { kind: "npc", preset: "civilian", cast: "mei" } as CharacterDescriptor },
  { name: "a child, civilian.vrm", url: "civilian.vrm", who: { kind: "npc", preset: "civilian", cast: "nao" } as CharacterDescriptor },
] as const;

describe("the fingers of the models as in their clips (G-2017)", () => {
  it.each(FIGURES)("$name: standing, walking and running each finger is bent as in the source, within 15 degrees", async ({ url, who }) => {
    const { scene, views, ready } = fingerStage(1);
    views.spawn(1, who, STAND);
    // The heroine with nothing in her hands (the prologue).
    views.rigOf(1)!.emptyHand = true;
    await ready();
    expect(views.modelCounts.dressed).toBe(1);
    const FPS = 30;
    let z = 0;
    for (const [leg, speed] of [["stand", 0], ["walk", 1.4], ["run", 4.4]] as const) {
      const source: Source = leg === "stand" ? SOURCE[idleClipOf(views.rigOf(1)!) === BODY_CLIPS.idle ? "idle" : "idleShift"] : SOURCE[leg];
      const sum = FINGERS.flatMap(() => [0, 0]);
      let n = 0;
      for (let f = 0; f < FPS * 3; f++) {
        z += speed / FPS;
        const at: Transform = { ...STAND, position: { x: 0, y: 0, z }, speed };
        views.move(1, at);
        views.update(1 / FPS);
        // A second to go over from the leg before.
        if (f < FPS) continue;
        n++;
        bentOf(scene, 1, url).forEach((deg, i) => {
          sum[i]! += deg;
          const what = `${leg}, ${i < 5 ? "left" : "right"} ${FINGERS[i % 5]} at frame ${f}: ${deg.toFixed(0)} degrees`;
          expect(deg, what).toBeGreaterThan(source.lo[i]! - OFF);
          expect(deg, what).toBeLessThan(source.hi[i]! + OFF);
        });
      }
      if (leg !== "stand") sum.forEach((s, i) => expect(Math.abs(s / n - source.mean[i]!), `${leg}, ${i < 5 ? "left" : "right"} ${FINGERS[i % 5]} on average ${(s / n).toFixed(0)}, in the source ${source.mean[i]}`).toBeLessThan(OFF));
    }
    scene.dispose();
  });
});
