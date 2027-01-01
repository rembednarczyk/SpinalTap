import type { AppearanceDescriptor } from "@seki/core";
import { type AbstractMesh, GeometryClass, Matrix, type Mesh, MeshClass, Quaternion, type Scene, type TransformNode, Vector3, VertexBuffer, SubMesh } from "../babylon";
import { normaliseBoneName } from "./bone-names";
import { type CarryFigure, type CarryKit, type Carried, type Hung, kitOf, layCarry } from "./carry-fit";
import type { Stuff } from "./carry-shapes";
import { CarrySurface } from "./carry-surface";
import { toonSourceOf } from "./model-library";

/**
 * Belts, holsters and slings on a dressed model (ADR-0132 E14i), a look only: under every weapon put away, and empty
 * while it is in the hand. They are more triangles of the trousers' own mesh, on its skeleton and in its material, so a
 * figure takes as many draw calls as without them. Each part takes its colour from a place of the trousers' texture.
 */

/** A weapon's place on a bone: its node goes under the bone, turned and moved so. */
export interface HungOn {
  readonly bone: TransformNode;
  readonly position: Vector3;
  readonly turn: Quaternion;
  readonly scaling: Vector3;
}

export interface Gear {
  readonly hip: HungOn | null;
  readonly melee: HungOn | null;
  readonly back: HungOn | null;
}

/** Places of one even colour in the trousers' textures: VRoid's leather and its belt's white buckle, and the generator's cloth and steel. */
const VROID: Readonly<Record<Stuff, readonly [number, number]>> = { strap: [0.18, 0.102], leather: [0.2939, 0.1143], metal: [0.475, 0.05], dark: [0.008, 0.02] };
const GENERATED: Readonly<Record<Stuff, readonly [number, number]>> = { strap: [0.18, 0.345], leather: [0.164, 0.742], metal: [0.525, 0.56], dark: [0.945, 0.82] };

/** A file's figure of VRoid has one vertex buffer for all its clothes; a part of the generator's has its own, smaller. */
const VROID_VERTICES = 5000;

interface Made {
  readonly geometry: GeometryClass;
  readonly carried: Carried;
  readonly toMesh: Matrix;
}

/** A stretch of a geometry a mesh draws: its material, vertices and indices (from, how many). */
type Drawn = readonly [number, number, number, number, number];

/** Gives a mesh a geometry and the stretches of it to draw: a mesh that had another keeps the stretches of that one. */
const draw = (mesh: Mesh, geometry: GeometryClass, parts: readonly Drawn[]): void => {
  geometry.applyToMesh(mesh);
  mesh.releaseSubMeshes();
  for (const part of parts) new SubMesh(...part, mesh);
};

interface Worn {
  readonly host: Mesh;
  readonly bare: GeometryClass;
  /** What of it the trousers drew. */
  readonly drawn: readonly Drawn[];
  readonly made: Made;
}

const isLegs = (m: AbstractMesh): m is Mesh => m instanceof MeshClass && m.skeleton !== null && toonSourceOf(m)?.source.part === "legs" && m.getTotalVertices() > 0;

const isGarment = (m: AbstractMesh): boolean => (m.metadata as { garmentAsset?: string } | null)?.garmentAsset !== undefined;

/** One bone's place at rest in the mesh's measures. */
const restOf = (host: Mesh, name: string): { readonly bone: number; readonly at: Vector3 } | null => {
  const bone = host.skeleton!.bones.findIndex((b) => normaliseBoneName(b.name) === name);
  return bone < 0 ? null : { bone, at: Matrix.Invert(host.skeleton!.bones[bone]!.getAbsoluteInverseBindMatrix()).getTranslation() };
};

const CHEST = ["cupperchest", "cchest", "cspine"] as const;
const chestOf = (host: Mesh) => CHEST.map((n) => restOf(host, n)).find((b) => b !== null) ?? null;

const figureOf = (host: Mesh, toBody: Matrix, coat: boolean): CarryFigure | null => {
  const [hips, armR, armL, chest] = [restOf(host, "chips"), restOf(host, "rupperarm"), restOf(host, "lupperarm"), chestOf(host)];
  if (!hips || !armR || !armL || !chest) return null;
  const to = (p: Vector3) => Vector3.TransformCoordinates(p, toBody);
  const arms = [to(armR.at), to(armL.at)].sort((a, b) => b.x - a.x);
  return { hips: to(hips.at), armR: arms[0]!, armL: arms[1]!, coat, onHips: new Map([[hips.bone, 1]]), onChest: new Map([[chest.bone, 1]]) };
};

/** The trousers' own vertices that they draw, with the gear's after them, as one geometry. */
const geometryWith = (scene: Scene, host: Mesh, { shape }: Carried, toMesh: Matrix): GeometryClass => {
  const indices = host.getIndices()!;
  const own = new Map<number, number>();
  const drawn = Array.from(indices, (v) => {
    const known = own.get(v);
    if (known !== undefined) return known;
    own.set(v, own.size);
    return own.size - 1;
  });
  const from = [...own.keys()];
  const at = shape.at.map((p) => Vector3.TransformCoordinates(p, toMesh));
  const out = shape.out.map((n) => Vector3.TransformNormal(n, toMesh).normalize());
  const places = host.getTotalVertices() > VROID_VERTICES ? VROID : GENERATED;
  const shares = shape.on.map((on) => [...on].concat([[0, 0], [0, 0], [0, 0], [0, 0]]).slice(0, 4));
  const added: Readonly<Record<string, (i: number, k: number) => number>> = {
    [VertexBuffer.PositionKind]: (i, k) => at[i]!.asArray()[k]!,
    [VertexBuffer.NormalKind]: (i, k) => out[i]!.asArray()[k]!,
    [VertexBuffer.UVKind]: (i, k) => places[shape.stuff[i]!][k as 0 | 1],
    [VertexBuffer.MatricesIndicesKind]: (i, k) => shares[i]![k]![0]!,
    [VertexBuffer.MatricesWeightsKind]: (i, k) => shares[i]![k]![1]!,
    [VertexBuffer.ColorKind]: () => 1,
  };
  const geometry = new GeometryClass(`${host.name}-carry`, scene);
  for (const kind of host.getVerticesDataKinds()) {
    const buffer = host.getVertexBuffer(kind)!;
    const data = host.getVerticesData(kind)!;
    const size = buffer.getSize();
    const put = added[kind] ?? (() => 0);
    const all = new Float32Array((from.length + at.length) * size);
    from.forEach((v, i) => { for (let k = 0; k < size; k++) all[i * size + k] = data[v * size + k]!; });
    for (let i = 0; i < at.length; i++) for (let k = 0; k < size; k++) all[(from.length + i) * size + k] = put(i, k);
    geometry.setVerticesData(kind, all, false, size);
  }
  const around = turnOf(host);
  const faces = shape.faces.flatMap(([a, b, c]) => {
    const way = Vector3.Dot(Vector3.Cross(at[b]!.subtract(at[a]!), at[c]!.subtract(at[a]!)), out[a]!.add(out[b]!).add(out[c]!));
    return (way < 0 ? [a, c, b] : [a, b, c]).map((v) => v + from.length);
  });
  geometry.setIndices([...drawn, ...(around < 0 ? faces.map((_, i) => faces[i - (i % 3) + [0, 2, 1][i % 3]!]!) : faces)], from.length + at.length);
  return geometry;
};

/** Which way a mesh's triangles go round against its normals. */
const turnOf = (mesh: Mesh): number => {
  const [at, up, ix] = [mesh.getVerticesData(VertexBuffer.PositionKind)!, mesh.getVerticesData(VertexBuffer.NormalKind)!, mesh.getIndices()!];
  const v = (of: ArrayLike<number>, i: number) => new Vector3(of[i * 3]!, of[i * 3 + 1]!, of[i * 3 + 2]!);
  let sum = 0;
  for (let i = 0; i + 2 < ix.length; i += 3) {
    const a = v(at, ix[i]!);
    sum += Math.sign(Vector3.Dot(Vector3.Cross(v(at, ix[i + 1]!).subtract(a), v(at, ix[i + 2]!).subtract(a)), v(up, ix[i]!)));
  }
  return Math.sign(sum) || 1;
};

export class CarryGear {
  private readonly worn = new Map<object, Worn>();
  /** What the figures of one file and one outfit share, by the trousers' geometry of the file. */
  private readonly made = new WeakMap<GeometryClass, Map<string, Made>>();

  constructor(private readonly scene: Scene, private readonly lite = false) {}

  /**
   * Puts on what the look's weapons are carried in, over `clothes` (the model's and the garments' that show); null where
   * there is nothing to carry or nothing to hang it on. The trousers must be as their file has them (`takeOff` first).
   */
  wear(who: object, look: AppearanceDescriptor, clothes: readonly AbstractMesh[], body: TransformNode): Gear | null {
    this.takeOff(who);
    const kit = kitOf(look);
    const host = clothes.find(isLegs);
    const bare = host?.geometry;
    if (!kit || !host || !bare) return null;
    const made = this.makeFor(host, bare, kit, clothes, body);
    if (!made) return null;
    const { minimum, maximum } = host.getBoundingInfo();
    const drawn = host.subMeshes.map((p) => [p.materialIndex, p.verticesStart, p.verticesCount, p.indexStart, p.indexCount] as const);
    draw(host, made.geometry, [[0, 0, made.geometry.getTotalVertices(), 0, made.geometry.getTotalIndices()]]);
    const box = host.getBoundingInfo();
    host.buildBoundingInfo(Vector3.Minimize(minimum, box.minimum), Vector3.Maximize(maximum, box.maximum), host.worldMatrixFromCache);
    this.worn.set(who, { host, bare, drawn, made });
    const hang = (h: Hung | null) => h && this.hungOn(host, h, made.toMesh);
    return { hip: hang(made.carried.hip), melee: hang(made.carried.melee), back: hang(made.carried.back) };
  }

  /** The trousers as their file has them again. */
  takeOff(who: object): void {
    const w = this.worn.get(who);
    if (!w) return;
    this.worn.delete(who);
    if (w.host.isDisposed()) return;
    const { minimum, maximum } = w.host.getBoundingInfo();
    draw(w.host, w.bare, w.drawn);
    w.host.buildBoundingInfo(minimum, maximum, w.host.worldMatrixFromCache);
  }

  /** Triangles of the gear a figure wears. */
  trianglesOf(who: object): number {
    return this.worn.get(who)?.made.carried.shape.faces.length ?? 0;
  }

  private makeFor(host: Mesh, bare: GeometryClass, kit: CarryKit, clothes: readonly AbstractMesh[], body: TransformNode): Made | null {
    body.computeWorldMatrix(true);
    const fromWorld = Matrix.Invert(body.getWorldMatrix());
    const toBody = host.computeWorldMatrix(true).multiply(fromWorld);
    const key = JSON.stringify([kit, clothes.filter((m) => m.name !== host.name).map((m) => m.getTotalIndices()), toBody.getRow(1)!.length().toFixed(3)]);
    const known = this.made.get(bare) ?? new Map<string, Made>();
    this.made.set(bare, known);
    const before = known.get(key);
    if (before && !before.geometry.isDisposed()) return before;
    const figure = figureOf(host, toBody, clothes.some((m) => isGarment(m)));
    if (!figure) return null;
    const surface = new CarrySurface();
    for (const m of clothes) surface.read(m, m.computeWorldMatrix(true).multiply(fromWorld), isGarment(m));
    const carried = layCarry(surface, kit, figure, this.lite);
    if (carried.shape.faces.length === 0) return null;
    const toMesh = Matrix.Invert(toBody);
    const made = { geometry: geometryWith(this.scene, host, carried, toMesh), carried, toMesh };
    known.set(key, made);
    return made;
  }

  /** From the body's measures at rest to the bone's own: there the weapon goes with the gear made round it. */
  private hungOn(host: Mesh, { at, on }: Hung, toMesh: Matrix): HungOn | null {
    const rest = on === "hips" ? restOf(host, "chips") : chestOf(host);
    const bone = rest && host.skeleton!.bones[rest.bone];
    const node = bone?.getTransformNode();
    if (!bone || !node) return null;
    const [scaling, turn, position] = [new Vector3(), new Quaternion(), new Vector3()];
    at.multiply(toMesh).multiply(bone.getAbsoluteInverseBindMatrix()).decompose(scaling, turn, position);
    return { bone: node, position, turn, scaling };
  }
}
