import { Surface } from "../../../tools/character-preview/src/measure/surface";
import { type AbstractMesh, type Matrix, type TransformNode, Vector3, VertexBuffer } from "../src/babylon";
import { normaliseBoneName } from "../src/renderer/model-rig";

/*
 * Where a dressed figure's hands and forearms are against its body and clothes (G-2011), measured on the meshes
 * as skinned: how deep the deepest point of an arm is in each part it is not of, and how far the nearest one is off.
 */

export type ArmPart = "hand" | "fore";
export interface Reading {
  p?: any;
  /** The arm is inside a part of the body or the clothes by this much (m), 0 clear of them all, and that part's mesh. */
  readonly depth: number;
  readonly into: string;
  /** The mesh of the arm's point that is the deepest. */
  readonly of: string;
  /** How far the arm is from the body and the clothes (m), 0 inside them. */
  readonly gap: number;
}

interface Corner { readonly bones: readonly TransformNode[]; readonly inv: readonly Matrix[]; readonly weights: readonly number[]; readonly at: Vector3 }
interface Piece { readonly mesh: AbstractMesh; readonly name: string; readonly corners: readonly Corner[]; readonly indices: Uint32Array; /** Its triangles go round the front (b - a) x (c - a) as the file has them, 1, or the other way, -1. */ readonly turn: number }
interface Arm { readonly side: 0 | 1; readonly part: ArmPart; readonly points: readonly (readonly [Piece, number])[]; /** Pairs of `points`, the arm's edges. */ readonly edges: readonly (readonly [number, number])[] }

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
  const ix = mesh.getVerticesData(VertexBuffer.MatricesIndicesKind);
  const ws = mesh.getVerticesData(VertexBuffer.MatricesWeightsKind);
  const own = mesh.skeleton?.bones;
  return used.map((v) => {
    const at = new Vector3(pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!);
    if (!own || !ix || !ws) return { bones: [], inv: [], weights: [], at };
    const by = [0, 1, 2, 3].filter((k) => ws[v * 4 + k]! > 0).sort((a, b) => ws[v * 4 + b]! - ws[v * 4 + a]!);
    const bones = by.map((k) => own[ix[v * 4 + k]!]!);
    return { bones: bones.map((b) => b.getTransformNode()!), inv: bones.map((b) => b.getAbsoluteInverseBindMatrix()), weights: by.map((k) => ws[v * 4 + k]!), at };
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
  ) {}

  /** `meshes`: what is drawn of the figure; `skip`: what of it is not looked at (a gun in the hand). */
  static of(meshes: readonly AbstractMesh[], prefix: string, skip: (mesh: AbstractMesh) => boolean = () => false): ArmClearance {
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
    return new ArmClearance(body, arms, nodes, [[joint(/^llowerarm$/), joint(/^lhand$/)], [joint(/^rlowerarm$/), joint(/^rhand$/)]]);
  }

  get parts(): readonly string[] {
    return this.body.map((p) => p.name);
  }

  private static place(piece: Piece, i: number): Vector3 {
    const c = piece.corners[i]!;
    if (c.bones.length === 0) return Vector3.TransformCoordinates(c.at, piece.mesh.getWorldMatrix());
    const out = Vector3.Zero();
    c.bones.forEach((b, k) => out.addInPlace(Vector3.TransformCoordinates(Vector3.TransformCoordinates(c.at, c.inv[k]!), b.getWorldMatrix()).scale(c.weights[k]!)));
    return out;
  }

  /** The figure as posed now; each side's hand and forearm. */
  read(): Record<ArmPart, readonly [Reading, Reading]> {
    for (const n of this.nodes) fresh(n);
    const mirrored = (p: Piece): boolean => p.turn * (p.corners[0]!.bones[0] ? mirrorOf(p) : p.mesh.getWorldMatrix().determinant()) < 0;
    const surfaces = this.body.map((p) => {
      const used = [...new Set(p.indices)];
      const positions = new Float32Array(p.corners.length * 3);
      const box = [new Vector3(Infinity, Infinity, Infinity), new Vector3(-Infinity, -Infinity, -Infinity)] as const;
      for (const i of used) {
        const at = ArmClearance.place(p, i);
        box[0].minimizeInPlace(at);
        box[1].maximizeInPlace(at);
        positions.set(at.asArray(), i * 3);
      }
      // Mirrored into the scene, the triangles are turned back so the front stays the front.
      const indices = p.indices.slice();
      if (mirrored(p)) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2]!, indices[i + 1]!];
      return { name: p.name, surface: new Surface({ positions, indices }), box, shell: !p.mesh.skeleton || SHELL.test(p.name) };
    });
    const readings = this.arms.map((a): Reading => {
      let [depth, into, of, gap] = [0, "", "", Infinity]; let deepest: any;
      const at = a.points.map(([piece, i]) => ArmClearance.place(piece, i));
      if (a.part === "fore") pressSleeve(at, this.joints[a.side]);
      for (const { name, surface } of surfaces.filter((s) => s.shell))
        for (const [i, j] of a.edges) {
          const [p, q] = [at[i]!, at[j]!];
          const d = q.subtract(p);
          const hit = surface.cast([p.x, p.y, p.z], [d.x, d.y, d.z]);
          if (!hit || hit.t > 1) continue;
          const deep = Math.min(surface.nearest(p.x, p.y, p.z)!.distance, surface.nearest(q.x, q.y, q.z)!.distance);
          gap = 0;
          if (deep >= depth) { [depth, into, of] = [Math.max(deep, 1e-4), name, a.points[i]![0].name]; deepest = p.clone(); }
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
            if (near.distance > depth) { [depth, into, of] = [near.distance, s.name, a.points[k]![0].name]; deepest = p.clone(); }
          }
        }
      }
      return { depth, into, of, gap, p: deepest };
    });
    return { hand: [readings[0]!, readings[2]!], fore: [readings[1]!, readings[3]!] };
  }
}

/** The sign of the skinning of a piece: the file's mirror is on the bones' nodes. */
const mirrorOf = (p: Piece): number => {
  const c = p.corners[0]!;
  return c.inv[0]!.multiply(c.bones[0]!.getWorldMatrix()).determinant();
};
