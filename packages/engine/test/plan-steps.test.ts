import { describe, expect, it } from "vitest";
import { joinAxes, joinSteps } from "../src/renderer/drones/drone-lanes";
import { eachSteps } from "../src/renderer/drones/plan-steps";
import type { P2 } from "../src/renderer/mapcity/polygon";

/**
 * The lanes' plan cut into shorter steps (ADR-0115 C2, the C1 steps over the frame's 8 ms): a long loop a step every so
 * many items, the axes joined a step every so many pairs, with the results of the loops run at once.
 */

/** `joinAxes` as it was before the pairs were let go on their ends (ADR-0058 stage 7): the reference. */
const joinedBefore = (axes: readonly (readonly P2[])[]): P2[][] => {
  const dist = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);
  const lines = axes.filter((l) => l.length >= 2).map((l) => [...l]);
  const heading = (a: P2, b: P2): P2 => {
    const d = dist(a, b) || 1;
    return { x: (b.x - a.x) / d, z: (b.z - a.z) / d };
  };
  const join = (a: P2[], b: P2[]): P2[] | null => {
    if (dist(a[a.length - 1]!, b[0]!) >= 1.5) return null;
    const u = heading(a[a.length - 2]!, a[a.length - 1]!);
    const v = heading(b[0]!, b[1]!);
    return u.x * v.x + u.z * v.z >= Math.cos((35 * Math.PI) / 180) ? [...a, ...b.slice(1)] : null;
  };
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const joined = join(lines[i]!, lines[j]!) ?? join(lines[j]!, lines[i]!) ?? join(lines[i]!, [...lines[j]!].reverse()) ?? join([...lines[j]!].reverse(), lines[i]!);
      if (!joined) continue;
      lines[i] = joined;
      lines.splice(j, 1);
      j = i;
    }
  }
  return lines;
};

/** Pieces of streets on a 10 m grid, two or three points each, many meeting end to end, some turned round. */
const gridAxes = (seed: number, n: number): P2[][] => {
  let s = seed;
  const rand = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 2 ** 32);
  return Array.from({ length: n }, () => {
    const x = Math.floor(rand() * 12) * 10;
    const z = Math.floor(rand() * 12) * 10;
    const dir = Math.floor(rand() * 4);
    const step = [{ x: 10, z: 0 }, { x: 0, z: 10 }, { x: -10, z: 0 }, { x: 10, z: 10 }][dir]!;
    const points = [{ x, z }, { x: x + step.x, z: z + step.z }];
    if (rand() < 0.4) points.push({ x: x + 2 * step.x + rand() * 2, z: z + 2 * step.z });
    return rand() < 0.3 ? points.reverse() : points;
  });
};

const steps = <T>(gen: Generator<void, T, void>): { value: T; yields: number } => {
  let yields = 0;
  for (;;) {
    const r = gen.next();
    if (r.done) return { value: r.value, yields };
    yields++;
  }
};

describe("the lanes' plan in shorter steps (ADR-0115 C2)", () => {
  it("runs a loop a step every `per` items, in order, every item once", () => {
    const seen: number[] = [];
    const { yields } = steps(eachSteps([...Array(10).keys()], 4, (v, i) => seen.push(v * 10 + i)));
    expect(seen).toEqual([0, 11, 22, 33, 44, 55, 66, 77, 88, 99]);
    expect(yields).toBe(2);
    expect(steps(eachSteps([], 4, () => {})).yields).toBe(0);
  });

  it("joins the axes as before, in steps, also where pieces meet end to end, turned round and in chains", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const axes = gridAxes(seed, 400);
      const before = joinedBefore(axes);
      expect(before.length).toBeLessThan(axes.length);
      const { value, yields } = steps(joinSteps(axes));
      expect(value).toEqual(before);
      expect(joinAxes(axes)).toEqual(before);
      expect(yields).toBeGreaterThan(0);
    }
  });
});
