import { beforeAll, describe, expect, it } from "vitest";
import { type AbstractMesh, type TransformNode, Vector3 } from "../src/babylon";
import { noteHit } from "../src/renderer/clips/death-clips";
import { armScene, worldOf } from "./arm-scene";

/*
 * Shot down, a dressed figure lies on the ground, its trouser legs and boots too (G-2155): Mori's shins went 9 to 17 cm
 * into it, so his trouser legs thinned to a point and the boots stood apart from them. Told on the skinned meshes.
 */

const s = armScene();
beforeAll(s.warm, 20_000);

/** The mesh's points as drawn, in the world. */
const drawn = (m: AbstractMesh): Vector3[] => {
  m.skeleton!.prepare(true);
  const [at, world] = [m.getPositionData(true)!, m.computeWorldMatrix(true)];
  return [...new Set(m.getIndices()!)].map((i) => Vector3.TransformCoordinates(Vector3.FromArray(at, i * 3), world));
};
/** How far down the way from `a` to `b` a point is (1 at `b`), and how far off that line (m). */
const along = (p: Vector3, a: Vector3, b: Vector3): readonly [number, number] => {
  const way = b.subtract(a);
  const k = Vector3.Dot(p.subtract(a), way) / way.lengthSquared();
  return [k, Vector3.Distance(p, a.add(way.scale(k)))];
};

type Dressed = Awaited<ReturnType<typeof s.dressed>>;
/** How low the lower half of each shin and its boot are (m). */
const lowest = (d: Dressed): number => {
  const points = d.meshes.filter((m) => m.skeleton && ["skin", "legs"].includes(m.metadata?.toonSource?.source?.part as string)).flatMap(drawn);
  return Math.min(...d.legs.flatMap(([, knee, foot]) => {
    const [a, b] = [worldOf(knee as TransformNode), worldOf(foot as TransformNode)];
    return points.filter((p) => { const [k, off] = along(p, a, b); return k > 0.5 && k < 1.4 && off < 0.16; }).map((p) => p.y);
  }));
};

const HITS = { front: [0.3, false], back: [-0.3, false], head: [0.3, true] } as const;

describe("a dressed figure shot as it runs lies on the ground (G-2155)", () => {
  it.each(["mori", "tetsu", "kaito", "kurosawa", "ganger", "mei"])("%s: neither its shins nor its boots are in it, whichever way it fell", async (cast) => {
    for (const [hit, [ahead, head]] of Object.entries(HITS)) {
      const d = await s.dressed(cast);
      s.go(d, { speed: 5.5 }, 40);
      const { x, z } = d.rig.root.position;
      noteHit(d.rig, { x, y: head ? 1.6 : 1.2, z: z + ahead }, head);
      s.go(d, { with: { unconscious: true, dead: true } }, 100);
      const low = lowest(d);
      expect(low, hit).toBeGreaterThan(-0.045);
      expect(low, `${hit}: on it`).toBeLessThan(0.05);
      s.leave(d);
    }
  });
});
