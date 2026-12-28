import { describe, expect, it } from "vitest";
import { Quaternion, Vector3 } from "../src/babylon";
import { TissueBones } from "../src/renderer/tissue-bones";
import { type TissueSpec, readTissue } from "../src/renderer/tissue-file";
import { TISSUE, type TissueFigure, drawn, go, running, tissueFigure, tissueRoot } from "./tissue-figure";

/** The soft tissue of a grown, dressed figure (ADR-0132 E3d): small and heavy in a run, none in standing, less under more clothes, still far off and on a child. */

const FPS = 60;
const run = (f: TissueFigure) => (t: number) => running(f, t);
const wearing = (support: number): TissueFigure => {
  const f = tissueFigure();
  f.tissue.wear("tors", support);
  f.tissue.wear("nogi", support);
  return f;
};
const inRun = (f: TissueFigure): number[] => go(f, 3, FPS, run(f), { after: 1 });
const stillAt = (f: TissueFigure): boolean => TISSUE.bones.every((b) => f.node(b.bone).rotationQuaternion!.equals(Quaternion.Identity()));

describe("TissueBones", () => {
  it("goes a few millimetres in a run, as it was looked at on the film", () => {
    const [belly, seat] = inRun(tissueFigure());
    expect(belly).toBeCloseTo(6.305, 2);
    expect(seat).toBeCloseTo(2.769, 2);
  });

  it("moves the same at 30, 60 and 100 pictures a second", () => {
    /** Where the layer is drawn at each tenth of a second of a run. */
    const at = (fps: number): number[] => {
      const f = tissueFigure();
      return Array.from({ length: 15 }, (_, k) => {
        go(f, 0.1, fps, run(f), { from: k * 0.1 });
        return drawn(f).y;
      });
    };
    const [half, whole, more] = [30, 60, 100].map(at) as [number[], number[], number[]];
    const off = (a: number[]): number => Math.max(...a.map((v, i) => Math.abs(v - whole[i]!)));
    // 0.36 and 0.12 mm measured, both at the first step; the limit of the stage is 2 mm.
    expect(off(half)).toBeLessThan(0.45);
    expect(off(more)).toBeLessThan(0.18);
    expect(Math.max(...whole)).toBeGreaterThan(5);
  });

  it("stands still on one who stands, and on one carried on at an even pace, however quick", () => {
    const f = tissueFigure();
    expect(go(f, 1, FPS, () => undefined)).toEqual([0, 0]);
    for (const speed of [1.4, 30]) {
      const g = tissueFigure();
      const on = (t: number): void => void g.root.position.set(speed * t, speed * t, 0);
      for (const mm of go(g, 2, FPS, on, { after: 1 })) expect(mm).toBeLessThan(1e-3);
    }
  });

  it("comes to rest within a second after a run", () => {
    const f = tissueFigure();
    go(f, 1, FPS, run(f));
    const last = f.root.position.clone();
    go(f, 1, FPS, () => f.root.position.copyFrom(last));
    for (const mm of f.tissue.swings) expect(mm * 1000).toBeLessThan(0.05);
  });

  it("stays behind upwards and sideways, never along the bone", () => {
    const pushed = (way: Vector3): Vector3 => {
      const f = tissueFigure();
      go(f, 0.5, FPS, () => undefined);
      go(f, 0.05, FPS, (t) => f.root.position.copyFrom(way.scale(t)));
      // What is told of it is what is seen of it.
      expect(f.tissue.swings[0]! * 1000).toBeCloseTo(drawn(f).length(), 1);
      return drawn(f);
    };
    expect(pushed(new Vector3(0, 1, 0)).y).toBeLessThan(-1);
    // The loader turns the figure about, so its own left is the world's right.
    expect(pushed(new Vector3(1, 0, 0)).x).toBeGreaterThan(1);
    expect(pushed(new Vector3(0, 0, 1)).length()).toBeLessThan(1e-6);
  });

  it("never goes over its limit, however hard it is shaken, and less by what the clothes hold", () => {
    for (const [support, most] of [[0, 14], [0.2, 11.2], [0.6, 5.6], [0.9, 1.4]] as const) {
      const f = wearing(support);
      go(f, 0.5, FPS, () => undefined);
      const far = go(f, 0.5, FPS, () => f.root.position.set(0, 0.3, 0));
      for (const mm of far) {
        expect(mm, `${support}`).toBeLessThan(most);
        expect(mm, `${support}`).toBeGreaterThan(most * 0.6);
      }
    }
  });

  it("moves less the more is worn, from the next picture on", () => {
    const [none, shirt, jacket, vest] = [0, 0.2, 0.6, 0.9].map((s) => inRun(wearing(s))[0]!) as [number, number, number, number];
    expect([none, shirt, jacket, vest].map((v) => Math.round(v * 10) / 10)).toEqual([8, 6.3, 3, 0.7]);
    const f = tissueFigure();
    go(f, 1, FPS, run(f));
    f.tissue.wear("tors", 0.9);
    // Only where it is worn, and the seat goes on.
    const [belly, seat] = go(f, 1 / FPS, FPS, run(f), { from: 1 });
    expect(belly).toBeLessThan(1.4);
    expect(go(f, 1, FPS, run(f), { from: 1 + 1 / FPS, after: 0.3 })[0]).toBeCloseTo(vest, 1);
    expect(seat).toBeGreaterThan(0);
    expect(f.tissue.swings[1]! * 1000).toBeGreaterThan(0.3);
  });

  it("takes no support under nothing and none over 0.99, where a spring would have no end", () => {
    const at = (s: number): number => inRun(wearing(s))[0]!;
    expect(at(-1)).toBe(at(0));
    expect(at(1)).toBe(at(0.99));
    expect(at(1)).toBeGreaterThan(0);
    expect(at(1)).toBeLessThan(at(0.98) * 0.6);
    expect(at(0.02)).toBeLessThan(at(0) * 0.99);
  });

  it("goes on over a slow picture and starts anew, still, after one longer than a tenth of a second", () => {
    const after = (dt: number): number => {
      const f = tissueFigure();
      go(f, 1, FPS, run(f));
      running(f, 1 + dt);
      f.tissue.update(dt, 0, 12);
      return f.tissue.swings[0]! * 1000;
    };
    expect(after(0.099)).toBeGreaterThan(0.5);
    expect(after(0.101)).toBe(0);
  });

  it("takes a change of speed over 25 m/s in a picture for a cut, not one under it", () => {
    const kicked = (speed: number): number => {
      const f = tissueFigure();
      go(f, 0.5, FPS, () => undefined);
      return go(f, 0.2, FPS, () => f.root.position.set(0, speed / FPS, 0))[0]!;
    };
    expect(kicked(24)).toBeGreaterThan(8);
    // Put 0.43 m on, it is still there and stays so.
    expect(kicked(26)).toBeLessThan(1e-6);
  });

  it("comes upon one in the middle of a run as if he had run so before", () => {
    const f = tissueFigure();
    const up = (t: number): void => void f.root.position.set(0, 3 * t, 0);
    up(5);
    f.tissue.update(1 / FPS, 0, 12);
    // 0.7 mm measured, a step's way of the body; begun from rest it would be thrown to its limit.
    for (const mm of go(f, 0.5, FPS, up, { from: 5 })) expect(mm).toBeLessThan(0.8);
  });

  it("waits in a pause as it is", () => {
    const f = tissueFigure();
    go(f, 1, FPS, run(f));
    const before = drawn(f);
    for (let i = 0; i < 60; i++) f.tissue.update(0, 0, 12);
    expect(drawn(f).equals(before)).toBe(true);
    const other = tissueFigure();
    go(other, 1, FPS, run(other));
    go(f, 0.2, FPS, run(f), { from: 1 });
    go(other, 0.2, FPS, run(other), { from: 1 });
    expect(drawn(f).equals(drawn(other))).toBe(true);
    // Put elsewhere in the first picture after it, he is still there, as without a pause.
    f.tissue.update(0, 0, 12);
    f.root.position.y += 2;
    f.tissue.update(1 / FPS, 0, 12);
    expect(f.tissue.swings).toEqual([0, 0]);
  });

  it("is still to the bit beyond its reach and on a phone, where it is 0", () => {
    for (const [away, reach] of [[12.1, 12], [0, 0]] as const) {
      const f = tissueFigure();
      expect(go(f, 1, FPS, run(f), { away, reach })).toEqual([0, 0]);
      expect(stillAt(f)).toBe(true);
    }
    const near = tissueFigure();
    expect(go(near, 1, FPS, run(near), { away: 11.9 })[0]).toBeGreaterThan(5);
  });

  it("gives way over 0.35 s when the camera goes, and not at the very edge of its reach", () => {
    const [stays, goes] = [tissueFigure(), tissueFigure()];
    for (const f of [stays, goes]) go(f, 1, FPS, run(f), { away: 11.9 });
    /** How much of its movement is left after so many seconds more, beside the one who is still near. */
    let t = 1;
    const left = (seconds: number, away: number): number => {
      for (const f of [stays, goes]) go(f, seconds, FPS, run(f), { from: t, away: f === goes ? away : 0 });
      t += seconds;
      return goes.tissue.swings[0]! / stays.tissue.swings[0]!;
    };
    // At 13.5 m, under 1.15 times the reach, it goes on.
    expect(left(0.5, 13.5)).toBeCloseTo(1, 6);
    // 0.1 s of 0.35: a share of 0.714, eased.
    expect(left(0.1, 14.1)).toBeCloseTo(0.714286 ** 2 * (3 - 2 * 0.714286), 4);
    expect(left(0.1, 14.1)).toBeCloseTo(0.428571 ** 2 * (3 - 2 * 0.428571), 4);
    expect(left(0.2, 14.1)).toBe(0);
    expect(stillAt(goes)).toBe(true);
    // Back at 13.5 m it stays still; nearer than the reach it moves, without a jump.
    expect(left(0.5, 13.5)).toBe(0);
    let [last, most] = [drawn(goes), 0];
    for (let i = 0; i < 30; i++) {
      left(1 / FPS, 11.9);
      most = Math.max(most, Vector3.Distance(last, drawn(goes)));
      last = drawn(goes);
    }
    expect(left(0.5, 11.9)).toBeCloseTo(1, 2);
    // 2.2 mm in a picture measured, of 1.9 at its quickest in the run itself; the whole way is 6.3.
    expect(most).toBeLessThan(2.6);
  });

  it("is made of every bone the file names, under the model's own names", () => {
    const { root, made } = tissueRoot();
    expect(TissueBones.create(root, TISSUE)).toBeNull();
    expect(TissueBones.create(root, null, { prefix: "t-" })).toBeNull();
    expect(TissueBones.create(root, TISSUE, { prefix: "t-" })).not.toBeNull();
    made.get("J_Tk_C_brzuch")!.name = "t-else";
    expect(TissueBones.create(root, TISSUE, { prefix: "t-" })).toBeNull();
  });

  it("is never made for a body that stays still, a child's, whatever its file has", () => {
    const { root } = tissueRoot();
    expect(TissueBones.create(root, TISSUE, { prefix: "t-", stillBody: true })).toBeNull();
    expect(TissueBones.create(root, TISSUE, { prefix: "t-", stillBody: false })).not.toBeNull();
  });
});

describe("readTissue", () => {
  const read = (tissue: unknown): TissueSpec | null => readTissue({ extras: { tissue } });
  const spoilt = (change: Record<string, unknown>): unknown => ({ ...TISSUE, bones: [TISSUE.bones[0], { ...TISSUE.bones[1], ...change }] });

  it("takes a whole one, and none where the file has none", () => {
    expect(read(TISSUE)).toEqual(TISSUE);
    expect(readTissue({})).toBeNull();
    expect(read({ ...TISSUE, bones: [] })).toBeNull();
    expect(read({ ...TISSUE, bones: null })).toBeNull();
  });

  it("leaves all of it out when one bone is not whole", () => {
    const wrong = [{ bone: 3 }, { tip: [0, 0] }, { tip: [0, 0, null] }, { at: "glowa" }, ...["mass", "stiffness", "damping", "limit"].flatMap((k) => [{ [k]: 0 }, { [k]: -1 }, { [k]: null }])];
    for (const change of wrong) expect(read(spoilt(change)), JSON.stringify(change)).toBeNull();
    expect(read({ ...TISSUE, bones: [null] })).toBeNull();
    expect(read(spoilt({ mass: 0.001 }))).not.toBeNull();
  });

  it("wants a bone longer than a centimetre, or a millimetre at its end would turn it over", () => {
    expect(read(spoilt({ tip: [0, 0, 0.0099] }))).toBeNull();
    expect(read(spoilt({ tip: [0, 0.0101, 0] }))).not.toBeNull();
  });

  it("wants the clothes' share at both places, from nothing to less than all", () => {
    for (const [at, share, whole] of [["tors", 0, true], ["nogi", 0.99, true], ["tors", 1, false], ["nogi", 1, false], ["tors", -0.01, false], ["nogi", -0.01, false], ["tors", undefined, false], ["nogi", "0.2", false]] as const)
      expect(read({ ...TISSUE, support: { ...TISSUE.support, [at]: share } }) !== null, `${at} ${share}`).toBe(whole);
    expect(read({ bones: TISSUE.bones })).toBeNull();
  });
});
