import { describe, expect, it } from "vitest";
import { Vector3 } from "../src/babylon";
import { startSwing } from "../src/renderer/characters";
import { weaponEaseOut, weaponFeetAt } from "../src/renderer/clips/melee-clips";
import { legLengths } from "../src/renderer/soles";
import { DT, ankles, figure, jointsAtHome, shoes, went } from "./stance-rig";

/*
 * The stance with a baton or a blade: the clips' hips are told from their mean, and the boots hung 2 to 9 cm over the
 * ground, or went 4 cm into it in a crouch (G-2072).
 */

const WHO = [["man", 0], ["man", 1], ["man", 2], ["man", 3], ["man", 4], ["seki", 0], ["seki", 1]] as const;

describe("the stance with a weapon (G-2072)", () => {
  it.each([false, true])("blade %s: standing, on guard, down on the knee and up again the lower boot is on the ground", (blade) => {
    for (const [who, idle] of WHO)
      for (const guard of [0, 1]) {
        const f = figure(who, idle, "baton", 0.3);
        f.rig.blade = blade;
        let crouch = 0;
        for (let k = 0; k < 300; k++) {
          f.rig.guard += (guard - f.rig.guard) * 0.2;
          crouch = Math.min(1, Math.max(0, crouch + ((k > 90 && k < 190 ? 1 : -1) * DT) / 0.22));
          f.frame(0, crouch);
          if (k < 60) continue;
          const low = Math.min(...shoes(f.rig));
          const when = `${who} ${idle}, guard ${guard}, frame ${k}`;
          expect(low, when).toBeGreaterThan(-0.01);
          expect(low, when).toBeLessThan(0.015);
        }
      }
  });

  it("on the way, not standing, the boots leave the ground as they do with nothing in the hand", () => {
    for (const [who, speed] of [["man", 1.6], ["man", 5], ["seki", 5]] as const) {
      const up = (held: "baton" | "nothing"): number[] => {
        const f = figure(who, 0, held, 0.3);
        for (let k = 0; k < 60; k++) f.frame(speed);
        return Array.from({ length: 42 }, () => {
          f.frame(speed);
          return Math.min(...shoes(f.rig));
        });
      };
      const [baton, nothing] = [up("baton"), up("nothing")];
      expect(Math.max(...nothing), who).toBeGreaterThan(0.05);
      baton.forEach((v, k) => expect(Math.abs(v - nothing[k]!), `${who} at ${speed} m/s, frame ${k}`).toBeLessThan(0.01));
    }
  });

  it("a crouch takes the hips down as far as with fists", () => {
    const hips = (held: "baton" | "fists", crouch: number): number => {
      const f = figure("man", 0, held, 1.5, crouch);
      return jointsAtHome(f.rig)[1]!.y;
    };
    for (const crouch of [0, 1]) expect(Math.abs(hips("baton", crouch) - hips("fists", crouch)), `crouch ${crouch}`).toBeLessThan(0.08);
    expect(hips("baton", 0) - hips("baton", 1)).toBeGreaterThan(0.2);
  });

  it.each([[false, 0], [false, 1], [false, 2], [true, 0], [true, 1], [true, 2]] as const)("blade %s, strike %s: tells where the feet stand as the blow lands", (blade, strike) => {
    const f = figure("seki", 0, "baton", 0.5);
    f.rig.blade = blade;
    const { thigh, shin } = legLengths(f.rig);
    const told = weaponFeetAt(blade, strike, Math.abs(f.rig.legL.position.x), thigh, shin);
    startSwing(f.rig, strike, 0.5, 0.4, { own: true });
    for (let k = 0; k < 30; k++) f.frame();
    const stand = ankles(f.rig);
    for (const side of [0, 1] as const) expect(Math.hypot(told[side].x - stand[side].x, told[side].z - stand[side].z), `foot ${side}`).toBeLessThan(0.03);
  });
});

describe("a weapon's swing in and out (G-2071)", () => {
  it("gives way over the recovery but its first 0.06 s, 0.2 s at the least and 0.3 at the most", () => {
    for (const [recovery, over] of [[0.1, 0.2], [0.24, 0.2], [0.3, 0.24], [0.34, 0.28], [0.5, 0.3], [0.8, 0.3]] as const) expect(weaponEaseOut(recovery), `${recovery} s`).toBeCloseTo(over, 6);
  });

  it("comes in over 0.08 s", () => {
    const f = figure("seki", 0, "baton", 0.8);
    const from = jointsAtHome(f.rig)[10]!;
    startSwing(f.rig, 0, 0.5, 0.4, { own: true });
    const way: number[] = [];
    went(f, 12, () => f.frame(), () => way.push(Vector3.Distance(jointsAtHome(f.rig)[10]!, from)));
    // Two and three frames in: some and a third of the way to where the clip has it by then.
    expect(way[1]!).toBeGreaterThan(0.015);
    expect(way[1]!).toBeLessThan(0.08);
    expect(way[2]!).toBeGreaterThan(0.06);
    expect(way[2]!).toBeLessThan(0.21);
  });
});
