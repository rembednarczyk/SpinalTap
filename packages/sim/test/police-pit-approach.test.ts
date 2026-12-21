import { type SaveSnapshot } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import { attitude, fromYaw } from "../src/world/vehicle/frame";
import { placeEntity } from "../src/world/vehicle/world-car";
import { type ApproachScene, STRAIGHTS, approachScene, sceneOf } from "./police-pit-approach-scene";

/*
 * The draw up to her rear corner (ADR-0116 stage 6f) on three straights of Lublin: at level 3 the unit of the hunt in
 * the column behind her draws up beside her on the free lane's side and does its PIT, her car turning round; at level 2,
 * and for a second unit of the hunt, it keeps to the column. It draws up from 40 m from her at most and at her PIT's
 * speeds, and a save on its way up loads into the same drive.
 */

/** Her turn a PIT gives (deg, stage 6e's threshold). */
const TURNED = 60;
/** The window's latest (s) in the median of the three straights. */
const WITHIN = 20;
const deg = (r: number): number => (Math.abs(Math.atan2(Math.sin(r), Math.cos(r))) * 180) / Math.PI;
const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
const latOf = (s: ApproachScene, k: number): number => {
  const b = s.body(s.units[k]!);
  if (!b) return 0;
  // Across her car, to her right.
  const yaw = attitude(s.her.car.q).yaw;
  return (b.car.pos.x - s.her.car.pos.x) * Math.cos(yaw) - (b.car.pos.z - s.her.car.pos.z) * Math.sin(yaw);
};

describe("Tessen's draw up to her rear corner (ADR-0116 stage 6f)", () => {
  it("level 3 at 12–15 m/s: in the PIT's window within 20 s in the median, on the free lane's side, her car turned round", () => {
    const runs = STRAIGHTS.map((st, k) => {
      const s = approachScene(st, { speed: [12, 13.5, 15][k]! });
      const y0 = s.yaw();
      let [at, most, side] = [-1, 0, 0];
      for (let i = 0; i < WITHIN * 60 && (at < 0 || i < at * 60 + 150); i++) {
        s.step();
        if (at < 0 && s.pits().length > 0) [at, side] = [i / 60, Math.sign(latOf(s, 0))];
        if (at >= 0) most = Math.max(most, deg(s.yaw() - y0));
      }
      return { at: at < 0 ? Infinity : at, most, side };
    });
    expect(median(runs.map((r) => r.at))).toBeLessThanOrEqual(WITHIN);
    expect(runs.map((r) => r.at).every(Number.isFinite)).toBe(true);
    // Al. Tysiąclecia's lane her way on her left; Ruska's on her right; Turystyczna's on her left.
    expect(runs.map((r) => r.side)).toEqual([-1, 1, -1]);
    expect(median(runs.map((r) => r.most))).toBeGreaterThan(TURNED);
  });

  it("level 2: the unit keeps to the column, no PIT", () => {
    const s = approachScene(STRAIGHTS[0]!, { level: 2 });
    let off = 0;
    for (let i = 0; i < 8 * 60; i++) {
      s.step();
      off = Math.max(off, Math.abs(latOf(s, 0)));
    }
    expect(s.pits()).toEqual([]);
    expect(off).toBeLessThan(1);
  });

  it("two units of the hunt: the first by id draws up, the second keeps to the column", () => {
    const s = approachScene(STRAIGHTS[0]!, { units: 2 });
    let [off, first] = [0, 0];
    for (let i = 0; i < 6 * 60 && s.pits().length === 0; i++) {
      s.step();
      off = Math.max(off, Math.abs(latOf(s, 1)));
      first = Math.max(first, Math.abs(latOf(s, 0)));
    }
    expect(s.pits()).toHaveLength(1);
    expect(s.pits()[0]).toContain(`${s.units[0]!.id}@`);
    expect(first).toBeGreaterThan(2);
    expect(off).toBeLessThan(1);
  });

  it("the first by id turned off her way (past a quarter turn) leaves the draw up to the second", () => {
    const second = (turn: number): number => {
      const s = approachScene(STRAIGHTS[0]!, { units: 2 });
      const first = s.body(s.units[0]!)!;
      first.car.q = fromYaw(s.yaw() + (turn * Math.PI) / 180);
      placeEntity(first, first.car);
      s.step();
      return s.units[1]!.input.steer;
    };
    // Positive steer turns left, to her left's lane.
    expect([second(80), second(100), second(-80), second(-100)].map((w) => w > 0.2)).toEqual([false, true, false, true]);
  });

  it("from 40 m from her at most, at her PIT's speeds (8–18 m/s): its wheel over to her left, or kept on its lane", () => {
    const wheel = (behind: number, speed = 13): number => {
      const s = approachScene(STRAIGHTS[0]!, { behind, speed });
      s.step();
      return s.units[0]!.input.steer;
    };
    // Positive steer turns left.
    const over = [wheel(39.5), wheel(40.5), wheel(12, 7.9), wheel(12, 8.1), wheel(12, 17.9), wheel(12, 18.1)].map((w) => w > 0.2);
    expect(over).toEqual([true, false, false, true, true, false]);
  });

  it("a save on its way up loads into the same drive", () => {
    const s = approachScene(STRAIGHTS[0]!);
    for (let i = 0; i < 90; i++) s.step();
    expect(Math.abs(latOf(s, 0))).toBeGreaterThan(0.5);
    expect(s.pits()).toEqual([]);
    const save = JSON.parse(JSON.stringify(s.sim.snapshot(null, "test", ""))) as SaveSnapshot;
    const loaded = sceneOf(Simulation.fromSnapshot(save, undefined, "off", "off"), STRAIGHTS[0]!, 3, 13);
    for (let i = 0; i < 180; i++) [s, loaded].forEach((o) => o.step());
    const unit = (o: ApproachScene) => o.body(o.units[0]!)!.car.pos;
    expect(unit(loaded)).toEqual(unit(s));
    expect(loaded.her.car.pos).toEqual(s.her.car.pos);
    expect(loaded.pits()).toEqual(s.pits());
    expect(s.pits()).toHaveLength(1);
  });
});
