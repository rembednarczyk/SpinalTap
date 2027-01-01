import { Surface } from "../../../tools/character-preview/src/measure/surface";
import { type AbstractMesh, type Matrix, type TransformNode, Vector3, VertexBuffer } from "../src/babylon";
import { DENT_FLAG, DENT_SCALE } from "../src/npr/cloth-dent";
import { normaliseBoneName } from "../src/renderer/model-rig";
import { weightsOf } from "./weights-of";

/*
 * Where a dressed figure's hands and forearms are against its body and clothes (G-2011), measured on the meshes
 * as skinned: how deep the deepest point of an arm is in each part it is not of, and how far the nearest one is off.
 */

export type ArmPart = "hand" | "fore";
export interface Reading {
  /** The arm is inside a part of the body or the clothes by this much (m), 0 clear of them all, and that part's mesh. */
  readonly depth: number;
  readonly into: string;
  /** The mesh of the arm's point that is the deepest. */
  readonly of: string;
  /** How far the arm is from the body and the clothes (m), 0 inside them. */
  readonly gap: number;
}

interface Corner { readonly bones: readonly TransformNode[]; readonly inv: readonly Matrix[]; readonly weights: readonly number[]; readonly at: Vector3; /** How far it may give way under an arm (m), written into its weights. */ readonly room: number }
interface Piece { readonly mesh: AbstractMesh; readonly name: string; readonly corners: readonly Corner[]; readonly indices: Uint32Array; /** The corners its body triangles use, each once. */ readonly used: readonly number[]; /** Its triangles go round the front (b - a) x (c - a) as the file has them, 1, or the other way, -1. */ readonly turn: number; /** Whose loose sleeve each body triangle hangs of (`J_Sec_R_LowerArm`), left 0, right 1, and -1 of none. */ readonly sleeves: Int8Array }
interface Arm { readonly side: 0 | 1; readonly part: ArmPart; readonly points: readonly (readonly [Piece, number])[]; /** Pairs of `points`, the arm's edges. */ readonly edges: readonly (readonly [number, number])[]; /** By piece of the body, the triangle each of `points` was the nearest to when last looked at. */ readonly near: Map<string, Int32Array> }

/** Moves a point of the mesh with so much room (m) as the clothes give way to the arms. */
export type Pressed = (mesh: AbstractMesh, at: Vector3, room: number) => Vector3;

/** A shell over the clothes (an apron, a vest, a shawl, a long skirt) has no inside: an arm is through it where one of its edges crosses it. */
const SHELL = /-v-/;

/** What a bone is of: an arm's hand or forearm (left 0, right 1), the rest of an arm or the head (left out), or the body. */
const kindOf = (bone: string): { side: 0 | 1; part: ArmPart } | "none" | "body" => {
  const arm = /^([lr])(lowerarm|hand|thumb|index|middle|ring|little)/.exec(bone);
  if (arm) return { side: arm[1] === "l" ? 0 : 1, part: arm[2] === "lowerarm" ? "fore" : "hand" };
  return /upperarm|shoulder|head|neck|hair|eye|face|sleeve/.test(bone) ? "none" : "body";
};

/** The side of a loose sleeve's own spring bone over the forearm, -1 of any other. */
const sleeveOf = (bone: string): number => [/sec_?l_?lowerarm/i, /sec_?r_?lowerarm/i].findIndex((r) => r.test(bone));

/** Works out a node and all it hangs on anew, but for those `done` already in this pose: one set for many nodes, or each works out the whole spine again. */
export const fresh = (n: TransformNode, done: Set<TransformNode>): void => {
  if (done.has(n)) return;
  if (n.parent) fresh(n.parent as TransformNode, done);
  n.computeWorldMatrix(true);
  done.add(n);
};

/** Which way its triangles go round, by its normals. */
const turnOf = (mesh: AbstractMesh): number => {
  const [at, up, ix] = [mesh.getVerticesData(VertexBuffer.PositionKind)!, mesh.getVerticesData(VertexBuffer.NormalKind)!, mesh.getIndices()!];
  const v = (from: ArrayLike<number>, i: number): Vector3 => new Vector3(from[i * 3]!, from[i * 3 + 1]!, from[i * 3 + 2]!);
  let sum = 0;
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i]!, ix[i + 1]!, ix[i + 2]!];
    sum += Vector3.Dot(Vector3.Cross(v(at, b).subtract(v(at, a)), v(at, c).subtract(v(at, a))), v(up, a).add(v(up, b)).add(v(up, c)));
  }
  return Math.sign(sum) || 1;
};

const cornersOf = (mesh: AbstractMesh, used: readonly number[]): Corner[] => {
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind)!;
  // A sheet on chains has eight bones a point, its second four in buffers of their own.
  const fours = ([[VertexBuffer.MatricesIndicesKind, VertexBuffer.MatricesWeightsKind], [VertexBuffer.MatricesIndicesExtraKind, VertexBuffer.MatricesWeightsExtraKind]] as const).flatMap(([j, w]) => {
    const [ix, ws] = [mesh.getVerticesData(j), w === VertexBuffer.MatricesWeightsKind ? weightsOf(mesh) : mesh.getVerticesData(w)];
    return ix && ws ? [[ix, ws] as const] : [];
  });
  const own = mesh.skeleton?.bones;
  const raw = mesh.getVerticesData(VertexBuffer.MatricesWeightsKind);
  return used.map((v) => {
    const room = raw ? Math.max(0, (raw[v * 4]! + raw[v * 4 + 1]! + raw[v * 4 + 2]! + raw[v * 4 + 3]! - DENT_FLAG) / DENT_SCALE) : 0;
    const at = new Vector3(pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!);
    if (!own || fours.length === 0) return { bones: [], inv: [], weights: [], at, room: 0 };
    const by = fours.flatMap(([ix, ws]) => [0, 1, 2, 3].map((k) => [ix[v * 4 + k]!, ws[v * 4 + k]!] as const)).filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1]);
    const bones = by.map(([j]) => own[j]!);
    return { bones: bones.map((b) => b.getTransformNode()!), inv: bones.map((b) => b.getAbsoluteInverseBindMatrix()), weights: by.map(([, w]) => w), at, room };
  });
};

/** A forearm is this thick at most from its middle (m): what a loose sleeve has over it gives way to the body. */
const LIMB = 0.045;

/** Moves the points further than `LIMB` from the line of the elbow and the wrist in to it. */
const pressSleeve = (at: readonly Vector3[], [elbow, wrist]: readonly [TransformNode, TransformNode]): void => {
  const from = elbow.getWorldMatrix().getTranslation();
  const along = wrist.getWorldMatrix().getTranslation().subtract(from).normalize();
  for (const p of at) {
    const on = from.add(along.scale(Vector3.Dot(p.subtract(from), along)));
    const off = p.subtract(on);
    if (off.length() > LIMB) p.copyFrom(on.add(off.normalize().scale(LIMB)));
  }
};

/** How far a point is from the box of `[lowest, highest]`, 0 inside it. */
const offBox = (p: Vector3, [lo, hi]: readonly [Vector3, Vector3]): number =>
  Math.hypot(Math.max(0, lo.x - p.x, p.x - hi.x), Math.max(0, lo.y - p.y, p.y - hi.y), Math.max(0, lo.z - p.z, p.z - hi.z));

export class ArmClearance {
  private constructor(
    private readonly body: readonly Piece[],
    private readonly arms: readonly Arm[],
    private readonly nodes: ReadonlySet<TransformNode>,
    /** Each side's elbow and wrist. */
    private readonly joints: readonly [readonly [TransformNode, TransformNode], readonly [TransformNode, TransformNode]],
    /** Where cloth with so much room is once it has given way, from where its bones have it in the scene; unset: it is stiff. */
    private readonly pressed?: Pressed,
  ) {}

  /** `meshes`: what is drawn of the figure; `skip`: what of it is not looked at (a gun in the hand); `pressed`: the clothes give way to the arms (`dented.ts`). */
  static of(meshes: readonly AbstractMesh[], prefix: string, skip: (mesh: AbstractMesh) => boolean = () => false, pressed?: Pressed): ArmClearance {
    const body: Piece[] = [];
    const arms = ([0, 1] as const).flatMap((side) => (["hand", "fore"] as const).map((part) => ({ side, part, points: [] as [Piece, number][], edges: [] as [number, number][], near: new Map<string, Int32Array>() })));
    const nodes = new Set<TransformNode>();
    for (const mesh of meshes) {
      const triangles = mesh.getIndices();
      if (!triangles || mesh.getTotalVertices() === 0 || skip(mesh)) continue;
      const used = [...new Set(triangles)];
      const corners = cornersOf(mesh, used);
      const to = new Map(used.map((v, i) => [v, i]));
      const kinds = corners.map((c) => (c.bones[0] ? kindOf(normaliseBoneName(c.bones[0].name, prefix)) : "body"));
      const kept: number[] = [];
      const sleeves: number[] = [];
      const hangs = corners.map((c) => (c.bones[0] ? sleeveOf(c.bones[0].name) : -1));
      for (let i = 0; i < triangles.length; i += 3) {
        const t = [0, 1, 2].map((k) => to.get(triangles[i + k]!)!);
        if (t.every((v) => kinds[v] === "body")) {
          kept.push(...t);
          sleeves.push(t.every((v) => hangs[v] === hangs[t[0]!]) ? hangs[t[0]!]! : -1);
        }
      }
      const piece: Piece = { mesh, name: mesh.name, corners, indices: Uint32Array.from(kept), used: [...new Set(kept)], turn: turnOf(mesh), sleeves: Int8Array.from(sleeves) };
      if (kept.length > 0) body.push(piece);
      const placed = new Map<number, number>();
      const armOf = (i: number) => {
        const k = kinds[i]!;
        return typeof k === "string" ? undefined : arms.find((a) => a.side === k.side && a.part === k.part);
      };
      // The file has a point twice at a seam of the texture: one of them is where both are.
      const twins = new Map<string, number>();
      const boneIds = new Map<TransformNode, number>();
      const idOf = (b: TransformNode): number => boneIds.get(b) ?? boneIds.set(b, boneIds.size).get(b)!;
      kinds.forEach((_, i) => {
        const arm = armOf(i);
        if (!arm) return;
        const { at, bones, weights, room } = corners[i]!;
        const key = [at.x, at.y, at.z, room, ...bones.map(idOf), ...weights].join();
        const known = twins.get(key);
        placed.set(i, known ?? arm.points.push([piece, i]) - 1);
        if (known === undefined) twins.set(key, placed.get(i)!);
      });
      const drawn = new Set<string>();
      for (let i = 0; i < triangles.length; i++) {
        const [a, b] = [to.get(triangles[i]!)!, to.get(triangles[i % 3 === 2 ? i - 2 : i + 1]!)!];
        const arm = armOf(a);
        if (a >= b || !arm || arm !== armOf(b)) continue;
        const edge = [placed.get(a)!, placed.get(b)!] as [number, number];
        const key = `${arm.side} ${arm.part} ${edge.join()}`;
        if (!drawn.has(key)) arm.edges.push(edge);
        drawn.add(key);
      }
      for (const c of corners) for (const b of c.bones) nodes.add(b);
      nodes.add(mesh);
    }
    const joint = (name: RegExp): TransformNode => [...nodes].find((n) => name.test(normaliseBoneName(n.name, prefix)))!;
    return new ArmClearance(body, arms, nodes, [[joint(/^llowerarm$/), joint(/^lhand$/)], [joint(/^rlowerarm$/), joint(/^rhand$/)]], pressed);
  }

  get parts(): readonly string[] {
    return this.body.map((p) => p.name);
  }

  /** Where the last `read` had the points of a part of the body, by their numbers in the mesh: to be held against what the engine draws. */
  pointsOf(name: string): ReadonlyMap<number, Vector3> {
    const piece = this.body.find((p) => p.name === name)!;
    return new Map([...new Set(piece.mesh.getIndices()!)].map((v, i) => [v, this.place(piece, i)]));
  }

  /** From the bind pose to the scene by each inverse bind matrix of a bone, as posed now. */
  private readonly posed = new Map<Matrix, Float64Array>();
  /** Each body piece's surface as last read: its net and its tree serve the next pose too. */
  private readonly last = new Map<Piece, Surface>();

  private skinOf(inv: Matrix, bone: TransformNode): Float64Array {
    const known = this.posed.get(inv);
    if (known) return known;
    const [a, b] = [inv.m, bone.getWorldMatrix().m];
    const out = new Float64Array(12);
    for (let row = 0; row < 4; row++) for (let k = 0; k < 3; k++) out[row * 3 + k] = a[row * 4]! * b[k]! + a[row * 4 + 1]! * b[4 + k]! + a[row * 4 + 2]! * b[8 + k]! + a[row * 4 + 3]! * b[12 + k]!;
    this.posed.set(inv, out);
    return out;
  }

  private place(piece: Piece, i: number, out = new Vector3()): Vector3 {
    const c = piece.corners[i]!;
    if (c.bones.length === 0) return Vector3.TransformCoordinatesToRef(c.at, piece.mesh.getWorldMatrix(), out);
    const { x, y, z } = c.at;
    out.setAll(0);
    for (let k = 0; k < c.bones.length; k++) {
      const m = this.skinOf(c.inv[k]!, c.bones[k]!);
      const w = c.weights[k]!;
      out.x += (x * m[0]! + y * m[3]! + z * m[6]! + m[9]!) * w;
      out.y += (x * m[1]! + y * m[4]! + z * m[7]! + m[10]!) * w;
      out.z += (x * m[2]! + y * m[5]! + z * m[8]! + m[11]!) * w;
    }
    return this.pressed && c.room > 0 ? this.pressed(piece.mesh, out, c.room) : out;
  }

  /** The figure as posed now; each side's hand and forearm. */
  read(): Record<ArmPart, readonly [Reading, Reading]> {
    const surfaces = this.surfaces();
    const [left, leftFore, right, rightFore] = this.arms.map((a) => this.reading(a, surfaces)) as [Reading, Reading, Reading, Reading];
    return { hand: [left, right], fore: [leftFore, rightFore] };
  }

  /** `read`'s hands alone, for a test that asks for nothing else: the forearms are most of an arm's points. */
  hands(): readonly [Reading, Reading] {
    const surfaces = this.surfaces();
    const [left, right] = this.arms.filter((a) => a.part === "hand").map((a) => this.reading(a, surfaces)) as [Reading, Reading];
    return [left, right];
  }

  /** The body's pieces as posed now. */
  private surfaces(): Posed[] {
    const done = new Set<TransformNode>();
    for (const n of this.nodes) fresh(n, done);
    this.posed.clear();
    const mirrored = (p: Piece): boolean => p.turn * (p.corners[0]!.bones[0] ? mirrorOf(p) : p.mesh.getWorldMatrix().determinant()) < 0;
    const at = new Vector3();
    return this.body.map((p, i) => {
      const positions = new Float32Array(p.corners.length * 3);
      const box = [new Vector3(Infinity, Infinity, Infinity), new Vector3(-Infinity, -Infinity, -Infinity)] as const;
      for (const v of p.used) {
        const point = this.place(p, v, at);
        box[0].minimizeInPlace(point);
        box[1].maximizeInPlace(point);
        positions[v * 3] = point.x;
        positions[v * 3 + 1] = point.y;
        positions[v * 3 + 2] = point.z;
      }
      let built: Surface | undefined;
      const build = (): Surface => {
        // Mirrored into the scene, the triangles are turned back so the front stays the front.
        const indices = mirrored(p) ? p.indices.slice() : p.indices;
        if (indices !== p.indices) for (let k = 0; k < indices.length; k += 3) [indices[k + 1], indices[k + 2]] = [indices[k + 2]!, indices[k + 1]!];
        built = new Surface({ positions, indices }, this.last.get(p));
        this.last.set(p, built);
        return built;
      };
      // Made when it is first asked: a piece no arm comes near is only its box.
      return { id: `${i}`, name: p.name, surface: () => built ?? build(), box, shell: !p.mesh.skeleton || SHELL.test(p.name) };
    });
  }

  private reading(a: Arm, surfaces: readonly Posed[]): Reading {
    let [depth, into, of, gap] = [0, "", "", Infinity];
    const at = a.points.map(([piece, i]) => this.place(piece, i));
    if (a.part === "fore") pressSleeve(at, this.joints[a.side]);
    for (const { name, surface } of surfaces.filter((s) => s.shell))
      for (const [i, j] of a.edges) {
        const [p, q] = [at[i]!, at[j]!];
        const d = q.subtract(p);
        const hit = surface().cast([p.x, p.y, p.z], [d.x, d.y, d.z]);
        if (!hit || hit.t > 1) continue;
        const deep = Math.min(surface().nearest(p.x, p.y, p.z)!.distance, surface().nearest(q.x, q.y, q.z)!.distance);
        gap = 0;
        if (deep >= depth) [depth, into, of] = [Math.max(deep, 1e-4), name, a.points[i]![0].name];
      }
    const lastNear = surfaces.map((s) => a.near.get(s.id) ?? a.near.set(s.id, new Int32Array(at.length).fill(-1)).get(s.id)!);
    for (const [k, p] of at.entries()) {
      for (const [i, s] of surfaces.entries()) {
        // No nearer than its box, and in nothing outside it.
        const off = offBox(p, s.box);
        if (off > 0 && off >= gap) continue;
        const near = s.surface().nearest(p.x, p.y, p.z, lastNear[i]![k]!)!;
        lastNear[i]![k] = s.surface().triangle;
        if (s.shell) gap = Math.min(gap, near.distance);
        // Behind the nearest cloth, and out through it on the way aside: over a waistband only the first holds.
        else if (near.outside || near.rim || s.surface().cast([p.x, p.y, p.z], [a.side === 0 ? -1 : 1, 0, 0])?.front !== false) gap = Math.min(gap, near.distance);
        // A forearm inside its own sleeve is in no body.
        else if (a.part !== "fore" || this.body[Number(s.id)]!.sleeves[s.surface().triangle] !== a.side) {
          gap = 0;
          if (near.distance > depth) [depth, into, of] = [near.distance, s.name, a.points[k]![0].name];
        }
      }
    }
    return { depth, into, of, gap };
  }
}

/** A piece of the body as it stands in a pose, and the box round it. */
interface Posed { readonly id: string; readonly name: string; readonly surface: () => Surface; readonly box: readonly [Vector3, Vector3]; readonly shell: boolean }

/** The sign of the skinning of a piece: the file's mirror is on the bones' nodes. */
const mirrorOf = (p: Piece): number => {
  const c = p.corners[0]!;
  return c.inv[0]!.multiply(c.bones[0]!.getWorldMatrix()).determinant();
};
