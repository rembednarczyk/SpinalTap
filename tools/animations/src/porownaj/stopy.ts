import { type AbstractMesh, Vector3 } from "../../../../packages/engine/src/babylon.ts";

/* Where the hands and the boots of a figure are, from its skin (G-2252). */

const skins = new WeakMap<AbstractMesh, Map<string, number[]>>();
/** Corners held for more than half by the hand or the foot of a side. */
const cornersOf = (m: AbstractMesh, part: string): number[] => {
  let of = skins.get(m);
  if (!of) skins.set(m, (of = new Map()));
  let list = of.get(part);
  if (list) return list;
  const [j, w] = [m.getVerticesData("matricesIndices"), m.getVerticesData("matricesWeights")];
  const [kind, side] = part.split("|") as ["hand" | "foot", string];
  const names = kind === "hand" ? new RegExp(`_${side}_(Hand|Thumb|Index|Middle|Ring|Little)`) : new RegExp(`_${side}_(Foot|ToeBase)`);
  list = [];
  if (j && w && m.skeleton) for (let v = 0; v < m.getTotalVertices(); v++) if ([0, 1, 2, 3].reduce((s, k) => s + (names.test(m.skeleton!.bones[j[v * 4 + k]!]!.name) ? w[v * 4 + k]! : 0), 0) > 0.5) list.push(v);
  of.set(part, list);
  return list;
};
/** The lowest corner of a hand or a foot of the figure, as skinned now (cm). */
export const lowest = (meshes: readonly AbstractMesh[], part: "hand" | "foot", side: "L" | "R"): [number, number, number] => {
  const best = new Vector3(0, Infinity, 0);
  for (const m of meshes) {
    const list = cornersOf(m, `${part}|${side}`);
    if (list.length === 0) continue;
    m.computeWorldMatrix(true);
    m.skeleton!.prepare(true);
    const at = m.getPositionData(true, true)!;
    for (const v of list) { const p = Vector3.TransformCoordinates(new Vector3(at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!), m.getWorldMatrix()); if (p.y < best.y) best.copyFrom(p); }
  }
  return [best.x, best.y, best.z].map((v) => Math.round(v * 1000) / 10) as [number, number, number];
};
