import { describe, expect, it } from "vitest";
import type { Vector3 } from "../src/babylon";
import { startSwing } from "../src/renderer/characters";
import { DT, type Figure, at, facing, figure, tilt } from "./stance-rig";

/*
 * G-2051: the fight stance's knees are bent and its hips were told from their mean, so whoever put the
 * fists up stood 18 cm over the ground, and crouching or getting up the feet went some 5 cm under it
 * (crouched on the move 8 cm). A man's idle was under the stance too, its turn and lean added to it.
 */

const [UNDER, OVER] = [-0.01, 0.02];
const WHO = [...[0, 1, 2, 3, 4].map((i) => ["man", i] as const), ["seki", 0] as const, ["seki", 1] as const];

/** Plays `spans` of [seconds, speed, crouch], the simulation's crouch easing over 0.22 s, and looks at every frame. */
const play = (f: Figure, spans: readonly (readonly [number, number, number])[], look: (t: number) => void, act?: (t: number) => void): void => {
  let low = spans[0]![2];
  let t = 0;
  for (const [seconds, speed, crouch] of spans)
    for (let k = 0; k < Math.round(seconds / DT); k++, t += DT) {
      low += Math.sign(crouch - low) * Math.min(Math.abs(crouch - low), DT / 0.22);
      act?.(t);
      f.frame(speed, low);
      look(t);
    }
};
const onGround = (f: Figure) => (t: number): void => {
  expect(f.foot(), `${t.toFixed(2)} s`).toBeGreaterThan(UNDER);
  expect(f.foot(), `${t.toFixed(2)} s`).toBeLessThan(OVER);
};

describe("the fists' stance (G-2051)", () => {
  it.each(WHO.flatMap(([who, i]) => [0, 1].map((crouch) => [who, i, crouch] as const)))("%s in idle %s, crouched %s: a foot on the ground, bladed to the opponent and looking at him", (who, i, crouch) => {
    const f = figure(who, i, "fists", 2, crouch);
    play(f, [[3, 0, crouch]], (t) => {
      onGround(f)(t);
      // A boxer stands bladed, the lead shoulder first: some 45° off, the eyes ahead.
      expect(Math.abs(facing(f.rig, f.rig.body))).toBeLessThan(55);
      expect(Math.abs(facing(f.rig, f.rig.head))).toBeLessThan(10);
      expect(tilt(f.rig)).toBeLessThan(30);
    });
  });

  it("is the same whatever idle he stands in without it", () => {
    const stance = [0, 1, 2, 3, 4].map((i) => figure("man", i, "fists").rig);
    for (const r of stance) {
      expect(facing(r, r.body)).toBeCloseTo(facing(stance[0]!, stance[0]!.body), 3);
      expect(tilt(r)).toBeCloseTo(tilt(stance[0]!), 3);
    }
  });

  it.each(WHO)("%s in idle %s badly hurt stands to the opponent too, bent but not folded over", (who, i) => {
    const f = figure(who, i, "fists", 0.1);
    f.rig.hurt = 1;
    play(f, [[2, 0, 0]], () => undefined);
    const bent: number[] = [];
    play(f, [[4, 0, 0]], (t) => {
      onGround(f)(t);
      expect(Math.abs(facing(f.rig, f.rig.body))).toBeLessThan(60);
      expect(tilt(f.rig)).toBeLessThan(65);
      bent.push(tilt(f.rig));
    });
    // Unhurt the stance leans 19° on average, 21° at most.
    expect(bent.reduce((a, b) => a + b) / bent.length).toBeGreaterThan(26);
  });

  it.each([
    ["guard up and down", (f: Figure, t: number): void => void (f.rig.guard = t < 0.7 ? Math.min(1, f.rig.guard + DT * 8) : Math.max(0, f.rig.guard - DT * 8))],
    ["turning on the spot", (f: Figure, t: number): void => void (f.rig.root.rotation.y += t < 0.8 ? 3 * DT : 0)],
    ["fists down and up again", (f: Figure, t: number): void => void (f.rig.drawTarget = t > 0.7)],
    ["her jab", (f: Figure, t: number): void => (t === 0 ? startSwing(f.rig, 0, 0.12, 0.22, { own: true }) : undefined)],
    ["her cross", (f: Figure, t: number): void => (t === 0 ? startSwing(f.rig, 2, 0.3, 0.4, { own: true }) : undefined)],
    ["the heavy blow", (f: Figure, t: number): void => (t === 0 ? startSwing(f.rig, 0, 0.45, 0.65, { move: "heavy", own: true }) : undefined)],
    ["a kick", (f: Figure, t: number): void => (t === 0 ? startSwing(f.rig, 0, 0.45, 0.65, { move: "kick", own: false }) : undefined)],
    ["a parry", (f: Figure, t: number): void => void (t === 0 && (f.rig.parriedAt = f.rig.time))],
  ])("%s: a foot stays on the ground", (_, act) => {
    for (const who of ["man", "seki"] as const) {
      const f = figure(who, 0, "fists");
      play(f, [[1.6, 0, 0]], onGround(f), (t) => act(f, t));
    }
  });

  it.each(["fists", "pistol"] as const)("%s: crouching, getting up and walking crouched put no foot under the ground", (held) => {
    for (const who of ["man", "seki"] as const) {
      const f = figure(who, 0, held);
      play(f, [[0.3, 0, 0], [1.5, 0, 1], [1.6, 0, 0], [0.15, 0, 1], [1.5, 0, 0]], (t) => {
        expect(f.foot(), `${who} ${t.toFixed(2)} s`).toBeGreaterThan(-0.011);
        expect(f.foot(), `${who} ${t.toFixed(2)} s`).toBeLessThan(OVER);
      });
      play(f, [[0.5, 0, 1]], () => undefined);
      play(f, [[1.5, 1.2, 1], [0.6, 0, 1]], onGround(f));
    }
  });

  // Her blows go on over the stance, so they go down with it; hurt she sways as she stoops, so only her hips tell.
  it.each([
    ["", (): void => undefined, true, 0.03],
    [", the guard up", (f: Figure): void => void (f.rig.guard = 1), true, 0.03],
    [" in a blow", (f: Figure): void => startSwing(f.rig, 2, 0.3, 0.4, { own: true }), true, 0.045],
    [", badly hurt", (f: Figure): void => void (f.rig.hurt = 1), false, 0.06],
  ] as const)("crouching%s the head and the hips only go down from the stance, getting up they stop at it, and no frame jumps", (what, act, unhurt, jump) => {
    for (const [who, i] of WHO.filter(([, idle]) => idle < 2 || !unhurt))
      for (const [spans, low] of [
        [[[1.5, 0, 1], [2, 0, 0]], 0.17],
        [[[0.12, 0, 1], [1, 0, 0]], 0.02],
        [[[1, 0, 1], [0.4, 0, 0], [1, 0, 1], [1.5, 0, 0]], 0.17],
      ] as const) {
        // Its twin stands on in the same stance: the clips' own sway is in both.
        const [f, twin] = [figure(who, i, "fists"), figure(who, i, "fists")];
        for (const g of [f, twin]) {
          act(g);
          if (what !== " in a blow") for (let k = 0; k < 150; k++) g.frame();
        }
        const high = (g: Figure): [number, number] => [at(g.rig, g.rig.legL).y, at(g.rig, g.rig.head).y];
        let [last, gap, deepest] = [high(f)[0] - high(twin)[0], 0, 0];
        play(f, [[0.02, 0, 0], ...spans], (t) => {
          twin.frame();
          const [[hips, head], [standing, up]] = [high(f), high(twin)];
          gap = hips - standing;
          expect(gap, `${who} ${i} hips at ${t.toFixed(2)} s`).toBeLessThan(0.005);
          if (unhurt) expect(head - up, `${who} ${i} head at ${t.toFixed(2)} s`).toBeLessThan(0.005);
          // The crouch alone takes them down 2 cm in a frame at its fastest; a blow's own rise gives way with it, and so does a wound's stoop as the kneel begins.
          expect(Math.abs(gap - last), `${who} ${i} hips at ${t.toFixed(2)} s`).toBeLessThan(jump);
          [last, deepest] = [gap, Math.min(deepest, gap)];
        });
        expect(deepest).toBeLessThan(-low);
        expect(gap).toBeGreaterThan(-0.05);
      }
  });

  it("goes down with the crouch at once and as low as it goes without the fists", () => {
    for (const who of ["man", "seki"] as const) {
      const [f, plain] = [figure(who, 0, "fists"), figure(who, 0, "nothing")];
      const hips = (g: Figure): number => at(g.rig, g.rig.legL).y;
      const from = hips(f);
      play(f, [[0.02, 0, 0], [0.15, 0, 1]], () => undefined);
      expect(hips(f) - from).toBeLessThan(-0.03);
      for (const g of [f, plain]) play(g, [[2, 0, 1]], () => undefined);
      expect(Math.abs(hips(f) - hips(plain))).toBeLessThan(0.015);
      // Down on the knee as without them too: the stance's legs are all gone.
      for (const n of ["kneeL", "kneeR"] as const) expect(at(f.rig, f.rig[n]).subtract(at(plain.rig, plain.rig[n])).length(), n).toBeLessThan(0.2);
    }
  });

  it("walking and running, the fists leave the feet as high as they go without them", () => {
    for (const speed of [1.4, 4]) {
      const [up, down] = [figure("seki", 0, "fists"), figure("seki", 0, "nothing")];
      for (const f of [up, down]) play(f, [[1, speed, 0]], () => undefined);
      for (let k = 0; k < 60; k++) {
        for (const f of [up, down]) f.frame(speed);
        expect(Math.abs(up.foot() - down.foot())).toBeLessThan(0.01);
      }
    }
  });

  it.each([["man", 0, 0], ["man", 2, 2], ["seki", 0, 0], ["seki", 0, 2]] as const)("%s from the stance (idle %s) into blow %s and back: the torso does not jump", (who, i, strike) => {
    const own = who === "seki";
    const f = figure(who, i, "fists");
    const torso = (): [Vector3, Vector3] => [at(f.rig, f.rig.legL), at(f.rig, f.rig.head)];
    let last = torso();
    play(
      f,
      [[1.4, 0, 0]],
      (t) => {
        const now = torso();
        // A lunge of 0.4 m in 0.1 s is 6 cm a frame at its fastest.
        now.forEach((p, k) => expect(p.subtract(last[k]!).length(), `${k ? "head" : "hips"} at ${t.toFixed(2)} s`).toBeLessThan(0.09));
        last = now;
      },
      (t) => (t === 0 ? startSwing(f.rig, strike, strike === 0 && own ? 0.12 : own ? 0.3 : 0.45, own && strike ? 0.4 : 0.22, { own }) : undefined),
    );
  });
});
