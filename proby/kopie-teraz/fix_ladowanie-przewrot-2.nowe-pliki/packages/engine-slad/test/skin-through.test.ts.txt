import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type AbstractMesh, type Mesh, Vector3, VertexBuffer } from "../src/babylon";
import { buildCivilian } from "../src/renderer/characters";
import { Skin, middleOf } from "../src/renderer/cloth-room";
import { filedOf } from "../src/renderer/filed-mesh";
import { type CharacterModelSpec, toonSourceOf } from "../src/renderer/model-library";
import { worldOf } from "./arm-scene";
import { GAME, dressed } from "./boots-cast";
import { posesOf } from "./cloth-left";
import { disposeModelScenes } from "./game-models";
import { weightsOf } from "./weights-of";

/*
 * The skin of a hip or a thigh does not come out through the trousers or the skirt right under the hem of the top while
 * the figure walks, runs and sprints (G-2110): told on the drawn triangles, level out from the hips.
 */

/** Looked at so far under the top's hem (m). */
const UNDER = 0.12;
/** Skin so far out through the cloth is seen, further than the second is another thing: the other leg, a hand (m). */
const SEEN = [0.0015, 0.06] as const;
/** The cast by the clothes they have there, and the passers-by in a skirt and in trousers. */
const WHO: readonly (readonly [string, CharacterModelSpec])[] = [
  ["hina", GAME.cast!["hina"]!], ["kurosawa", GAME.cast!["kurosawa"]!], ["ume", GAME.cast!["ume"]!],
  ["a passer-by in a skirt", GAME.pools!.civilian![0]!], ["one in trousers", GAME.pools!.civilian![2]!], ["another", GAME.pools!.civilian![3]!],
];

const partsOf = (meshes: readonly AbstractMesh[], part: string): Mesh[] => meshes.filter((m) => toonSourceOf(m)?.source.part === part) as Mesh[];
/** The points of a mesh as it is posed, `only` these. */
const posed = (mesh: Mesh, only: Iterable<number>): Float64Array => {
  const [at, bones, weights, poses] = [mesh.getVerticesData(VertexBuffer.PositionKind)!, mesh.getVerticesData(VertexBuffer.MatricesIndicesKind)!, weightsOf(mesh)!, posesOf(mesh, mesh.skeleton!)];
  const out = new Float64Array(at.length);
  const [p, q] = [new Vector3(), new Vector3()];
  for (const v of only) {
    Vector3.FromArrayToRef(at, v * 3, p);
    for (let k = v * 4; k < v * 4 + 4; k++) {
      const pose = poses[bones[k]!];
      if (weights[k]! <= 0 || !pose) continue;
      Vector3.TransformCoordinatesToRef(p, pose, q);
      for (const [i, c] of [q.x, q.y, q.z].entries()) out[v * 3 + i]! += c * weights[k]!;
    }
  }
  return out;
};
const clothOf = (meshes: readonly Mesh[], points: (m: Mesh) => ArrayLike<number>): Skin => {
  const cloth = new Skin();
  for (const m of meshes) cloth.add({ at: points(m), bones: [], weights: [], triangles: m.getIndices()! });
  return cloth;
};
/** How far the point is out through the cloth, level from the middle: 0 under it, and where there is none within reach. */
const outBy = (cloth: Skin, [x, y, z]: readonly [number, number, number], [mx, mz]: readonly [number, number]): number => {
  const long = Math.hypot(x - mx, z - mz) || 1;
  const [dx, dz] = [(x - mx) / long, (z - mz) / long];
  if (cloth.from(x, y, z, dx, dz, 1) < 1) return 0;
  const back = cloth.from(x, y, z, -dx, -dz, 1);
  return back > 0 && back < SEEN[1] ? back : 0;
};

beforeAll(async () => void (await dressed(GAME.cast!["mei"]!, buildCivilian, 0, "nothing")), 20_000);
afterAll(() => disposeModelScenes());

describe("the skin right under the top's hem", () => {
  it.each(WHO)("%s: under the clothes at every step", async (_, spec) => {
    const d = await dressed(spec, buildCivilian, 0, "nothing");
    const drawn = d.rig.root.getChildMeshes().filter((m) => m.isEnabled() && m.skeleton && m.getTotalVertices() > 0 && !/Face|Hair/.test(m.name));
    const [legs, tops, skins] = [partsOf(drawn, "legs"), partsOf(drawn, "torso"), partsOf(drawn, "skin")];
    const middle = middleOf(legs[0]!.skeleton!);
    const own = (m: Mesh): ArrayLike<number> => m.getVerticesData(VertexBuffer.PositionKind)!;
    const [below, over] = [clothOf(legs, own), clothOf(tops, own)];
    // The file's own skin there, and what of it is drawn: under trousers none of the legs' is (G-2238).
    const there = skins.map((m) => {
      const at = own(m);
      return [m, [...new Set(Array.from(filedOf(m).triangles!))].filter((v) => {
        const [x, y, z] = [at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!];
        const long = Math.hypot(x - middle[0], z - middle[1]) || 1;
        const covers = (cloth: Skin, up: number): boolean => cloth.from(x, y + up, z, (x - middle[0]) / long, (z - middle[1]) / long, 1) < 1;
        return covers(below, 0) && Array.from({ length: UNDER * 100 }, (_, i) => i / 100).some((up) => covers(over, up));
      })] as const;
    });
    expect(there.reduce((sum, [, vs]) => sum + vs.length, 0)).toBeGreaterThan(50);
    const watched = there.map(([m, vs]) => {
      const now = new Set(m.getIndices()!);
      return [m, vs.filter((v) => now.has(v))] as const;
    });
    const hips = legs[0]!.skeleton!.bones.find((b) => /_C_Hips$/.test(b.name))!.getTransformNode()!;
    for (const speed of [1.4, 3.5, 5.5]) {
      for (let i = 0; i < 30; i++) d.frame(speed);
      for (let look = 0; look < 11; look++) {
        for (let i = 0; i < 4; i++) d.frame(speed);
        const points = new Map([...legs, ...tops].map((m) => [m, posed(m, new Set(m.getIndices()!))]));
        const cloth = clothOf([...legs, ...tops], (m) => points.get(m)!);
        const at = Vector3.TransformCoordinates(worldOf(hips), legs[0]!.getWorldMatrix().clone().invert());
        for (const [m, vs] of watched) {
          const p = posed(m, vs);
          for (const v of vs) expect(outBy(cloth, [p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!], [at.x, at.z]), `${speed} m/s, look ${look}, point ${v}`).toBeLessThan(SEEN[0]);
        }
      }
    }
  });
});
