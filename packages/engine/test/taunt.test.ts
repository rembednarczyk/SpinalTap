import { describe, expect, it } from "vitest";
import { TAUNT_TIME } from "@seki/core";
import { type CharacterRig, startDeath, startStagger, startSwing } from "../src/renderer/characters";
import { startTaunt, taunting } from "../src/renderer/clips/taunt-clip";
import { DT, type Figure, type Held, at, facing, figure, furthest, joints } from "./stance-rig";

/*
 * The thug's challenge on screen (ADR-0125 4b2b2): his fists dropped and up again over his fight
 * stance, his feet on the ground, and no joint jumping when it ends or something breaks it off.
 */

/** The furthest a joint goes in a frame of 1/60 s, and how far the lower foot may be off the ground (m). */
const JUMP = 0.15;
const OFF = 0.015;

const play = (f: Figure, seconds: number, speed = 0): void => {
  for (let k = 0; k < Math.round(seconds / DT); k++) f.frame(speed);
};
const thug = (held: Held = "fists", idle = 0): Figure => figure("man", idle, held, 1);
/** How high the lead fist is (m): up in the guard, dropped in the challenge. */
const lead = ({ rig }: Figure): number => at(rig, rig.wristL).y;
/** One frame after another till `seconds` have gone: the joints' furthest step, and the lower foot's height once `settled` (s). */
const watch = (f: Figure, seconds: number, speed = 0, settled = 0): void => {
  let last = joints(f.rig);
  for (let k = 1; k <= Math.round(seconds / DT); k++) {
    f.frame(speed);
    const now = joints(f.rig);
    expect(furthest(now, last), `frame ${k}`).toBeLessThan(JUMP);
    last = now;
    if (speed > 0) continue;
    expect(f.foot(), `frame ${k}`).toBeGreaterThan(-0.002);
    if (k * DT > settled) expect(f.foot(), `frame ${k}`).toBeLessThan(OFF);
  }
};
/** How far it is from a twin that never taunted. */
const apart = (f: Figure, twin: Figure): number => furthest(joints(f.rig), joints(twin.rig));

describe("the thug's challenge on screen (ADR-0125 4b2b2)", () => {
  it.each([0, 1, 2, 3, 4])("in men's idle %s: the lead fist drops and comes back, the feet on the ground, no jump", (idle) => {
    const [f, twin] = [thug("fists", idle), thug("fists", idle)];
    startTaunt(f.rig, TAUNT_TIME);
    watch(f, TAUNT_TIME / 2);
    play(twin, TAUNT_TIME / 2);
    expect(lead(twin) - lead(f)).toBeGreaterThan(0.12);
    watch(f, TAUNT_TIME / 2 + 0.5);
    play(twin, TAUNT_TIME / 2 + 0.5);
    expect(apart(f, twin)).toBeLessThan(0.005);
  });

  it("comes in over 0.2 s", () => {
    const [f, twin] = [thug(), thug()];
    startTaunt(f.rig, TAUNT_TIME);
    const way = Array.from({ length: 18 }, () => {
      for (const g of [f, twin]) g.frame();
      return apart(f, twin);
    });
    expect(way[6]! / way[17]!).toBeGreaterThan(0.3);
    expect(way[6]! / way[17]!).toBeLessThan(0.75);
    expect(way[12]! / way[17]!).toBeGreaterThan(0.85);
  });

  it.each([[0.15, true], [0.3, false]] as const)("a flinch of %s leaves it: %s", (flinch, goesOn) => {
    const [f, twin] = [thug(), thug()];
    startTaunt(f.rig, TAUNT_TIME);
    for (const g of [f, twin]) {
      play(g, 0.5);
      g.rig.flinch += flinch;
      play(g, 0.4);
    }
    if (goesOn) expect(apart(f, twin)).toBeGreaterThan(0.1);
    else expect(apart(f, twin)).toBeLessThan(0.005);
  });

  it("looks at her through it", () => {
    const f = thug();
    startTaunt(f.rig, TAUNT_TIME);
    for (let k = 0; k < Math.round(TAUNT_TIME / DT); k++) {
      f.frame();
      expect(Math.abs(facing(f.rig, f.rig.head)), `frame ${k}`).toBeLessThan(40);
    }
  });

  const BREAKS: Record<string, (r: CharacterRig) => void> = {
    "a stagger": (r) => (startStagger(r, 0.3), void (r.flinch = 1)),
    "a long stagger": (r) => (startStagger(r, 0.8), void (r.flinch = 1)),
    "a shot": (r) => void (r.flinch = 1),
    "his guard": (r) => void (r.guard = 0.2),
    "his own blow": (r) => startSwing(r, 0, 0.45, 0.22, { own: false }),
    "its end from outside": (r) => startTaunt(r, 0),
  };
  it.each(Object.keys(BREAKS))("broken off by %s at any moment: no joint jumps, and it is soon gone", (how) => {
    for (const t of [0.1, 0.4, 0.75, 1.1, 1.4]) {
      const [f, twin] = [thug(), thug()];
      startTaunt(f.rig, TAUNT_TIME);
      play(f, t);
      play(twin, t);
      for (const g of [f, twin]) BREAKS[how]!(g.rig);
      // A blow's own clip throws the fist up to 16 cm a frame, and a foot may lift in it: no more than without the challenge.
      let [last, was] = [joints(f.rig), joints(twin.rig)];
      for (let k = 1; k <= 20; k++) {
        f.frame();
        twin.frame();
        const [now, his] = [joints(f.rig), joints(twin.rig)];
        expect(furthest(now, last), `${t} s, frame ${k}`).toBeLessThan(Math.max(JUMP, furthest(his, was) + 0.01));
        expect(f.foot(), `${t} s, frame ${k}`).toBeGreaterThan(Math.min(0, twin.foot()) - OFF);
        expect(f.foot(), `${t} s, frame ${k}`).toBeLessThan(Math.max(0, twin.foot()) + OFF);
        [last, was] = [now, his];
      }
      expect(apart(f, twin), `${t} s`).toBeLessThan(0.005);
    }
  });

  it("he walks on before its end: it gives way over 0.3 s", () => {
    for (const t of [0.4, 0.75, 1.1]) {
      const [f, twin] = [thug(), thug()];
      startTaunt(f.rig, TAUNT_TIME);
      play(f, t);
      play(twin, t);
      expect(apart(f, twin), `${t} s`).toBeGreaterThan(0.1);
      watch(f, 0.1, 3);
      play(twin, 0.1, 3);
      expect(apart(f, twin), `${t} s`).toBeGreaterThan(0.05);
      watch(f, 0.25, 3);
      play(twin, 0.25, 3);
      expect(apart(f, twin), `${t} s`).toBeLessThan(0.005);
    }
  });

  it("stopped from a walk to taunt, he comes to a stand without a jump", () => {
    for (const ran of [0.8, 0.9, 1, 1.1, 1.2]) {
      const f = thug();
      play(f, ran, 3.9);
      startTaunt(f.rig, TAUNT_TIME);
      // Both feet are off the ground in a run: they come down first.
      watch(f, TAUNT_TIME, 0, 0.25);
    }
  });

  it("only with the fists up: a gunner or one with a baton speaks as he stands", () => {
    for (const held of ["pistol", "baton", "nothing"] as const) {
      const [f, twin] = [thug(held), thug(held)];
      startTaunt(f.rig, TAUNT_TIME);
      expect(taunting(f.rig), held).toBe(false);
      play(f, 0.75);
      play(twin, 0.75);
      expect(apart(f, twin), held).toBeLessThan(1e-6);
    }
  });

  it("killed in it, he falls as one that did not taunt", () => {
    const [f, twin] = [thug(), thug()];
    startTaunt(f.rig, TAUNT_TIME);
    for (const g of [f, twin]) {
      play(g, 0.75);
      startDeath(g.rig);
      play(g, 1);
    }
    for (const part of ["kneeL", "kneeR", "legL", "legR"] as const) expect(f.rig[part].rotation.x, part).toBeCloseTo(twin.rig[part].rotation.x, 6);
  });
});
