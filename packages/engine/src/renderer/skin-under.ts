import { type AbstractMesh, type Mesh, type Skeleton, Vector3, VertexBuffer } from "../babylon";
import { toonSourceOf } from "./model-library";
import { armBoneOf } from "./model-rig";

/*
 * The skin a sleeve covers, at the shoulders (G-2110): with the arm of a run's clip far back, the skin under the seam came
 * out through the cloth, which goes by other weights. What the file's own top covers there is not drawn.
 */

/** So far from the shoulder's joint the covered skin is left out (m). */
const ROUND = 0.2;
/** ... and, away from the joint, so far from the mouth of a sleeve or the collar it is drawn (m): one looks in there. */
const MOUTH = 0.05;
/** Cloth anywhere over the skin along its normal covers it, a wide sleeve too, and cloth so far under it (m): in places the two go through each other. */
const UNDER = 0.012;

/** So near the middle of the body the skin stays (m): the front of the neck looks down on the collar, and with it gone one saw through under the chin. */
const NECK = 0.07;

/** The cloth looked at, round the shoulder (m). */
const CLOTH = 0.45;

const at = (data: ArrayLike<number>, i: number): Vector3 => new Vector3(data[i * 3]!, data[i * 3 + 1]!, data[i * 3 + 2]!);

const shouldersOf = (skeleton: Skeleton): Vector3[] =>
  skeleton.bones.filter((b) => armBoneOf(b.name)?.joint === "upper").map((b) => b.getAbsoluteInverseBindMatrix().clone().invert().getTranslation());

/** A corner, the edges from it, and how far its other corners are from it at most (m, squared). */
interface Triangle {
  readonly a: Vector3;
  readonly ab: Vector3;
  readonly ac: Vector3;
  readonly reach: number;
}
const [p, q, to] = [new Vector3(), new Vector3(), new Vector3()];
/** Whether the line from `from` along `way` meets the triangle over the skin, at most `most` over it (m), or hardly under it. */
const covers = ({ a, ab, ac, reach }: Triangle, from: Vector3, way: Vector3, most = Infinity): boolean => {
  // Most are nowhere near the line.
  const [x, y, z] = [a.x - from.x, a.y - from.y, a.z - from.z];
  const along = x * way.x + y * way.y + z * way.z;
  if (x * x + y * y + z * z - along * along > reach) return false;
  Vector3.CrossToRef(way, ac, p);
  const det = Vector3.Dot(ab, p);
  if (Math.abs(det) < 1e-12) return false;
  from.subtractToRef(a, to);
  const u = Vector3.Dot(to, p) / det;
  if (u < 0 || u > 1) return false;
  Vector3.CrossToRef(to, ab, q);
  const v = Vector3.Dot(way, q) / det;
  const t = Vector3.Dot(ac, q) / det;
  return v >= 0 && u + v <= 1 && t >= -UNDER && t <= most;
};

const done = new WeakSet<object>();

/** Leaves the skin under the top out of the file's own geometry round the shoulders, once. */
export const hideSkinUnder = (meshes: readonly AbstractMesh[]): void => {
  const partOf = (m: AbstractMesh) => toonSourceOf(m)?.source.part;
  const shoulders = meshes.flatMap((m) => (partOf(m) === "torso" && m.skeleton ? shouldersOf(m.skeleton) : [])).slice(0, 2);
  const middle = shoulders.reduce((sum, s) => sum + s.x / shoulders.length, 0);
  const cloth: Triangle[] = [];
  for (const m of meshes) {
    const [pos, ix] = partOf(m) === "torso" ? [m.getVerticesData(VertexBuffer.PositionKind), m.getIndices()] : [];
    if (!pos || !ix) continue;
    for (let i = 0; i < ix.length; i += 3) {
      const [a, b, c] = [at(pos, ix[i]!), at(pos, ix[i + 1]!), at(pos, ix[i + 2]!)];
      if (shoulders.some((s) => Vector3.DistanceSquared(s, a) < CLOTH * CLOTH)) cloth.push({ a, ab: b.subtractInPlace(a), ac: c.subtractInPlace(a), reach: Math.max(b.lengthSquared(), c.lengthSquared()) });
    }
  }
  for (const m of meshes) {
    const geometry = (m as Mesh).geometry;
    if (!geometry || partOf(m) !== "skin" || done.has(geometry)) continue;
    const [pos, out, ix] = [m.getVerticesData(VertexBuffer.PositionKind), m.getVerticesData(VertexBuffer.NormalKind), m.getIndices()];
    if (!pos || !out || !ix) continue;
    done.add(geometry);
    const known = new Map<number, boolean>();
    const covered = (v: number): boolean => {
      let is = known.get(v);
      if (is === undefined) {
        const from = at(pos, v);
        const way = at(out, v);
        const joint = Math.abs(from.x - middle) > NECK && shoulders.find((s) => Vector3.DistanceSquared(s, from) < ROUND * ROUND);
        const off = joint && from.subtract(joint);
        const looked = !off ? [] : off.length() < ROUND / 2 ? [from] : [from, from.add(off.normalize().scaleInPlace(MOUTH))];
        known.set(v, (is = looked.length > 0 && looked.every((o) => cloth.some((t) => covers(t, o, way)))));
      }
      return is;
    };
    const left: number[] = [];
    for (let i = 0; i < ix.length; i += 3) if (![0, 1, 2].every((k) => covered(ix[i + k]!))) left.push(ix[i]!, ix[i + 1]!, ix[i + 2]!);
    if (left.length < ix.length) (m as Mesh).setIndices(left, m.getTotalVertices());
  }
};

/** Cloth nearer than this over the back's skin lies on it (m): of a wide hood the neck stays, one looks in there. */
const LIES = 0.04;
/** The skin of the back is drawn so far from where no cloth lies on it (m). */
const EDGE = 0.035;
/** Skin with so much of its weight on these is a limb's, not the back's: a skirt is lifted off the thighs, a sleeve is wide. */
const LIMB = /_[LR]_((Upper|Lower)(Leg|Arm)|Foot|ToeBase|Hand)$/;
const LIMBS = 0.2;
/** The cloth is told in slices this high (m). */
const SLICE = 0.02;

const backDone = new WeakSet<object>();

/** Leaves the skin of the back out of the file's own geometry where the top lies on it, once: bent and turned by a gait's clip it came out at the collarbone. */
export const hideSkinOfBack = (meshes: readonly AbstractMesh[]): void => {
  const partOf = (m: AbstractMesh) => toonSourceOf(m)?.source.part;
  const cloth = new Map<number, Triangle[]>();
  for (const m of meshes) {
    const [pos, ix] = partOf(m) === "torso" && m.skeleton ? [m.getVerticesData(VertexBuffer.PositionKind), m.getIndices()] : [];
    if (!pos || !ix) continue;
    for (let i = 0; i < ix.length; i += 3) {
      const [a, b, c] = [at(pos, ix[i]!), at(pos, ix[i + 1]!), at(pos, ix[i + 2]!)];
      const [lo, hi] = [Math.min(a.y, b.y, c.y), Math.max(a.y, b.y, c.y)];
      const t: Triangle = { a, ab: b.subtractInPlace(a), ac: c.subtractInPlace(a), reach: Math.max(b.lengthSquared(), c.lengthSquared()) };
      // Every slice a line of `LIES` may start in to meet it.
      for (let s = Math.floor((lo - LIES) / SLICE); s <= Math.floor((hi + LIES) / SLICE); s++) {
        const slice = cloth.get(s);
        if (slice) slice.push(t);
        else cloth.set(s, [t]);
      }
    }
  }
  for (const m of meshes) {
    const geometry = (m as Mesh).geometry;
    if (!geometry || !m.skeleton || partOf(m) !== "skin" || backDone.has(geometry)) continue;
    const [pos, out, bones, weights, ix] = [m.getVerticesData(VertexBuffer.PositionKind), m.getVerticesData(VertexBuffer.NormalKind), m.getVerticesData(VertexBuffer.MatricesIndicesKind), m.getVerticesData(VertexBuffer.MatricesWeightsKind), m.getIndices()];
    if (!pos || !out || !bones || !weights || !ix) continue;
    backDone.add(geometry);
    const limb = m.skeleton.bones.map((b) => LIMB.test(b.name));
    const [bare, under] = [[] as Vector3[], [] as (readonly [number, Vector3])[]];
    for (const v of new Set(ix)) {
      const [from, way] = [at(pos, v), at(out, v)];
      const lies = cloth.get(Math.floor(from.y / SLICE))?.some((t) => covers(t, from, way, LIES));
      if (!lies) bare.push(from);
      else if ([0, 1, 2, 3].reduce((sum, k) => sum + (limb[bones[v * 4 + k]!] ? weights[v * 4 + k]! : 0), 0) < LIMBS) under.push([v, from]);
    }
    const hidden = new Set(under.flatMap(([v, p]) => (bare.some((b) => Vector3.DistanceSquared(b, p) < EDGE * EDGE) ? [] : [v])));
    const left: number[] = [];
    for (let i = 0; i < ix.length; i += 3) if (![0, 1, 2].every((k) => hidden.has(ix[i + k]!))) left.push(ix[i]!, ix[i + 1]!, ix[i + 2]!);
    if (left.length > 0 && left.length < ix.length) (m as Mesh).setIndices(left, m.getTotalVertices());
  }
};
