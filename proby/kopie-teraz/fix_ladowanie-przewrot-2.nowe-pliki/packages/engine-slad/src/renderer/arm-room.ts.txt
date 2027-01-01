import { type AbstractMesh, type Bone, Matrix, Quaternion, Vector3, VertexBuffer } from "../babylon";
import { type ArmShape, BodyColumns, BodyRoom, type SkirtSide } from "./body-room";

/*
 * How far a figure's free arms lean out from its body (G-2011). The shoulders of the game's files stand 11 cm
 * from the middle and their skirts and trousers are up to 24 cm wide there where the hands pass, so an arm that
 * hangs straight down goes through them. The lean is worked out once per file, from the file's own arms and
 * clothes, for the walk's and the run's swing (`readArmsOut`); each frame only mixes the two (`armLean`).
 */

/** The lean of the arms (radians away from the body) walking or standing, and at a full run. */
export interface ArmsOut {
  readonly walk: number;
  readonly run: number;
  /** The body and the clothes the arms keep out of (`arm-clear.ts`); none on the procedural figure. */
  readonly room?: BodyRoom;
  /** What a look made of the file's body (`model-figure.ts`): its width against the file's, and where a bent back took the shoulders (m, down and ahead). */
  readonly figure?: { readonly build: number; readonly down: number; readonly ahead: number };
  /** Where the sides of its skirt hang now, where the cloth has bones; unset: with the legs. */
  readonly skirt?: readonly [SkirtSide, SkirtSide];
  /** Whether its file has a skirt's bones with no cloth on them (`noSkirtOn`): they say nothing of where the legs' clothes are. */
  readonly noSkirt?: boolean;
  /** The same without the garments put on over the file's clothes (`wearArmsOut`). */
  readonly bare?: ArmsOut;
}
type Gait = "walk" | "run";

/** The free arm's swing at `swing` of the stride (ahead: positive), `run` 0 walking .. 1 at a full run: the shoulder and the elbow about x. */
export const freeArm = (swing: number, run: number): { armX: number; elbowX: number } => ({
  // Walking arms swing loose; running arms pump, bent at the elbow.
  armX: -swing * (0.6 + 0.5 * run),
  elbowX: -0.18 - Math.max(0, swing) * 0.4 * (1 - run) - 1.25 * run,
});

/** Speeds (m/s) between which a walk goes over into a jog, as the legs' clips do (`clips/leg-pose.ts`), and a jog into the sprint. */
const JOGS = { from: 2, full: 3, to: 4.5, gone: 5.5 } as const;
/** How much of a jog a step at `speed` is, 0..1. */
export const jogOf = (speed: number): number => Math.max(0, Math.min(1, (speed - JOGS.from) / (JOGS.full - JOGS.from), (JOGS.gone - speed) / (JOGS.gone - JOGS.to)));
/** How far each figure's arms are a jogger's, 0..1. */
const jogs = new WeakMap<object, number>();
export const jogShown = (rig: object): number => jogs.get(rig) ?? 0;
/** Takes the figure's arms towards `to` of a jogger's, by `step` at most; the first time all the way. */
export const easeJog = (rig: object, to: number, step: number): number => {
  const from = jogs.get(rig) ?? to;
  const jog = Math.max(from - step, Math.min(from + step, to));
  jogs.set(rig, jog);
  return jog;
};
/** A free arm on the move: the upper arm about x and out about the upright (`turn`), the elbow about x. */
interface PacedArm {
  readonly armX: number;
  readonly turn: number;
  readonly elbowX: number;
}
/** A jog's arm at `swing` of the stride: the upper arm held back, the elbow in behind the ribs and bent, so the hand goes by the waist, over the thigh and the skirt the leg throws up (G-2104). */
const jogArm = (swing: number): PacedArm => ({ armX: 0.7 - swing * 0.5, turn: 0.35, elbowX: -1.3 + swing * 0.2 });
/**
 * As fast, but limping: the arm hangs from a chest bent over the wound, which takes it back about as far as a jogger's
 * already, and goes back a little more the more of a jog it is. With a jogger's arm on top the elbow stood out behind,
 * level with the shoulder, on every step (G-2104). A short, soft swing: the skirt comes up round the hand.
 */
const limpArm = (swing: number, jog: number): PacedArm => ({ armX: (jog - 0.5) * 0.28 - swing * 0.15, turn: 0, elbowX: -0.45 });
/** Limping, the arm is there this much sooner than a jogger's would be: at a gravely hurt figure's 2.45 m/s wholly. */
const LIMPS_SOONER = 2.4;
/** How far the arms of a figure so much of a jogger (0..1) would be a limping one's. */
export const limpPace = (jog: number): number => Math.min(1, jog * LIMPS_SOONER);
/** The arm of a figure so much of a jogger that limps so far (each 0..1), and how much of it it shows. */
export const pacedArm = (swing: number, jog: number, limp: number): PacedArm & { readonly share: number } => {
  const [whole, hurt] = [jogArm(swing), limpArm(swing, jog)];
  const mix = (a: number, b: number): number => a + (b - a) * limp;
  return { armX: mix(whole.armX, hurt.armX), turn: mix(whole.turn, hurt.turn), elbowX: mix(whole.elbowX, hurt.elbowX), share: mix(jog, limpPace(jog)) };
};

/** How far the figure's free arms lean out (radians) walking (0) .. at a full run (1). */
export const armLean = (rig: { readonly armsOut: ArmsOut }, run: number): number => rig.armsOut.walk + (rig.armsOut.run - rig.armsOut.walk) * run;

/** An arm hangs from here to here on: how far down its way from the shoulder to the hand goes. */
const HANGS = { from: 0.6, full: 0.85 } as const;
/** The hand against the upper arm and the forearm, which are as long as each other: an arm's way to the fingertips is one, one and this. */
export const HAND_LONG = 0.8;

/** How much more an arm whose fingertips are `aside` (out from the body), `y` and `z` from the shoulder has to lean out for `out`, as far as it hangs. */
export const leanLacking = (aside: number, y: number, z: number, out: number): number => {
  const long = Math.hypot(aside, y, z) || 1;
  const hangs = Math.min(1, Math.max(0, (-y / long - HANGS.from) / (HANGS.full - HANGS.from)));
  return hangs * Math.max(0, out - Math.asin(aside / long));
};

/** The furthest the stride swings (`character-animation.ts`), walking and at a full run, and the run's lean of the body the arms take back out. */
const SWINGS = { walk: { most: 0.7, run: 0, lean: 0 }, run: { most: 0.8, run: 1, lean: 0.24 } } as const;
/** The room left between the hand and the body at rest (m): the fingers bend in towards it, and a skirt swings out as the legs step under it. */
export const ROOM = { walk: 0.05, run: 0.045 } as const;
/** How far a forearm may press the loose cloth of the body in (m). */
export const PRESS = 0.034;
/** How thick a forearm is at most from its middle (m): what a loose sleeve has over it is pressed in against the body. */
const LIMB = 0.045;
/** An arm leans out no further than this (radians), whatever is worn: past it the walk is a wrestler's. */
export const MOST_OUT = { walk: 0.36, run: 0.39 } as const;
/** How far up from the wrist its cuff is looked for (m). */
const CUFF = 0.03;
/** The grid the body's width is told in (m), and its bands: as far under the shoulders as the fingertips hang (0.7 m), as far ahead and behind as they swing (0.3 m). */
const BAND = 0.02;
const DOWN = 35;
const DEEP = 15;
/** Steps the lean is looked for in (radians). */
const STEP = 0.005;

type Joint = "upper" | "lower" | "hand";
/** What the bones of a file are, by their names (`model-rig.ts`). */
export interface ArmBones {
  armBoneOf(name: string): { readonly side: 0 | 1; readonly joint: Joint } | null;
  isHeadBone(name: string): boolean;
}

/** What moves with a bone: the left or the right forearm, the hands, the body, or none of them. */
const [FORE, HAND, BODY, NONE] = [0, 2, 4, 5] as const;

/** `NONE`: the upper arms, the head, and a loose sleeve's own bones, which hang from the forearm by springs. */
const movedBy = (bone: Bone, by: ArmBones): number => {
  for (let b: Bone | null = bone; b; b = b.getParent()) {
    const at = by.armBoneOf(b.name);
    if (at?.joint === "hand") return HAND + at.side;
    if (at) return at.joint === "lower" && b === bone ? FORE + at.side : NONE;
    if (by.isHeadBone(b.name)) return NONE;
  }
  return BODY;
};

/** Half the width of the body and its clothes, by how far under the shoulders and how far ahead of them. */
class Widths {
  private readonly half = new Float32Array(DOWN * (2 * DEEP + 1));

  add(x: number, down: number, z: number): void {
    const [row, col] = [Math.round(down / BAND), Math.round(z / BAND) + DEEP];
    if (row < 0 || row >= DOWN || col < 0 || col > 2 * DEEP) return;
    const at = row * (2 * DEEP + 1) + col;
    this.half[at] = Math.max(this.half[at]!, Math.abs(x));
  }

  /** The widest of the band there and those next to it. */
  at(down: number, z: number): number {
    const [row, col] = [Math.round(down / BAND), Math.round(z / BAND) + DEEP];
    let most = 0;
    for (let r = Math.max(0, row - 1); r <= Math.min(DOWN - 1, row + 1); r++) for (let c = Math.max(0, col - 1); c <= Math.min(2 * DEEP, col + 1); c++) most = Math.max(most, this.half[r * (2 * DEEP + 1) + c]!);
    return most;
  }
}

interface ArmPoint {
  /** Out from the shoulder, down from it, ahead of it. */
  readonly p: Vector3;
  readonly hand: boolean;
}

interface HungArm {
  readonly points: readonly ArmPoint[];
  /** How far down the elbow is. */
  readonly elbow: number;
}

interface ArmJoints {
  readonly upper: Vector3;
  readonly lower: Vector3;
}

/** Turns the arm of the file's pose down. */
const hangTurn = ({ upper, lower }: ArmJoints): Matrix =>
  Matrix.FromQuaternionToRef(Quaternion.FromUnitVectorsToRef(lower.subtract(upper).normalize(), new Vector3(0, -1, 0), new Quaternion()), new Matrix());

/** The arm hung straight down from the shoulder as the retarget hangs it: of the forearm's and the hand's points (x y z) the innermost of each slice along it. */
const hung = (fore: readonly number[], hand: readonly number[], { upper, lower }: ArmJoints, side: number, ahead: number): HungArm => {
  const turn = hangTurn({ upper, lower });
  const q = new Vector3();
  const points = [fore, hand].flatMap((from, k) => {
    const inmost = new Map<number, Vector3>();
    for (let i = 0; i < from.length; i += 3) {
      Vector3.TransformNormalFromFloatsToRef(from[i]! - upper.x, from[i + 1]! - upper.y, from[i + 2]! - upper.z, turn, q);
      const out = k === 0 ? Math.max(-LIMB, q.x * side) : q.x * side;
      const slice = Math.round(-q.y / BAND);
      if (out < (inmost.get(slice)?.x ?? Infinity)) inmost.set(slice, new Vector3(out, -q.y, q.z * ahead));
    }
    return [...inmost.values()].map((p): ArmPoint => ({ p, hand: k === 1 }));
  });
  return { points, elbow: Vector3.Distance(lower, upper) };
};

/** Whether the arm, leant out by `lean`, keeps clear of the body all along the gait's swing. */
const clears = (arm: HungArm, shoulder: number, widths: Widths, gait: Gait, lean: number): boolean => {
  const { most, run, lean: back } = SWINGS[gait];
  const [c, s] = [Math.cos(lean), Math.sin(lean)];
  for (const share of [-1, -0.5, 0, 0.5, 1]) {
    const { armX, elbowX } = freeArm(share * most, run);
    const [ce, se, cx, sx] = [Math.cos(elbowX), Math.sin(elbowX), Math.cos(armX - back), Math.sin(armX - back)];
    for (const { p, hand } of arm.points) {
      // The forearm bends ahead about the elbow, the arm leans out, then swings about x.
      const [down, z] = [arm.elbow + (p.y - arm.elbow) * ce + p.z * se, p.z * ce - (p.y - arm.elbow) * se];
      const under = down * c - p.x * s;
      const room = hand ? ROOM[gait] : -PRESS;
      if (shoulder + p.x * c + down * s < widths.at(under * cx + z * sx, z * cx - under * sx) + room) return false;
    }
  }
  return true;
};

/** The least lean that clears the body in a gait, the wider of the two arms'. */
const leanFor = (arms: readonly HungArm[], shoulder: number, widths: Widths, gait: Gait): number => {
  let lean = 0;
  while (lean < MOST_OUT[gait] && !arms.every((a) => clears(a, shoulder, widths, gait, lean))) lean += STEP;
  return Math.min(lean, MOST_OUT[gait]);
};

/** The shoulders and the elbows as the file binds them, left and right; null when some are missing. */
const jointsOf = (meshes: readonly AbstractMesh[], by: ArmBones): readonly [ArmJoints, ArmJoints] | null => {
  const found: [{ upper?: Vector3; lower?: Vector3 }, { upper?: Vector3; lower?: Vector3 }] = [{}, {}];
  for (const b of meshes.flatMap((m) => m.skeleton?.bones ?? [])) {
    const at = by.armBoneOf(b.name);
    if (at && at.joint !== "hand") found[at.side][at.joint] ??= Matrix.Invert(b.getAbsoluteInverseBindMatrix()).getTranslation();
  }
  const [l, r] = found;
  return l.upper && l.lower && r.upper && r.lower ? [{ upper: l.upper, lower: l.lower }, { upper: r.upper, lower: r.lower }] : null;
};

/** The left wrist as the file binds it, null without one. */
const wristOf = (meshes: readonly AbstractMesh[], by: ArmBones): Vector3 | null => {
  const hand = meshes.flatMap((m) => m.skeleton?.bones ?? []).find((b) => by.armBoneOf(b.name)?.joint === "hand" && by.armBoneOf(b.name)?.side === 0);
  return hand ? Matrix.Invert(hand.getAbsoluteInverseBindMatrix()).getTranslation() : null;
};

/** How loose the sleeve is, by the mean of how far in from the forearm's middle it hangs: 1.4 cm close to the arm, 2.5 and more a jacket's or a hoodie's. */
const looseOf = ({ points }: HungArm, elbow: number, fore: Vector3): number => {
  const inner = points.filter((q) => !q.hand && q.p.y > elbow && q.p.y < elbow + fore.y).map((q) => ((q.p.y - elbow) / fore.y) * fore.x - q.p.x);
  const mean = inner.reduce((a, b) => a + b, 0) / (inner.length || 1);
  return Math.min(1, Math.max(0, (mean - 0.014) / 0.011));
};

/** How thick a sleeve's end is over the wrist (m): a jacket's cuff goes with the hand and does not give. */
const cuffOf = ({ points }: HungArm, down: number, out: number): number => Math.max(0, ...points.filter((q) => q.hand && q.p.y > down - CUFF && q.p.y < down + BAND / 2).map((q) => out - q.p.x));

/** The arm's bones, the left one's as it hangs. */
const shapeOf = ([l]: readonly [ArmJoints, ArmJoints], wrist: Vector3 | null, [left]: readonly HungArm[], shoulder: number, ahead: number): ArmShape => {
  const turn = hangTurn(l);
  const at = (p: Vector3): Vector3 => {
    const q = Vector3.TransformNormal(p.subtract(l.upper), turn);
    return new Vector3(q.x * ahead, -q.y, q.z * ahead);
  };
  const { elbow, points } = left!;
  const tips = Math.max(...points.map(({ p }) => p.y));
  const hand = at(wrist ?? l.lower.add(l.lower.subtract(l.upper).scale(0.95)));
  const fore = hand.subtract(new Vector3(0, elbow, 0));
  return { shoulder, upper: elbow, fore: { out: fore.x, down: fore.y, ahead: fore.z }, hand: tips - hand.y, cuff: cuffOf(left!, hand.y, hand.x), loose: looseOf(left!, elbow, fore) };
};

/** What each vertex `mesh` draws moves with the most (`movedBy`); `NONE` for one it does not draw. */
const movedOf = (mesh: AbstractMesh, triangles: ArrayLike<number>, by: ArmBones): Uint8Array | null => {
  const bones = mesh.getVerticesData(VertexBuffer.MatricesIndicesKind);
  const weights = mesh.getVerticesData(VertexBuffer.MatricesWeightsKind);
  if (!mesh.skeleton || !bones || !weights) return null;
  const moved = mesh.skeleton.bones.map((b) => movedBy(b, by));
  const out = new Uint8Array(mesh.getTotalVertices()).fill(NONE);
  for (let i = 0; i < triangles.length; i++) {
    const v = triangles[i]!;
    if (out[v] !== NONE) continue;
    let most = v * 4;
    for (let k = most + 1; k < v * 4 + 4; k++) if (weights[k]! > weights[most]!) most = k;
    out[v] = moved[bones[most]!] ?? NONE;
  }
  return out;
};

const SKIRT = /skirt/i;
/** Whether the mesh draws a vertex that goes most with a bone of such a name. */
const drawnOn = (mesh: AbstractMesh, of: (name: string) => boolean): boolean => {
  const [at, w] = [mesh.getVerticesData(VertexBuffer.MatricesIndicesKind), mesh.getVerticesData(VertexBuffer.MatricesWeightsKind)];
  const bones = mesh.skeleton?.bones.map((b) => of(b.name));
  return !!at && !!w && !!bones && Array.from(mesh.getIndices() ?? []).some((v) => [0, 1, 2, 3].some((k) => bones[at[v * 4 + k]!] && w[v * 4 + k]! > 0.5));
};

/** A file's body and its arms as `gather` finds them. */
interface Read {
  readonly joints: readonly [ArmJoints, ArmJoints];
  readonly wrist: Vector3 | null;
  readonly widths: Widths;
  readonly columns: BodyColumns;
  /** The left and the right forearm's points, then the hands' (x y z). */
  readonly arms: readonly number[][];
}

/** Adds what the meshes of a file, or of a garment fitted to its skeleton, draw. */
const gather = (meshes: readonly AbstractMesh[], by: ArmBones, { joints: [l, r], widths, columns, arms }: Read): void => {
  const middle = Vector3.Center(l.upper, r.upper);
  const ahead = aheadOf(l, r);
  for (const mesh of meshes) {
    const at = mesh.getVerticesData(VertexBuffer.PositionKind);
    const triangles = mesh.getIndices();
    const moved = at && triangles && movedOf(mesh, triangles, by);
    if (!at || !triangles || !moved) continue;
    for (let v = 0; v < moved.length; v++) arms[moved[v]!]?.push(at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!);
    // The edges of the triangles, cut finer than the bands: a skirt has few vertices.
    for (let i = 0; i < triangles.length; i++) {
      const [a, b] = [triangles[i]!, triangles[i % 3 === 2 ? i - 2 : i + 1]!];
      if (moved[a] !== BODY) continue;
      const [x, y, z] = [at[a * 3]! - middle.x, middle.y - at[a * 3 + 1]!, (at[a * 3 + 2]! - middle.z) * ahead];
      const [dx, dy, dz] = [at[b * 3]! - middle.x - x, middle.y - at[b * 3 + 1]! - y, (at[b * 3 + 2]! - middle.z) * ahead - z];
      if (i % 3 === 0 && moved[b] === BODY && moved[triangles[i + 2]!] === BODY) {
        const c = triangles[i + 2]! * 3;
        columns.triangle(-ahead * x, y, z, -ahead * dx, dy, dz, -ahead * (at[c]! - middle.x - x), middle.y - at[c + 1]! - y, (at[c + 2]! - middle.z) * ahead - z);
      }
      const n = Math.ceil(Math.max(Math.abs(dy), Math.abs(dz)) / BAND) || 1;
      for (let k = 0; k < n; k++) widths.add(x + (dx * k) / n, y + (dy * k) / n, z + (dz * k) / n);
    }
  }
};

/** glTF's figures face +Z with their left at +X, VRM 0.x's the other way about. */
const aheadOf = (l: ArmJoints, r: ArmJoints): number => Math.sign(l.upper.x - r.upper.x);

const armsOutOf = ({ joints, wrist, widths, columns, arms }: Read, bare: boolean, under: number, trousers: boolean): ArmsOut => {
  const [l, r] = joints;
  const ahead = aheadOf(l, r);
  const both = [hung(arms[FORE]!, arms[HAND]!, l, ahead, ahead), hung(arms[FORE + 1]!, arms[HAND + 1]!, r, -ahead, ahead)];
  const half = Math.abs(l.upper.x - r.upper.x) / 2;
  const room = BodyRoom.of(columns, shapeOf(joints, wrist, both, half, ahead), bare || trousers, trousers && !bare ? GIVES : under);
  return { walk: leanFor(both, half, widths, "walk"), run: leanFor(both, half, widths, "run"), room, noSkirt: trousers };
};

/** Wide trousers and the sweatshirt over them give way so far under a hanging arm (m). */
const GIVES = 0.001;
/** Whether the file has a skirt's bones and draws nothing on them: wide trousers on the skeleton of one in a skirt (Seki's, ADR-0132 E8s) widen from the waist as a skirt does, and are none. */
const noSkirtOn = (meshes: readonly AbstractMesh[]): boolean => {
  const skirted = meshes.filter((m) => m.skeleton?.bones.some((b) => SKIRT.test(b.name)));
  return skirted.length > 0 && skirted.every((m) => !drawnOn(m, (name) => SKIRT.test(name)));
};

/** Whether it is a figure in wide trousers with no skin (`skin` of `meshes`) under them: Seki of the generator. */
export const clad = (meshes: readonly AbstractMesh[], skin: readonly AbstractMesh[]): boolean => noSkirtOn(meshes) && !skin.some((m) => drawnOn(m, (name) => /Hips$/.test(name)));

/** Reads how far a loaded file's figures hold their arms out, standing as it is authored (the arms anywhere); null without skinned arms. `bare`: the meshes are the body alone, or its clothes, `under` (m) which it is; `worn`: with a garment over them, whose hem stands off as a skirt's does. */
export const readArmsOut = (meshes: readonly AbstractMesh[], by: ArmBones, bare = false, under = 0, worn = false): ArmsOut | null => {
  const joints = jointsOf(meshes, by);
  if (!joints) return null;
  const read: Read = { joints, wrist: wristOf(meshes, by), widths: new Widths(), columns: new BodyColumns(), arms: [[], [], [], []] };
  gather(meshes, by, read);
  return armsOutOf(read, bare, under, !worn && noSkirtOn(meshes));
};

/** By the file's own room: what its figures hold their arms out for in the garments of each name. */
const dressed = new WeakMap<BodyRoom, Map<string, ArmsOut | null>>();

/**
 * The arms of a figure that has put garments on over its file's clothes, or taken them off (G-2098): read from the
 * model's meshes and the garments', once for a file and a set of garments. `worn`: skinned to the model's skeleton.
 */
export const wearArmsOut = (now: ArmsOut, meshes: readonly AbstractMesh[], worn: readonly { readonly id: string; readonly mesh: AbstractMesh }[], by: ArmBones): ArmsOut => {
  const bare = now.bare ?? now;
  if (!bare.room || worn.length === 0) return bare;
  let known = dressed.get(bare.room);
  if (!known) dressed.set(bare.room, (known = new Map()));
  const key = worn.map((w) => w.id).sort().join();
  if (!known.has(key)) known.set(key, readArmsOut([...meshes, ...worn.map((w) => w.mesh)], by, false, 0, true));
  const read = known.get(key);
  return read ? { ...bare, ...read, bare } : bare;
};
