import { type AbstractMesh, type Mesh, type Skeleton, Vector3, VertexBuffer } from "../babylon";
import { filedOf } from "./filed-mesh";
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

/** Cloth nearer than this over the skin lies on it (m): of a wide hood the neck stays, one looks in there. */
const LIES = 0.04;
/** ... and of trousers so near, along the skin's normal: between the legs it goes on past the cloth beside it, up to 17 cm. */
const OFF = 0.18;
/** The skin is drawn so far from where no cloth lies on it (m). */
const EDGE = 0.035;
/** Skin with so much of its weight on these is a limb's, not the back's: a skirt is lifted off the thighs, a sleeve is wide. */
const LIMB = /_[LR]_((Upper|Lower)(Leg|Arm)|Foot|ToeBase|Hand)$/;
const LIMBS = 0.2;
/** All of the weight, but for its rounding. */
const WHOLLY = 0.99;
/** The two of a leg: where both have as much of the skin it is a knee's. */
const LEG = [/_[LR]_UpperLeg$/, /_[LR]_LowerLeg$/] as const;
/** What trousers cover: the legs and the hips. */
const IN_TROUSERS = /_[LR]_(Upper|Lower)Leg$|_C_Hips$/;
/** A patch of the skin no part of which goes with anything else is between the thighs: a line along its normal goes down past the seam, and yet it is in the trousers. */
const CROTCH = /_[LR]_UpperLeg$|_C_Hips$/;
/** The cloth is told in slices this high (m). */
const SLICE = 0.02;

/** How much of a corner of the skin goes with the bones `of`. */
type Share = (v: number, of: RegExp) => number;
/** Which of a part's skin is not drawn. */
interface Hiding {
  readonly part: "torso" | "legs";
  /** The files' own geometry done. */
  readonly done: WeakSet<object>;
  /** Cloth nearer than this over the skin covers it (m). */
  readonly within: number;
  /** Of the skin (`all`) and what is `covered` of it, what goes; null: nothing does. */
  readonly hides: (covered: ReadonlySet<number>, all: ReadonlySet<number>, share: Share) => ((v: number) => boolean) | null;
}

/** One more in a slice. */
const put = <K, T>(slices: Map<K, T[]>, key: K, one: T): void => {
  const slice = slices.get(key);
  if (slice) slice.push(one);
  else slices.set(key, [one]);
};

/** The patches of `some` of a skin's corners which its triangles join, those cut at a seam of the picture too. */
const patchesOf = (some: ReadonlySet<number>, ix: ArrayLike<number>, pos: ArrayLike<number>): number[][] => {
  const root = new Map<string, string>();
  const keyOf = (v: number): string => [0, 1, 2].map((k) => Math.round(pos[v * 3 + k]! * 1e5)).join();
  const find = (key: string): string => {
    let k = key;
    while (root.get(k) !== k) k = root.get(k)!;
    return k;
  };
  for (const v of some) root.set(keyOf(v), keyOf(v));
  for (let i = 0; i < ix.length; i += 3) {
    const own = [ix[i]!, ix[i + 1]!, ix[i + 2]!].filter((v) => some.has(v)).map((v) => find(keyOf(v)));
    for (const k of own) root.set(k, own[0]!);
  }
  const out = new Map<string, number[]>();
  for (const v of some) put(out, find(keyOf(v)), v);
  return [...out.values()];
};

/** Leaves the skin out of the file's own geometry where the part of it, as the file has it, is over it and `hides` tells to, but for its edge; once. */
const hideSkinLaidOn = (meshes: readonly AbstractMesh[], { part, done: known, within, hides }: Hiding): void => {
  const partOf = (m: AbstractMesh) => toonSourceOf(m)?.source.part;
  const cloth = new Map<number, Triangle[]>();
  for (const m of meshes) {
    const [pos, ix] = partOf(m) === part && m.skeleton ? [filedOf(m).at, filedOf(m).triangles] : [];
    if (!pos || !ix) continue;
    for (let i = 0; i < ix.length; i += 3) {
      const [a, b, c] = [at(pos, ix[i]!), at(pos, ix[i + 1]!), at(pos, ix[i + 2]!)];
      const [lo, hi] = [Math.min(a.y, b.y, c.y), Math.max(a.y, b.y, c.y)];
      const t: Triangle = { a, ab: b.subtractInPlace(a), ac: c.subtractInPlace(a), reach: Math.max(b.lengthSquared(), c.lengthSquared()) };
      for (let s = Math.floor(lo / SLICE); s <= Math.floor(hi / SLICE); s++) put(cloth, s, t);
    }
  }
  for (const m of meshes) {
    const geometry = (m as Mesh).geometry;
    if (!geometry || !m.skeleton || partOf(m) !== "skin" || known.has(geometry)) continue;
    const [pos, out, bones, weights, ix] = [m.getVerticesData(VertexBuffer.PositionKind), m.getVerticesData(VertexBuffer.NormalKind), m.getVerticesData(VertexBuffer.MatricesIndicesKind), m.getVerticesData(VertexBuffer.MatricesWeightsKind), m.getIndices()];
    if (!pos || !out || !bones || !weights || !ix) continue;
    known.add(geometry);
    const names = m.skeleton.bones.map((b) => b.name);
    const share: Share = (v, of) => [0, 1, 2, 3].reduce((sum, k) => sum + (of.test(names[bones[v * 4 + k]!]!) ? weights[v * 4 + k]! : 0), 0);
    const all = new Set(ix);
    const covered = new Set([...all].filter((v) => {
      const [from, way] = [at(pos, v), at(out, v)];
      // The slices the line goes through: level most of the time, one or two of them.
      const [one, other] = [from.y - UNDER * way.y, from.y + within * way.y];
      for (let s = Math.floor(Math.min(one, other) / SLICE); s <= Math.floor(Math.max(one, other) / SLICE); s++) if (cloth.get(s)?.some((t) => covers(t, from, way, within))) return true;
      return false;
    }));
    const hidden = hides(covered, all, share);
    if (!hidden) continue;
    if (part === "legs") for (const patch of patchesOf(new Set([...all].filter((v) => !covered.has(v))), ix, pos)) if (patch.every((v) => share(v, CROTCH) > WHOLLY)) for (const v of patch) covered.add(v);
    const bare = new Map<number, Vector3[]>();
    for (const v of all) if (!covered.has(v)) put(bare, Math.floor(pos[v * 3 + 1]! / EDGE), at(pos, v));
    const inside = (from: Vector3): boolean => ![-1, 0, 1].some((next) => bare.get(Math.floor(from.y / EDGE) + next)?.some((b) => Vector3.DistanceSquared(b, from) < EDGE * EDGE));
    const gone = new Set([...covered].filter((v) => hidden(v) && inside(at(pos, v))));
    const left: number[] = [];
    for (let i = 0; i < ix.length; i += 3) if (![0, 1, 2].every((k) => gone.has(ix[i + k]!))) left.push(ix[i]!, ix[i + 1]!, ix[i + 2]!);
    if (left.length > 0 && left.length < ix.length) (m as Mesh).setIndices(left, m.getTotalVertices());
  }
};

const [backDone, legsDone] = [new WeakSet<object>(), new WeakSet<object>()];

/** The skin of the back where the top lies on it: bent and turned by a gait's clip it came out at the collarbone. */
export const hideSkinOfBack = (meshes: readonly AbstractMesh[]): void => hideSkinLaidOn(meshes, { part: "torso", done: backDone, within: LIES, hides: (_covered, _all, share) => (v) => share(v, LIMB) < LIMBS });

/**
 * The legs in trousers: bent in a kick, a kneel or lying, the skin came out through the cloth at the knees and the thighs,
 * orange on the dark (G-2238). A skirt or shorts, which leave the knees bare, hide none: they are lifted off the thighs.
 */
export const hideSkinOfLegs = (meshes: readonly AbstractMesh[]): void =>
  hideSkinLaidOn(meshes, {
    part: "legs", done: legsDone, within: OFF,
    hides: (covered, all, share) => {
      const knees = [...all].filter((v) => LEG.every((of) => share(v, of) >= LIMBS));
      return knees.length > 0 && knees.every((v) => covered.has(v)) ? (v) => share(v, IN_TROUSERS) >= LIMBS : null;
    },
  });
