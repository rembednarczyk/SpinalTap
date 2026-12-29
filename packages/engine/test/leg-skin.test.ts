import { MELEE_KNOCKDOWN } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import { type AbstractMesh, type Mesh, Vector3, VertexBuffer } from "../src/babylon";
import { startStagger, startSwing } from "../src/renderer/characters";
import { toonSourceOf } from "../src/renderer/model-library";
import { armScene, worldOf } from "./arm-scene";
import { posesOf } from "./cloth-left";
import { weightsOf } from "./weights-of";

/*
 * The skin of the legs does not come out through the trousers in a kick, down on the ground and on the way up off it
 * (G-2238): told at the trousers' points, on the drawn skin right over them.
 */

const s = armScene();
beforeAll(s.warm, 20_000);
type Dressed = Awaited<ReturnType<typeof s.dressed>>;

/** Skin this far over the trousers, with none of them between, is out through them (m). */
const OVER = [0.001, 0.03] as const;
/** The trousers are looked at on the legs. */
const LEG = /_[LR]_(Upper|Lower)Leg$/;
/** The skin that is under them: a hand on a knee is not. */
const HIS = /_[LR]_(Upper|Lower)Leg$|_C_Hips$/;

/** The points `from` of a mesh, in the world, as it is posed. */
const posed = (mesh: Mesh, from: ArrayLike<number>, only: Iterable<number>): Map<number, Vector3> => {
  const [bones, weights, poses, world] = [mesh.getVerticesData(VertexBuffer.MatricesIndicesKind)!, weightsOf(mesh)!, posesOf(mesh, mesh.skeleton!), mesh.computeWorldMatrix(true)];
  const out = new Map<number, Vector3>();
  for (const v of only) {
    const [p, sum] = [Vector3.FromArray(from, v * 3), new Vector3()];
    for (let k = v * 4; k < v * 4 + 4; k++) {
      const pose = poses[bones[k]!];
      if (weights[k]! > 0 && pose) sum.addInPlace(Vector3.TransformCoordinates(p, pose).scaleInPlace(weights[k]!));
    }
    out.set(v, Vector3.TransformCoordinates(sum, world));
  }
  return out;
};

type Corners = readonly [Vector3, Vector3, Vector3];
/** How far along `way` the line through `from` meets each of the triangles (m, less than none behind it). */
const meets = (cloth: readonly Corners[], from: Vector3, way: Vector3): number[] =>
  cloth.flatMap(([a, b, c]) => {
    // No corner of the trousers' triangles is so far from another.
    if (Math.abs(a.x - from.x) > 0.2 || Math.abs(a.y - from.y) > 0.2 || Math.abs(a.z - from.z) > 0.2) return [];
    const [ab, ac, to] = [b.subtract(a), c.subtract(a), from.subtract(a)];
    const p = way.cross(ac);
    const det = Vector3.Dot(ab, p);
    const u = Vector3.Dot(to, p) / det;
    const q = to.cross(ab);
    const v = Vector3.Dot(way, q) / det;
    return u >= 0 && v >= 0 && u + v <= 1 ? [Vector3.Dot(ac, q) / det] : [];
  });

const partOf = (d: Dressed, part: string): Mesh[] => (d.meshes as AbstractMesh[]).filter((m) => toonSourceOf(m)?.source.part === part && m.skeleton) as Mesh[];
/** The points of a mesh `of` these bones, those it draws. */
const pointsOn = (m: Mesh, of: RegExp): Set<number> => {
  const [bones, weights] = [m.getVerticesData(VertexBuffer.MatricesIndicesKind)!, weightsOf(m)!];
  return new Set([...new Set(m.getIndices()!)].filter((v) => [0, 1, 2, 3].reduce((sum, k) => sum + (of.test(m.skeleton!.bones[bones[v * 4 + k]!]!.name) ? weights[v * 4 + k]! : 0), 0) > 0.5));
};
/** The triangles drawn of these bones, as they are now. */
const cornersOf = (meshes: readonly Mesh[], of: RegExp): Corners[] =>
  meshes.flatMap((m) => {
    const [ix, on] = [m.getIndices()!, pointsOn(m, of)];
    const at = posed(m, m.getVerticesData(VertexBuffer.PositionKind)!, new Set(ix));
    return Array.from({ length: ix.length / 3 }, (_, i) => [ix[i * 3]!, ix[i * 3 + 1]!, ix[i * 3 + 2]!]).filter((t) => t.some((v) => on.has(v))).map((t) => t.map((v) => at.get(v)!) as unknown as Corners);
  });
/** At how many of the trousers' points on the legs the drawn skin is over them now. */
const outOf = (d: Dressed): number => {
  const [legs, skins] = [partOf(d, "legs"), partOf(d, "skin")];
  const [cloth, skin] = [cornersOf(legs, /./), cornersOf(skins, HIS)];
  let out = 0;
  for (const m of legs) {
    const [at, normals] = [m.getVerticesData(VertexBuffer.PositionKind)!, m.getVerticesData(VertexBuffer.NormalKind)!];
    const points = [...pointsOn(m, LEG)];
    const [now, tip] = [posed(m, at, points), posed(m, at.map((x, i) => x + normals[i]! / 100), points)];
    for (const v of points) {
      const [from, way] = [now.get(v)!, tip.get(v)!.subtract(now.get(v)!).normalize()];
      const over = Math.min(...meets(skin, from, way).filter((t) => t > OVER[0]));
      if (over < OVER[1] && !meets(cloth, from, way).some((t) => t > OVER[0] && t < over)) out++;
    }
  }
  return out;
};

/** The bent crotch is out by a corner or two, between the thighs; before it was at up to 29 points of the trousers. */
const FEW = 4;

describe("the skin of the legs under the trousers (G-2238)", () => {
  it.each(["ganger", "kaito", "kurosawa", "goro", "mori"])("%s: in a kick none of it is out through them, down and getting up next to none", async (cast) => {
    const d = await s.dressed(cast, 1, true);
    s.go(d, {}, 10);
    startSwing(d.rig, 1, 0.3, 0.3, { move: "kick" });
    let foot = 0;
    for (let i = 0; i < 4; i++) {
      s.go(d, {}, 3);
      foot = Math.max(foot, ...d.legs.map((l) => worldOf(l[2]!).y));
      expect(outOf(d), `the kick, look ${i}`).toBe(0);
    }
    expect(foot, "it does kick").toBeGreaterThan(0.6);
    s.go(d, {}, 34);
    startStagger(d.rig, MELEE_KNOCKDOWN);
    s.go(d, {}, 48);
    for (let i = 0; i < 5; i++) {
      s.go(d, {}, 12);
      expect(outOf(d), `getting up, look ${i}`).toBeLessThan(FEW);
    }
    s.leave(d);
  });
});
