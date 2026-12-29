import { describe, expect, it } from "vitest";
import { Vector3 } from "../src/babylon";
import { buildCivilian, buildGanger, buildHeroine } from "../src/renderer/character-builds";
import { startStagger } from "../src/renderer/characters";
import { hipsAt } from "../src/renderer/clips/ground";
import type { CharacterModelSpec } from "../src/renderer/model-library";
import { type Build, GAME, dressed } from "./boots-cast";
import { DT, type Held, furthest, joints } from "./stance-rig";

/*
 * G-2061: the dressed models' feet were stiff on their shins and stood by the rig's own box shoes, so
 * the boots of nearly everybody who stood, aimed or kept his fists up were 2-13 cm in the floor. Told
 * on the skinned mesh of every file the game puts on: the lower boot is on the floor.
 */

const FILES = new Map<string, CharacterModelSpec>();
for (const spec of [GAME.heroine!, GAME.fixer!, GAME.ganger!, GAME.civilian!, ...Object.values(GAME.cast!), ...Object.values(GAME.pools!).flat()]) FILES.set(`${spec.url} ${spec.scale ?? 1}`, spec);
/** The number of each figure's pairs of holds and idles: its own, so a file more in the game deals no one else other ones. */
const PAIRS: Readonly<Record<string, number>> = {
  "seki.vrm 1.04": 0, "kaito.vrm 1.03": 1, "ganger.vrm 1.07": 2, "civilian.vrm 0.97": 3, "kurosawa.vrm 1.05": 4, "ganger.vrm 1.06": 5, "base-female.vrm 0.86": 6, "mori.vrm 1": 7, "ganger.vrm 1.03": 8, "kaito.vrm 1": 9,
  "civilian.vrm 0.98": 10, "ganger.vrm 1.05": 11, "ganger.vrm 1": 12, "kaito.vrm 0.95": 13, "base-female.vrm 0.93": 14, "ganger.vrm 0.96": 15, "civilian.vrm 0.74": 16, "kaito.vrm 1.02": 17, "ganger.vrm 1.02": 18, "kaito.vrm 0.93": 19,
  "base-female.vrm 0.9": 20, "ganger.vrm 1.04": 21, "base-female.vrm 0.87": 22, "civilian.vrm 0.76": 23, "base-female.vrm 0.97": 24, "mori.vrm 0.98": 25, "kaito.vrm 1.01": 26, "ripperdoc.vrm 1": 27,
};
const CAST = [...FILES].map(([name, spec]) => [name, spec, PAIRS[name]!] as const);
const male = (url: string): boolean => !/base-female|civilian|mori|seki/.test(url);
const buildOf = (url: string): Build => (/seki/.test(url) ? buildHeroine : male(url) ? buildGanger : buildCivilian) as Build;
const HOLDS: readonly (readonly [Held, number])[] = [["nothing", 0], ["pistol", 0], ["rifle", 1], ["pistol", 1], ["rifle", 0], ["fists", 0]];

describe("the boots on the ground (G-2061)", () => {
  it("has a number for every figure of the game, one each", () => {
    expect(Object.keys(PAIRS).sort()).toEqual([...FILES.keys()].sort());
    expect(new Set(Object.values(PAIRS)).size).toBe(FILES.size);
  });

  it.each(CAST)("%s stands on them in every idle, whatever it holds, aiming or not", async (_, spec, n) => {
    // Six holds and up to five idles: each file has its own pairs of them.
    for (let idle = 0; idle < (male(spec.url) ? 5 : 2); idle++) {
      const [held, aim] = HOLDS[(n + idle) % HOLDS.length]!;
      const d = await dressed(spec, buildOf(spec.url), idle, held);
      for (let t = 0; t < 1; t += DT) d.frame(0, 0, aim);
      for (let i = 0; i < 12; i++) {
        for (let q = 0; q < 12; q++) d.frame(0, 0, aim);
        const low = Math.min(...d.boots());
        expect(low, `idle ${idle}, ${held}, aim ${aim}`).toBeGreaterThan(-0.01);
        expect(low, `idle ${idle}, ${held}, aim ${aim}`).toBeLessThan(0.005);
      }
    }
  });

  it.each(CAST)("%s stands on them with a baton and a blade, on guard, drawing it and putting it away (G-2056)", async (_, spec, n) => {
    const d = await dressed(spec, buildOf(spec.url), n % (male(spec.url) ? 5 : 2), "baton");
    d.rig.blade = n % 2 === 1;
    for (let t = 0; t < 0.5; t += DT) d.frame();
    d.rig.snapDraw = false;
    let was = hipsAt(d.rig);
    // Drawn, on guard, put away and drawn again, half a second each.
    for (let k = 0; k < 120; k++) {
      d.rig.guard += ((k >= 30 && k < 60 ? 1 : 0) - d.rig.guard) * 0.2;
      d.rig.drawTarget = k < 60 || k >= 90;
      d.frame();
      const y = hipsAt(d.rig);
      // Three centimetres in a thirtieth of a second, the guard aside.
      if (k >= 75) expect(Math.abs(y - was), `frame ${k}: the hips go up or down`).toBeLessThan(0.015);
      was = y;
      if (k % 3) continue;
      const low = Math.min(...d.boots());
      expect(low, `frame ${k}`).toBeGreaterThan(-0.01);
      expect(low, `frame ${k}`).toBeLessThan(0.01);
    }
  });

  it.each(CAST)("%s kneels with the boot behind up on its toes, not folded under the shin at the ankle", async (_, spec, n) => {
    const [held, aim] = HOLDS[n % HOLDS.length]!;
    const d = await dressed(spec, buildOf(spec.url), n % (male(spec.url) ? 5 : 2), held);
    for (let t = 0; t < 0.5; t += DT) d.frame(0, 0, aim);
    const seen = { low: Infinity, high: -Infinity, bent: 0, struck: 0 };
    for (let k = 0; k < 150; k++) {
      // Down on the knee by 1.3 s, then hit and staggered on it.
      if (k === 105) {
        startStagger(d.rig, 0.45);
        d.rig.flinch = 1;
      }
      d.frame(0, Math.min(1, (k * DT) / 0.22), aim);
      if (k < 85 || k % 4) continue;
      const boots = d.boots();
      seen.low = Math.min(seen.low, ...boots);
      if (k < 105) [seen.high, seen.bent] = [Math.max(seen.high, ...boots), Math.max(seen.bent, d.bent()[1])];
      else seen.struck = Math.max(seen.struck, d.bent()[1]);
    }
    expect(seen.low).toBeGreaterThan(-0.01);
    expect(seen.high).toBeLessThan(0.015);
    expect(seen.bent).toBeLessThan(10);
    expect(seen.struck).toBeLessThan(25);
  });

  /** How far each boot's toes are down from its heel, degrees: the ankle over the ball, against the boot flat on the ground. */
  const steps = async (url: string, spec: CharacterModelSpec, speed: number) => {
    const d = await dressed(spec, buildOf(url), 0, "nothing");
    const feet = [["L_Foot", "L_ToeBase"], ["R_Foot", "R_ToeBase"]].map((s) => s.map((b) => d.bone(b)));
    const down = (): number[] => feet.map(([ankle, ball]) => {
      const v = ankle!.getAbsolutePosition().subtract(ball!.getAbsolutePosition());
      return (Math.atan2(v.y, Math.hypot(v.x, v.z)) * 180) / Math.PI;
    });
    const out: { low: number; down: number }[] = [];
    let [was, jump] = [joints(d.rig), 0];
    for (let t = 0; t < 4.5; t += DT) {
      const v = speed * Math.min(1, Math.max(0, Math.min(t - 1, 3.7 - t) / 0.4));
      d.rig.root.position.addInPlace(new Vector3(0, 0, v * DT));
      d.frame(v, 0, 0);
      const at = joints(d.rig).map((p) => p.subtract(d.rig.root.position));
      if (t > 0.5) jump = Math.max(jump, furthest(at, was));
      was = at;
      if (t < 1.5 || t > 3.5) continue;
      const boots = d.boots();
      const lower = boots[0] < boots[1] ? 0 : 1;
      out.push({ low: boots[lower], down: down()[lower]! });
    }
    return { out, jump, flat: d.flat };
  };
  it.each([["seki.vrm", 1.4], ["ganger.vrm", 1.4], ["kaito.vrm", 3.4], ["civilian.vrm", 1.4]] as const)("%s walking at %s m/s comes down on the heel and leaves on the toes, never in the ground, and starts and stops with no jump", async (url, speed) => {
    const { out, jump, flat } = await steps(url, CAST.find(([, s]) => s.url === url)![1], speed);
    expect(Math.min(...out.map((s) => s.low))).toBeGreaterThan(-0.01);
    expect(jump).toBeLessThan(0.15);
    const down = out.map((s) => s.down - flat);
    expect(Math.min(...down)).toBeLessThan(-6);
    expect(Math.max(...down)).toBeGreaterThan(35);
  });
});
