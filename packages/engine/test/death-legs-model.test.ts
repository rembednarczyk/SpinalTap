import { beforeAll, describe, expect, it } from "vitest";
import { type AbstractMesh, type TransformNode, Vector3 } from "../src/babylon";
import { noteHit } from "../src/renderer/clips/death-clips";
import { armScene, worldOf } from "./arm-scene";

/*
 * Shot down, a dressed figure lies on the ground, its trouser legs and boots too (G-2155): Mori's shins went 9 to 17 cm
 * into it, so his trouser legs thinned to a point and the boots stood apart from them. Told on the skinned meshes.
 * And one leg does not go through the other on the way down: with a foot held where it stood it did (G-1153).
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

/** How near the ways `a` to `b` and `c` to `d` come to each other (m). */
const between = (a: Vector3, b: Vector3, c: Vector3, d: Vector3): number => {
  const steps = Array.from({ length: 15 }, (_, i) => i / 14);
  return Math.min(...steps.flatMap((i) => steps.map((j) => Vector3.Distance(Vector3.Lerp(a, b, i), Vector3.Lerp(c, d, j)))));
};
/** How near the legs are to each other, from the middle of a thigh to the ankle (m). */
const legsApart = (d: Dressed): number => {
  const [[h0, k0, a0], [h1, k1, a1]] = d.legs.map((l) => l.map((n) => worldOf(n as TransformNode).clone())) as [[Vector3, Vector3, Vector3], [Vector3, Vector3, Vector3]];
  return Math.min(between(k0, a0, k1, a1), between(Vector3.Center(h0, k0), k0, k1, a1), between(Vector3.Center(h1, k1), k1, k0, a0));
};

describe("a dressed figure shot as it walks (G-1153)", () => {
  // Before G-2155 the nearest were 11 cm from behind and 7 in the head.
  it.each([["mei", 0], ["ume", 42], ["hana", 66], ["seki", 0]] as const)("%s, %i frames on: its legs do not go through each other, the whole way down", async (cast, moment) => {
    for (const [hit, least] of [["back", 0.09], ["head", 0.075]] as const) {
      const d = await s.dressed(cast);
      s.go(d, { speed: 1.4 }, 30);
      s.go(d, { speed: 1.4, dt: 1 / 60 }, moment);
      const { x, z } = d.rig.root.position;
      const [ahead, head] = HITS[hit];
      noteHit(d.rig, { x, y: head ? 1.6 : 1.2, z: z + ahead }, head);
      let nearest = Infinity;
      for (let k = 0; k < 126; k++) {
        s.go(d, { dt: 1 / 60, with: { unconscious: true, dead: true } }, 1);
        nearest = Math.min(nearest, legsApart(d));
      }
      expect(nearest, hit).toBeGreaterThan(least);
      s.leave(d);
    }
  });
});
