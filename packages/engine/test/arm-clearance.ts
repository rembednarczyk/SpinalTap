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
interface Piece { readonly mesh: AbstractMesh; readonly name: string; readonly corners: readonly Corner[]; readonly indices: Uint32Array; /** Its triangles go round the front (b - a) x (c - a) as the file has them, 1, or the other way, -1. */ readonly turn: number }
interface Arm { readonly side: 0 | 1; readonly part: ArmPart; readonly points: readonly (readonly [Piece, number])[]; /** Pairs of `points`, the arm's edges. */ readonly edges: readonly (readonly [number, number])[] }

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

const fresh = (n: TransformNode): Matrix => {
  if (n.parent) fresh(n.parent as TransformNode);
  return n.computeWorldMatrix(true);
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
    const arms = ([0, 1] as const).flatMap((side) => (["hand", "fore"] as const).map((part) => ({ side, part, points: [] as [Piece, number][], edges: [] as [number, number][] })));
    const nodes = new Set<TransformNode>();
    for (const mesh of meshes) {
      const triangles = mesh.getIndices();
      if (!triangles || mesh.getTotalVertices() === 0 || skip(mesh)) continue;
      const used = [...new Set(triangles)];
      const corners = cornersOf(mesh, used);
      const to = new Map(used.map((v, i) => [v, i]));
      const kinds = corners.map((c) => (c.bones[0] ? kindOf(normaliseBoneName(c.bones[0].name, prefix)) : "body"));
      const kept: number[] = [];
      for (let i = 0; i < triangles.length; i += 3) {
        const t = [0, 1, 2].map((k) => to.get(triangles[i + k]!)!);
        if (t.every((v) => kinds[v] === "body")) kept.push(...t);
      }
      const piece: Piece = { mesh, name: mesh.name, corners, indices: Uint32Array.from(kept), turn: turnOf(mesh) };
      if (kept.length > 0) body.push(piece);
      const placed = new Map<number, number>();
      const armOf = (i: number) => {
        const k = kinds[i]!;
        return typeof k === "string" ? undefined : arms.find((a) => a.side === k.side && a.part === k.part);
      };
      kinds.forEach((_, i) => {
        const arm = armOf(i);
        if (arm) placed.set(i, arm.points.push([piece, i]) - 1);
      });
      for (let i = 0; i < triangles.length; i++) {
        const [a, b] = [to.get(triangles[i]!)!, to.get(triangles[i % 3 === 2 ? i - 2 : i + 1]!)!];
        const arm = armOf(a);
        if (a < b && arm && arm === armOf(b)) arm.edges.push([placed.get(a)!, placed.get(b)!]);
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

  private place(piece: Piece, i: number): Vector3 {
    const c = piece.corners[i]!;
    if (c.bones.length === 0) return Vector3.TransformCoordinates(c.at, piece.mesh.getWorldMatrix());
    const { x, y, z } = c.at;
    const out = Vector3.Zero();
    for (let k = 0; k < c.bones.length; k++) {
      const [m, w] = [this.skinOf(c.inv[k]!, c.bones[k]!), c.weights[k]!];
      out.x += (x * m[0]! + y * m[3]! + z * m[6]! + m[9]!) * w;
      out.y += (x * m[1]! + y * m[4]! + z * m[7]! + m[10]!) * w;
      out.z += (x * m[2]! + y * m[5]! + z * m[8]! + m[11]!) * w;
    }
    return this.pressed && c.room > 0 ? this.pressed(piece.mesh, out, c.room) : out;
  }

  /** The figure as posed now; each side's hand and forearm. */
  read(): Record<ArmPart, readonly [Reading, Reading]> {
    for (const n of this.nodes) fresh(n);
    this.posed.clear();
    const mirrored = (p: Piece): boolean => p.turn * (p.corners[0]!.bones[0] ? mirrorOf(p) : p.mesh.getWorldMatrix().determinant()) < 0;
    const surfaces = this.body.map((p) => {
      const used = [...new Set(p.indices)];
      const positions = new Float32Array(p.corners.length * 3);
      const box = [new Vector3(Infinity, Infinity, Infinity), new Vector3(-Infinity, -Infinity, -Infinity)] as const;
      for (const i of used) {
        const at = this.place(p, i);
        box[0].minimizeInPlace(at);
        box[1].maximizeInPlace(at);
        positions.set(at.asArray(), i * 3);
      }
      // Mirrored into the scene, the triangles are turned back so the front stays the front.
      const indices = p.indices.slice();
      if (mirrored(p)) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2]!, indices[i + 1]!];
      const surface = new Surface({ positions, indices }, this.last.get(p));
      this.last.set(p, surface);
      return { name: p.name, surface, box, shell: !p.mesh.skeleton || SHELL.test(p.name) };
    });
    const readings = this.arms.map((a): Reading => {
      let [depth, into, of, gap] = [0, "", "", Infinity];
      const at = a.points.map(([piece, i]) => this.place(piece, i));
      if (a.part === "fore") pressSleeve(at, this.joints[a.side]);
      for (const { name, surface } of surfaces.filter((s) => s.shell))
        for (const [i, j] of a.edges) {
          const [p, q] = [at[i]!, at[j]!];
          const d = q.subtract(p);
          const hit = surface.cast([p.x, p.y, p.z], [d.x, d.y, d.z]);
          if (!hit || hit.t > 1) continue;
          const deep = Math.min(surface.nearest(p.x, p.y, p.z)!.distance, surface.nearest(q.x, q.y, q.z)!.distance);
          gap = 0;
          if (deep >= depth) [depth, into, of] = [Math.max(deep, 1e-4), name, a.points[i]![0].name];
        }
      for (const [k, p] of at.entries()) {
        for (const s of surfaces) {
          // No nearer than its box, and in nothing outside it.
          const off = offBox(p, s.box);
          if (off > 0 && off >= gap) continue;
          const near = s.surface.nearest(p.x, p.y, p.z)!;
          if (s.shell) gap = Math.min(gap, near.distance);
          // Behind the nearest cloth, and out through it on the way aside: over a waistband only the first holds.
          else if (near.outside || near.rim || s.surface.cast([p.x, p.y, p.z], [a.side === 0 ? -1 : 1, 0, 0])?.front !== false) gap = Math.min(gap, near.distance);
          else {
            gap = 0;
            if (near.distance > depth) [depth, into, of] = [near.distance, s.name, a.points[k]![0].name];
          }
        }
      }
      return { depth, into, of, gap };
    });
    return { hand: [readings[0]!, readings[2]!], fore: [readings[1]!, readings[3]!] };
  }
}

/** The sign of the skinning of a piece: the file's mirror is on the bones' nodes. */
const mirrorOf = (p: Piece): number => {
  const c = p.corners[0]!;
  return c.inv[0]!.multiply(c.bones[0]!.getWorldMatrix()).determinant();
};
