import type { ActivityId } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import { type AbstractMesh, Vector3 } from "../src/babylon";
import { type Doing, armScene } from "./arm-scene";

/*
 * A figure busy with something stands on the ground in its own boots (ADR-0132 E7): the activities' legs were laid for the
 * rig's shoes, and the soles of Mori and most of the cast were 2 to 4 cm in the ground, seated up to 10. Told on the skinned meshes.
 */

const FOOT = /_(Foot|ToeBase)$/;
/** How deep a sole may be (m): Mori's, and of the others, whose idle itself has them up to 5.1 mm in it. */
const deepOf = (cast: string): number => (cast === "mori" ? 0.003 : 0.006);
const s = armScene();
beforeAll(s.warm, 20_000);
type Dressed = Awaited<ReturnType<typeof s.dressed>>;

const known = new Map<AbstractMesh, (readonly [point: number, side: 0 | 1])[]>();
/** The points of a mesh a foot's bones move most, and whose. */
const pointsOf = (m: AbstractMesh): (readonly [number, 0 | 1])[] => {
  let own = known.get(m);
  if (own) return own;
  const [of, share] = [m.getVerticesData("matricesIndices")!, m.getVerticesData("matricesWeights")!];
  const foot = m.skeleton!.bones.map((b) => (FOOT.test(b.name) ? (/_L_/.test(b.name) ? 0 : 1) : null));
  own = [...new Set(m.getIndices()!)].flatMap((v): (readonly [number, 0 | 1])[] => {
    const on = [0, 0];
    for (let k = v * 4; k < v * 4 + 4; k++) {
      const side = foot[of[k]!];
      if (side === 0 || side === 1) on[side] = on[side]! + share[k]!;
    }
    return on[0]! > 0.5 ? [[v, 0]] : on[1]! > 0.5 ? [[v, 1]] : [];
  });
  known.set(m, own);
  return own;
};
const p = new Vector3();
/** The lowest point of each boot over the ground (m). */
const boots = (d: Dressed): readonly [number, number] => {
  const low: [number, number] = [Infinity, Infinity];
  for (const m of d.meshes as AbstractMesh[]) {
    if (!m.skeleton || pointsOf(m).length === 0) continue;
    m.skeleton.prepare(true);
    const [at, world] = [m.getPositionData(true)!, m.computeWorldMatrix(true)];
    for (const [v, side] of pointsOf(m)) low[side] = Math.min(low[side], Vector3.TransformCoordinatesFromFloatsToRef(at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!, world, p).y);
  }
  return low;
};
/** Does it for `seconds`: the deepest and the highest the lower boot was, looked at every `every` frames. */
const watch = (d: Dressed, doing: Doing, seconds: number, dt: number, every = 3): readonly [number, number] => {
  let [deep, high] = [Infinity, -Infinity];
  for (let i = 0; i < seconds / dt; i++) {
    s.go(d, { ...doing, dt }, 1);
    if (i % every) continue;
    const low = Math.min(...boots(d));
    [deep, high] = [Math.min(deep, low), Math.max(high, low)];
  }
  return [deep, high];
};

const STANDING: readonly ActivityId[] = ["terminal", "talk", "phone"];

describe("the boots of one busy with something (ADR-0132 E7)", () => {
  describe.each([1 / 30, 1 / 60])("at %s s a frame", (dt) => {
    it.each(["mori", "kaito", "hana"].flatMap((cast) => [...STANDING, "sit" as const].map((activity) => [cast, activity] as const)))("%s, %s: on the ground as it begins, goes on and ends", async (cast, activity) => {
      const d = await s.dressed(cast);
      s.go(d, {}, 5);
      const begins = watch(d, { activity }, 0.6, dt, 1);
      const [deep, high] = watch(d, { activity }, 2, dt);
      const ends = watch(d, {}, 0.8, dt, 1);
      s.leave(d);
      expect(Math.min(begins[0], deep, ends[0])).toBeGreaterThan(-deepOf(cast));
      // Standing, not hung over it either; the short legs of one seated may not reach.
      if (activity !== "sit") expect(Math.max(begins[1], high)).toBeLessThan(0.002);
    });
  });

  it("seated on what his legs are short for, Kaito stays on it, his boots over the ground", async () => {
    const d = await s.dressed("kaito");
    s.go(d, {}, 5);
    s.go(d, { activity: "sit" }, 60);
    const low = Math.min(...boots(d));
    s.leave(d);
    expect(low).toBeGreaterThan(0.015);
  });

  it("seated, Mori has both boots down", async () => {
    const d = await s.dressed("mori");
    s.go(d, {}, 5);
    s.go(d, { activity: "sit" }, 60);
    const low = boots(d);
    s.leave(d);
    for (const l of low) expect(Math.abs(l)).toBeLessThan(0.002);
  });
});
