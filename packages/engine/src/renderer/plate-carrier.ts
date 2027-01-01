import { type AbstractMesh, type Bone, Matrix, type Mesh, MeshClass, type Scene, type TransformNode, Vector3, VertexBuffer, VertexData } from "../babylon";
import { type Frame, clothOf, hangWith } from "./model-apron";
import { toonSourceOf } from "./model-library";
import { FIGURE, type PlateCloth, plateOver } from "./plate-geometry";

/*
 * The ballistic vest on a model (`vest-plate`, G-870): reads the model's top and the skin round it at rest in the measures of
 * `plate-geometry.ts` and puts the carrier built there on the model's skeleton, painted by vertex colour.
 */

/** The bones a plate hangs on: the back and the chest, not the collar bones, which turn into it as she runs (G-2252), nor what swings on the chest. */
const TRUNK = /spine|chest|hips/i;

const trunkOf = (bone: Bone | null): number | null => {
  for (let at = bone; at; at = at.getParent()) if (TRUNK.test(at.name)) return at.getIndex();
  return null;
};

/** The meshes' triangles in the figure's frame, her height `FIGURE`. */
const readCloth = (meshes: readonly Mesh[], f: Frame): PlateCloth => {
  const positions: number[] = [];
  const indices: number[] = [];
  const skins: { readonly start: number; readonly bones: ArrayLike<number>; readonly weights: ArrayLike<number> }[] = [];
  const scale = FIGURE / f.height;
  const [across, ahead] = [Vector3.Dot(f.centre, f.right), Vector3.Dot(f.centre, f.forward)];
  const p = Vector3.Zero();
  for (const m of meshes) {
    const [pos, idx, bones, weights] = [m.getVerticesData(VertexBuffer.PositionKind), m.getIndices(), m.getVerticesData(VertexBuffer.MatricesIndicesKind), m.getVerticesData(VertexBuffer.MatricesWeightsKind)];
    if (!pos || !idx || !bones || !weights) continue;
    const start = positions.length / 3;
    const world = m.computeWorldMatrix(true);
    for (let i = 0; i < pos.length; i += 3) {
      Vector3.TransformCoordinatesFromFloatsToRef(pos[i]!, pos[i + 1]!, pos[i + 2]!, world, p);
      positions.push((Vector3.Dot(p, f.right) - across) * scale, (p.y - f.up) * scale, (Vector3.Dot(p, f.forward) - ahead) * scale);
    }
    for (const i of idx) indices.push(start + i);
    skins.push({ start, bones, weights });
  }
  const trunk = meshes[0]!.skeleton!.bones.map(trunkOf);
  return {
    positions,
    indices,
    bones: (v) => {
      const { start, bones, weights } = skins.filter((s) => s.start <= v).at(-1)!;
      const at = (v - start) * 4;
      // The clothes' weights sum up to more than one (`npr/cloth-dent.ts`); a plate does not give way.
      const sum = weights[at]! + weights[at + 1]! + weights[at + 2]! + weights[at + 3]! || 1;
      return [0, 1, 2, 3].flatMap((k) => {
        const bone = trunk[bones[at + k]!] ?? null;
        return bone === null ? [] : [[bone, weights[at + k]! / sum] as const];
      });
    },
  };
};

/** The ballistic vest over a dressed model's top, or null when the model has none to lie on. */
export const buildPlate = (scene: Scene, name: string, meshes: readonly AbstractMesh[], body: TransformNode): Mesh | null => {
  const cloth = clothOf(meshes, body, false);
  if (!cloth) return null;
  const { into, frame: f } = cloth;
  const skin = meshes.filter((m): m is Mesh => m instanceof MeshClass && m.skeleton === into.skeleton && toonSourceOf(m)?.source.part === "skin" && m.getTotalVertices() > 0);
  const shape = plateOver(readCloth([...cloth.meshes, ...skin], f));
  if (!shape) return null;
  const scale = f.height / FIGURE;
  const toInto = Matrix.Invert(into.computeWorldMatrix(true));
  const middle = new Vector3(f.centre.x, f.up, f.centre.z);
  const turn = ([x, y, z]: readonly [number, number, number]): Vector3 => f.right.scale(x).addInPlaceFromFloats(0, y, 0).addInPlace(f.forward.scale(z));
  const points = (list: readonly number[], put: (v: Vector3) => Vector3): number[] => {
    const out: number[] = [];
    for (let i = 0; i < list.length; i += 3) out.push(...put(turn([list[i]!, list[i + 1]!, list[i + 2]!])).asArray());
    return out;
  };
  const data = new VertexData();
  data.positions = points(shape.positions, (v) => Vector3.TransformCoordinates(v.scaleInPlace(scale).addInPlace(middle), toInto));
  data.normals = points(shape.normals, (v) => Vector3.TransformNormal(v, toInto).normalize());
  // A file's mirrored root turns the triangles over (glTF).
  data.indices = toInto.determinant() < 0 ? shape.indices.map((_, i, all) => all[i - (i % 3) + (2 - (i % 3))]!) : shape.indices;
  data.colors = shape.colours;
  data.matricesIndices = shape.bones;
  data.matricesWeights = shape.shares;
  const plate = new MeshClass(name, scene);
  data.applyToMesh(plate);
  hangWith(plate, into);
  plate.numBoneInfluencers = 4;
  return plate;
};
