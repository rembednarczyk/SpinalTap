import { describe, expect, it } from "vitest";
import { Vector3 } from "../src/babylon";
import { CharacterDeaths } from "../src/renderer/character-deaths";
import { animateRig, startDeath, startStagger, startSwing } from "../src/renderer/characters";
import { deathClipEnd, deathPosed, dieFromHere, noteHit, poseDeathFromClip } from "../src/renderer/clips/death-clips";
import { hipsAt } from "../src/renderer/clips/ground";
import { DT, type Figure, figure, jointsAtHome, went } from "./stance-rig";

/*
 * Killed as he reeled, crouched or struck, a man was stood up straight in a frame and fell from there: the head
 * went 37 cm, the hips 20 (G-2071). The fall goes on from the pose he was last shown in, his hips down only.
 */

const JUMP = 0.15;
const HITS = { front: [new Vector3(0, 1.2, 0.3), false], back: [new Vector3(0, 1.2, -0.3), false], head: [new Vector3(0, 1.6, 0.2), true] } as const;
type Hit = keyof typeof HITS;
const STATES = ["stands", "reels", "reels on", "crouched", "runs", "strikes"] as const;
type State = (typeof STATES)[number];
/** A gunner as `state` has him, about to be killed by `hit`. */
const about = (state: State, hit: Hit): Figure => {
  const f = figure("man", 0, "pistol", 1, state === "crouched" ? 1 : 0);
  if (state === "runs") for (let k = 0; k < 40; k++) f.frame(5);
  if (state === "strikes") startSwing(f.rig, 0, 0.45, 0.22, { own: false });
  if (state.startsWith("reels")) {
    startStagger(f.rig, 0.8);
    f.rig.flinch = 1;
  }
  const frames = { stands: 0, reels: 9, "reels on": 25, crouched: 0, runs: 0, strikes: 24 }[state];
  for (let k = 0; k < frames; k++) f.frame();
  const [at, head] = HITS[hit];
  noteHit(f.rig, at, head);
  return f;
};
const WAYS = {
  "gone with its view": (deaths: CharacterDeaths, f: Figure): void => deaths.fall(f.rig),
  "kept in it": (deaths: CharacterDeaths, f: Figure): void => deaths.keep(f.rig, false),
} as const;

describe("killed, he falls from the pose he was in (G-2071)", () => {
  it.each(Object.keys(WAYS) as (keyof typeof WAYS)[])("%s: nothing jumps and the hips never rise over where they were, whatever he did", (way) => {
    for (const state of STATES)
      for (const hit of Object.keys(HITS) as Hit[]) {
        const f = about(state, hit);
        const deaths = new CharacterDeaths(() => undefined);
        const hips = hipsAt(f.rig);
        WAYS[way](deaths, f);
        went(f, 24, () => deaths.update(DT), (k, w) => {
          const at = `${state}, hit ${hit}, frame ${k}`;
          expect(Math.max(w.head, w.arms, w.legs), at).toBeLessThan(JUMP);
          expect(hipsAt(f.rig), at).toBeLessThan(hips + 0.002);
        });
      }
  });

  /** The pose the fall itself has `t` seconds in, nothing of the one before it left. */
  const own = (state: State, hit: Hit, t: number): Vector3[] => {
    const f = about(state, hit);
    dieFromHere(f.rig);
    startDeath(f.rig);
    f.rig.dying = t;
    animateRig(f.rig, 0, 0);
    poseDeathFromClip(f.rig, 1);
    return jointsAtHome(f.rig);
  };

  it.each([["reels", "front"], ["stands", "front"], ["runs", "head"]] as const)("%s, hit %s: the pose before gives way in 0.2 s, fast at first", (state, hit) => {
    const f = about(state, hit);
    const deaths = new CharacterDeaths(() => undefined);
    deaths.fall(f.rig);
    // All but the knees and the ankles: he stands where he stood, the feet do not go over to the clip's (G-1153, `death-feet.test.ts`).
    const over = (joints: readonly Vector3[]): Vector3[] => joints.filter((_, i) => ![3, 4, 11, 12].includes(i));
    const off = (t: number): number => Math.max(...over(jointsAtHome(f.rig)).map((p, i) => Math.abs(p.z - over(own(state, hit, t))[i]!.z)));
    const far = off(0);
    const seen: number[] = [];
    for (let k = 1; k <= 14; k++) {
      deaths.update(DT);
      seen.push(off(k * DT) / far);
    }
    expect(far).toBeGreaterThan(0.1);
    expect(seen[5]!, seen.map((v) => v.toFixed(2)).join(" ")).toBeGreaterThan(0.1);
    expect(seen[5]!).toBeLessThan(0.45);
    expect(seen[12]!).toBeLessThan(0.03);
  });

  it("however far he has to go, it is gone in 0.4 s", () => {
    const f = about("stands", "front");
    f.rig.body.position.x += 6;
    const deaths = new CharacterDeaths(() => undefined);
    deaths.fall(f.rig);
    const aside: number[] = [];
    for (let k = 0; k < 26; k++) {
      deaths.update(DT);
      aside.push(f.rig.body.position.x);
    }
    expect(aside[19]).toBeGreaterThan(0.5);
    expect(aside[24]).toBeLessThan(0.3);
  });

  it("the lower he was, the later the clip begins: from the frame whose hips are half as far down again", () => {
    const end = (state: State): number => {
      const f = about(state, "front");
      dieFromHere(f.rig);
      startDeath(f.rig);
      return deathClipEnd(f.rig);
    };
    const whole = (() => {
      const f = about("runs", "front");
      startDeath(f.rig);
      return deathClipEnd(f.rig);
    })();
    // The hips of a crouch, 38 cm down, are 19 more in the clip 1.15 s in; from the crouch's own height 0.95.
    expect(whole - end("crouched")).toBeGreaterThan(1.1);
    expect(whole - end("crouched")).toBeLessThan(1.2);
    expect(end("runs")).toBe(whole);
  });

  it.each(["knockout", "carried"] as const)("%s, he has no pose to fall from: the whole clip is played", (down) => {
    const f = about("crouched", "front");
    f.rig[down] = 1;
    dieFromHere(f.rig);
    startDeath(f.rig);
    const whole = about("runs", "front");
    startDeath(whole.rig);
    expect(deathClipEnd(f.rig)).toBe(deathClipEnd(whole.rig));
  });

  it("a kept one lies still once the rest of the clip is over, no sooner", () => {
    const f = about("crouched", "front");
    const deaths = new CharacterDeaths(() => undefined);
    deaths.keep(f.rig, false);
    const end = deathClipEnd(f.rig);
    for (let t = 0; t < end - 0.05; t += DT) deaths.update(DT);
    expect(deathPosed(f.rig)).toBe(false);
    for (let k = 0; k < 5; k++) deaths.update(DT);
    expect(deathPosed(f.rig)).toBe(true);
  });
});
