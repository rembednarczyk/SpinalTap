import { describe, expect, it } from "vitest";
import { type CharacterRig, startDeath, startStagger, startSwing } from "../src/renderer/characters";
import { DT, type Figure, type Held, figure, furthest, joints } from "./stance-rig";

/*
 * G-2052: a stagger ended the blow or the kick under way in one frame, and its whole clip went with it: a gunner's
 * hand jumped 63-84 cm, a kicking foot 1.4 m. The figure goes over from the pose it was in to the staggered one.
 */

/** The furthest a joint goes in a frame of 1/60 s (m). */
const JUMP = 0.15;
const BLOWS = {
  jab: (r: CharacterRig): void => startSwing(r, 0, 0.45, 0.22, { own: false }),
  hook: (r: CharacterRig): void => [0, 1, 0].forEach((strike) => startSwing(r, strike, 0.45, 0.22, { own: false })),
  kick: (r: CharacterRig): void => startSwing(r, 0, 0.45, 0.65, { move: "kick", own: false }),
  "her cross": (r: CharacterRig): void => startSwing(r, 2, 0.3, 0.4, { own: true }),
  "her heavy blow": (r: CharacterRig): void => startSwing(r, 0, 0.45, 0.65, { move: "heavy", own: true }),
} as const;
type Blow = keyof typeof BLOWS;

const play = (f: Figure, seconds: number): void => {
  for (let k = 0; k < Math.round(seconds / DT); k++) f.frame();
};
/** Hit unguarded as in the game: the stagger and the flinch at once. */
const hit = (r: CharacterRig, seconds: number): void => {
  startStagger(r, seconds);
  r.flinch = 1;
};
/** A figure in `blow` for `t` seconds, and its twin that stands without one as long. */
const inBlow = (who: "man" | "seki", held: Held, blow: Blow, t: number, crouch = 0): [Figure, Figure] => {
  const [f, twin] = [figure(who, 0, held, 1, crouch), figure(who, 0, held, 1, crouch)];
  BLOWS[blow](f.rig);
  play(f, t);
  play(twin, t);
  return [f, twin];
};
/** How far apart the two are at their furthest joint, frame by frame after both are hit. */
const apart = ([f, twin]: [Figure, Figure], frames: number, stagger = 0.45): number[] => {
  for (const g of [f, twin]) hit(g.rig, stagger);
  return Array.from({ length: frames }, () => {
    for (const g of [f, twin]) g.frame();
    return furthest(joints(f.rig), joints(twin.rig));
  });
};

const CASES = [
  ...(["pistol", "rifle", "fists", "baton"] as const).flatMap((held) => (["jab", "hook", "kick"] as const).flatMap((blow) => [0, 1].map((crouch) => ["man", held, blow, crouch] as const))),
  ...(["her cross", "her heavy blow", "kick"] as const).map((blow) => ["seki", "fists", blow, 0] as const),
];

describe("a blow cut short by a stagger (G-2052)", () => {
  it.each(CASES)("%s with %s, %s, crouched %s: no joint jumps, whenever the stagger comes", (who, held, blow, crouch) => {
    for (const [t, stagger] of [[0.05, 0.45], [0.15, 0.3], [0.3, 0.8], [0.45, 0.45], [0.55, 0.3]] as const) {
      const [f] = inBlow(who, held, blow, t, crouch);
      let last = joints(f.rig);
      hit(f.rig, stagger);
      for (let k = 0; k < 40; k++) {
        f.frame();
        const now = joints(f.rig);
        expect(furthest(now, last), `cut at ${t} s, frame ${k}`).toBeLessThan(JUMP);
        last = now;
      }
    }
  });

  it.each([["pistol", "jab", 0.2], ["fists", "hook", 0.12], ["pistol", "kick", 0.22], ["fists", "kick", 0.15]] as const)("%s, %s: it gives way over some 0.1 s, as long as the joints need, and is all gone after", (held, blow, gone) => {
    const way = apart(inBlow("man", held, blow, 0.4), 30);
    // Still well in it in the third frame.
    expect(way[2]).toBeGreaterThan(0.12);
    expect(way[Math.round(gone / DT)]).toBeLessThan(0.005);
    expect(Math.max(...way.slice(Math.round(gone / DT)))).toBeLessThan(0.005);
  });

  it("a blow that has hardly begun gives way in 0.1 s, not at a stroke", () => {
    const way = apart(inBlow("man", "pistol", "jab", 0.05), 12, 5);
    expect(way[2]! / way[0]!).toBeGreaterThan(0.3);
    expect(way[4]).toBeGreaterThan(0.01);
    expect(way[6]).toBeLessThan(0.005);
  });

  it("goes as fast whatever the frame rate and however the figure is thrown back", () => {
    const [f, twin] = inBlow("man", "fists", "kick", 0.4);
    for (const g of [f, twin]) hit(g.rig, 0.8);
    for (let k = 0; k < 16; k++)
      for (const g of [f, twin]) {
        g.rig.root.position.z -= 9 * DT;
        g.frame();
      }
    expect(furthest(joints(f.rig), joints(twin.rig))).toBeLessThan(0.005);
  });

  it("keeps the lower foot on the ground on the way, and the body where it stood", () => {
    for (const held of ["pistol", "fists"] as const)
      for (const blow of ["jab", "hook", "kick"] as const) {
        const pair = inBlow("man", held, blow, 0.4);
        const [f, twin] = pair;
        for (const g of pair) hit(g.rig, 0.8);
        for (let k = 0; k < 20; k++) {
          for (const g of pair) g.frame();
          expect(f.foot(), `${held} ${blow}, frame ${k}`).toBeGreaterThan(Math.min(0, twin.foot()) - 0.01);
          expect(f.foot(), `${held} ${blow}, frame ${k}`).toBeLessThan(Math.max(0, twin.foot()) + 0.02);
        }
        for (const g of pair) play(g, 1.5);
        expect(f.rig.body.position.x).toBeCloseTo(twin.rig.body.position.x, 6);
      }
  });

  it("a blow that ends by itself leaves nothing for a stagger that comes later", () => {
    const pair = inBlow("man", "pistol", "jab", 1.2);
    expect(Math.max(...apart(pair, 5))).toBeLessThan(0.005);
  });

  it("a swing that ends early but for a stagger (a grab, a ladder, a car) leaves nothing of it", () => {
    const [f, twin] = inBlow("man", "fists", "kick", 0.4);
    expect(furthest(joints(f.rig), joints(twin.rig))).toBeGreaterThan(0.3);
    f.rig.swing = null;
    for (let k = 0; k < 5; k++) {
      for (const g of [f, twin]) g.frame();
      expect(furthest(joints(f.rig), joints(twin.rig)), `frame ${k}`).toBeLessThan(0.005);
    }
  });

  it.each(["pistol", "rifle", "fists"] as const)("%s, badly hurt: no joint jumps either", (held) => {
    for (const blow of ["jab", "kick"] as const)
      for (const [t, stagger] of [[0.15, 0.3], [0.45, 0.8]] as const) {
        const f = figure("man", 2, held, 0.1);
        f.rig.hurt = 1;
        play(f, 1.5);
        BLOWS[blow](f.rig);
        play(f, t);
        let last = joints(f.rig);
        hit(f.rig, stagger);
        for (let k = 0; k < 30; k++) {
          f.frame();
          const now = joints(f.rig);
          expect(furthest(now, last), `${blow} cut at ${t} s, frame ${k}`).toBeLessThan(JUMP);
          last = now;
        }
      }
  });

  it("killed in it, the figure falls as one that threw no blow", () => {
    const [f, twin] = inBlow("man", "fists", "jab", 0.4);
    for (const g of [f, twin]) {
      hit(g.rig, 0.45);
      g.frame();
      startDeath(g.rig);
      g.frame();
    }
    for (const part of ["kneeL", "kneeR", "legL", "legR"] as const) expect(f.rig[part].rotation.x, part).toBeCloseTo(twin.rig[part].rotation.x, 6);
  });
});

describe("the stagger itself (G-2052)", () => {
  /** The furthest a joint goes frame by frame of a stagger of `seconds`. */
  const jumps = (held: Held, seconds: number): number[] => {
    const f = figure("man", 0, held, 1);
    hit(f.rig, seconds);
    let last = joints(f.rig);
    return Array.from({ length: 60 }, () => {
      f.frame();
      const now = joints(f.rig);
      const far = furthest(now, last);
      last = now;
      return far;
    });
  };

  it.each(["pistol", "rifle", "fists"] as const)("%s: a light blow's throws the arms out without a jump too", (held) => {
    for (const seconds of [0.3, 0.45, 0.8]) expect(Math.max(...jumps(held, seconds)), `${seconds} s`).toBeLessThan(JUMP);
  });

  it("is at its worst 0.14 s after a light blow and 15% into a long one", () => {
    const worst = (seconds: number): number => {
      const f = figure("man", 0, "pistol", 1);
      startStagger(f.rig, seconds);
      let [most, when] = [0, 0];
      for (let k = 1; k * DT < seconds; k++) {
        f.frame();
        if (-f.rig.body.rotation.x > most) [most, when] = [-f.rig.body.rotation.x, k * DT];
      }
      return when;
    };
    for (const [seconds, at] of [[0.3, 0.14], [0.45, 0.14], [1.6, 0.24], [0.16, 0.08]] as const) {
      expect(worst(seconds), `${seconds} s`).toBeGreaterThan(at - 1.2 * DT);
      expect(worst(seconds), `${seconds} s`).toBeLessThan(at + 1.2 * DT);
    }
  });
});
