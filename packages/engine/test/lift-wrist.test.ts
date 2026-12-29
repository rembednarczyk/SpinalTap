import { describe, expect, it } from "vitest";
import { type Quaternion, Vector3 } from "../src/babylon";
import { liftWrist } from "../src/renderer/clips/hands-over-ground";

/* How an arm comes up out of the ground (G-2193): about the shoulder where it lies off to the side of it, in the elbow under it. */

const [UPPER, FORE] = [0.25, 0.25];
const [UP, FLEX] = [Vector3.Up(), Vector3.Forward()];
const turned = (v: Vector3, q: Quaternion): Vector3 => v.applyRotationQuaternion(q);
const degrees = (rad: number): number => (rad * 180) / Math.PI;
const angle = (a: Vector3, b: Vector3): number => degrees(Math.acos(Math.min(1, Vector3.Dot(a.normalizeToNew(), b.normalizeToNew()))));
/** An arm going `along`, its forearm then `on`, lifted by `by`: where it is before and after. */
const lifted = (along: Vector3, on: Vector3, by: number, flex = FLEX) => {
  const elbow = along.normalizeToNew().scale(UPPER);
  const fore = on.normalizeToNew().scale(FORE);
  const wrist = elbow.add(fore);
  const turns = liftWrist({ elbow, wrist, flex, up: UP }, by);
  const [to, after] = [turned(elbow, turns.arm), turned(turned(fore, turns.fore), turns.arm)];
  return { turns, wrist, now: to.add(after), bend: angle(elbow, fore), bends: angle(to, after), folded: degrees(2 * Math.acos(Math.min(1, Math.abs(turns.fore.w)))), fore: after, elbow: to };
};
/** Straight, the wrist so far aside of the shoulder (m) and under it. */
const straight = (aside: number): Vector3 => new Vector3(-aside, -Math.sqrt((UPPER + FORE) ** 2 - aside * aside), 0);

describe("an arm lifted off the ground (G-2193)", () => {
  it.each([0.02, 0.05, 0.09])("lying off to the side, comes up %s m about the shoulder and its elbow stays straight", (by) => {
    const way = straight(0.48);
    const { wrist, now, folded } = lifted(way, way, by);
    expect(now.y - wrist.y).toBeCloseTo(by, 6);
    expect(now.length()).toBeCloseTo(wrist.length(), 6);
    expect(now.z).toBeCloseTo(0, 6);
    expect(folded).toBeLessThan(0.1);
  });

  it("nothing of it turns for no lift", () => {
    const { turns } = lifted(new Vector3(-0.3, -1, 0.2), new Vector3(0.2, -1, 0.6), 0);
    for (const q of [turns.arm, turns.fore]) expect(Math.abs(q.w)).toBeCloseTo(1, 6);
  });

  it("straight down, it bends in the elbow, the elbow's way, and the wrist comes straight up", () => {
    const { wrist, now, bends, fore } = lifted(new Vector3(0, -1, 0), new Vector3(0, -1, 0), 0.1);
    expect(now.y - wrist.y).toBeCloseTo(0.1, 6);
    expect(Math.hypot(now.x, now.z)).toBeLessThan(1e-6);
    expect(bends).toBeGreaterThan(70);
    expect(fore.z).toBeGreaterThan(0.1);
  });

  it.each([[0.1, false], [0.11, true], [0.29, true], [0.31, false]] as const)("%s m off to the side it goes over from the elbow to the shoulder: some of both, %s", (aside, both) => {
    const way = straight(aside);
    const { wrist, now, folded } = lifted(way, way, 0.05);
    const out = Math.abs(now.x) - Math.abs(wrist.x);
    const swung = Math.sqrt(0.25 - (wrist.y + 0.05) ** 2) - aside;
    // The share of the swing out it takes: none of it under the shoulder, all of it aside.
    const share = out / swung;
    if (both) expect(share * (1 - share)).toBeGreaterThan(1e-4);
    else expect(share * (1 - share)).toBeLessThan(1e-6);
    expect(folded > 0.1).toBe(aside < 0.3);
  });

  it("a bent elbow bends on the way it is bent, not another", () => {
    const [along, on] = [new Vector3(0, -1, 0), new Vector3(-0.8, -1, 0)];
    const { bend, bends, elbow, fore } = lifted(along, on, 0.1);
    expect(bends).toBeGreaterThan(bend + 10);
    // It leans a little to the way elbows bend, which the more bent arm shows less.
    const off = angle(Vector3.Cross(elbow, fore), Vector3.Cross(along, on));
    expect(off).toBeGreaterThan(10);
    expect(off).toBeLessThan(20);
  });

  it("an arm lifted out of a deep bend is never straighter for it", () => {
    for (const by of [0.01, 0.05, 0.2, 0.45]) for (const aside of [0, 0.2, 0.6]) {
      const { bend, bends } = lifted(new Vector3(-aside, -1, 0.1), new Vector3(-aside, -0.4, 0.9), by);
      expect(bends).toBeGreaterThan(bend - 1e-4);
    }
  });
});
