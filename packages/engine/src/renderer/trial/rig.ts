import { type Affine, type PuppetPose, partMatrices, poseParts, rotX, rotZ, translate, identity } from "../crowd-pose";
import { PART, type PuppetDims } from "../crowd-puppet";
import { FAR_BONES, NEAR_BONES, type TrialBody } from "./library";

/**
 * The bones of a trial person (T0) from the crowd's own poses (`crowd-pose.ts`): the eleven parts of today's figure
 * carry the 24 bones of the far versions, the hand's its fingers' on L0. Pure: numbers in, matrices out.
 */

/** Which part of today's figure a bone turns with, by its number (`BONES` of `tools/crowd_trial.py`). */
const PART_OF: readonly number[] = [
  PART.pelvis, PART.pelvis, PART.torso, PART.torso, PART.head,
  PART.torso, PART.upperL, PART.foreL, PART.foreL, PART.thighL, PART.shinL, PART.shinL,
  PART.torso, PART.upperR, PART.foreR, PART.foreR, PART.thighR, PART.shinR, PART.shinR,
  PART.pelvis, PART.pelvis, PART.head, PART.torso, PART.foreR,
];
/** Bones between two parts, half of each: the spine, the neck, the shoulders (a quarter of the arm's), the skirt's sheets. */
const HALF: readonly { readonly bone: number; readonly with: number; readonly share: number }[] = [
  { bone: 1, with: PART.torso, share: 0.5 },
  { bone: 3, with: PART.head, share: 0.5 },
  { bone: 5, with: PART.upperL, share: 0.25 },
  { bone: 12, with: PART.upperR, share: 0.25 },
];
const FEET = [
  { bone: 11, thigh: "legLX", knee: "kneeL", foot: "leftFoot", part: PART.shinL },
  { bone: 18, thigh: "legRX", knee: "kneeR", foot: "rightFoot", part: PART.shinR },
] as const;
const SKIRT = [19, 20] as const;
const FINGERS = ["Thumb", "Index", "Middle", "Ring", "Little"] as const;
const SEGMENTS = ["Proximal", "Intermediate", "Distal"] as const;
/** How far a relaxed finger bends at each joint, and the thumb (radians). */
const CURL = 0.38;
const THUMB_CURL = 0.18;

/** out = a · b, 3×4 affine, row-major; `out` may be neither. */
const mulTo = (out: Affine, a: Affine, b: Affine): void => {
  for (let r = 0; r < 12; r += 4) {
    const x = a[r] as number;
    const y = a[r + 1] as number;
    const z = a[r + 2] as number;
    out[r] = x * (b[0] as number) + y * (b[4] as number) + z * (b[8] as number);
    out[r + 1] = x * (b[1] as number) + y * (b[5] as number) + z * (b[9] as number);
    out[r + 2] = x * (b[2] as number) + y * (b[6] as number) + z * (b[10] as number);
    out[r + 3] = x * (b[3] as number) + y * (b[7] as number) + z * (b[11] as number) + (a[r + 3] as number);
  }
};

/** A 3×4 affine into the shader's 16 numbers at `at`. */
const put = (out: Float32Array, at: number, m: Affine): void => {
  for (let c = 0; c < 4; c++) {
    out[at + c * 4] = m[c] as number;
    out[at + c * 4 + 1] = m[4 + c] as number;
    out[at + c * 4 + 2] = m[8 + c] as number;
    out[at + c * 4 + 3] = c === 3 ? 1 : 0;
  }
};

export interface TrialRig {
  readonly dims: PuppetDims;
  /** The rest pose into each part's frame, by part. */
  readonly rest: readonly Affine[];
  /** Each foot into its ankle's frame, and the ankle below the knee (m). */
  readonly ankles: readonly { readonly rest: Affine; readonly drop: number }[];
  /** Each finger joint's bend in the rest pose's space, from the wrist out, by bone of L0 from `FAR_BONES` on. */
  readonly fingers: readonly Affine[];
}

/** The rig of `body` at `scale` of its own height. */
export const rigOf = (body: TrialBody, scale: number): TrialRig => {
  const at = (name: string) => (body.joints[name] ?? [0, 0, 0]).map((v) => v * scale) as [number, number, number];
  const hip = at("leftUpperLeg");
  const hips: [number, number, number] = [0, hip[1], (hip[2] + at("rightUpperLeg")[2]) / 2];
  const [shoulder, elbow, knee, head, ankle] = [at("leftUpperArm"), at("leftLowerArm"), at("leftLowerLeg"), at("head"), at("leftFoot")];
  const dims: PuppetDims = {
    hipY: hips[1],
    hipX: Math.abs(hip[0]),
    thigh: hips[1] - knee[1],
    shin: knee[1],
    shoulderY: shoulder[1] - hips[1],
    shoulderX: Math.abs(shoulder[0]),
    upper: Math.abs(elbow[0] - shoulder[0]),
    fore: Math.abs(at("leftHand")[0] - elbow[0]),
    neckY: head[1] - hips[1],
  };
  const from = (p: readonly [number, number, number], turn = 0): Affine => translate(turn ? rotZ(identity(), turn) : identity(), -p[0], -p[1], -p[2]);
  const rest = partMatrices();
  const set = (part: number, m: Affine) => (rest[part] as Affine).set(m);
  set(PART.pelvis, from(hips));
  set(PART.torso, from(hips));
  set(PART.head, from([0, head[1], hips[2]]));
  for (const [side, thigh, shin, upper, fore] of [["left", PART.thighL, PART.shinL, PART.upperL, PART.foreL], ["right", PART.thighR, PART.shinR, PART.upperR, PART.foreR]] as const) {
    // The rest pose holds the arms out; the figure's arm hangs down its own frame.
    const down = side === "left" ? Math.PI / 2 : -Math.PI / 2;
    set(thigh, from([at(`${side}UpperLeg`)[0], hips[1], hips[2]]));
    set(shin, from([at(`${side}LowerLeg`)[0], knee[1], hips[2]]));
    set(upper, from(at(`${side}UpperArm`), down));
    set(fore, from(at(`${side}LowerArm`), down));
  }
  const ankles = FEET.map((f) => ({ rest: from(at(f.foot)), drop: knee[1] - ankle[1] }));
  return { dims, rest, ankles, fingers: fingersOf(at) };
};

/** The bends of the fingers' joints, each on the ones before it (a relaxed hand, the palms to the thighs). */
const fingersOf = (at: (name: string) => [number, number, number]): Affine[] =>
  (["left", "right"] as const).flatMap((side) =>
    FINGERS.flatMap((finger) => {
      let chain = identity();
      return SEGMENTS.map((segment) => {
        const p = at(`${side}${finger}${segment}`);
        const bend = (finger === "Thumb" ? THUMB_CURL : CURL) * (side === "left" ? 1 : -1);
        const joint = translate(rotZ(translate(identity(), p[0], p[1], p[2]), bend), -p[0], -p[1], -p[2]);
        const next = identity();
        mulTo(next, chain, joint);
        return (chain = next);
      });
    }),
  );

const parts = partMatrices();
const skin = partMatrices();
const a = identity();
const b = identity();

/**
 * The person's matrices at (x, y, z), facing `yaw`, in `pose`, from matrix `first` on: 24 of them, or L0's 60 with
 * `near`. Everything drawn from these numbers in the frame shows this pose.
 */
export const writeBones = (out: Float32Array, first: number, rig: TrialRig, pose: PuppetPose, x: number, y: number, z: number, yaw: number, near: boolean): void => {
  poseParts(parts, rig.dims, pose, x, y, z, yaw);
  for (let p = 0; p < skin.length; p++) mulTo(skin[p] as Affine, parts[p] as Affine, rig.rest[p] as Affine);
  const o = first * 16;
  for (let i = 0; i < FAR_BONES; i++) put(out, o + i * 16, skin[PART_OF[i] as number] as Affine);
  const blend = (bone: number, one: Affine, two: Affine, share: number) => {
    for (let k = 0; k < 12; k++) a[k] = (one[k] as number) * (1 - share) + (two[k] as number) * share;
    put(out, o + bone * 16, a);
  };
  for (const h of HALF) blend(h.bone, skin[PART_OF[h.bone] as number] as Affine, skin[h.with] as Affine, h.share);
  // The skirt's sheets go half with the legs, so a step or a seat opens them.
  for (let k = 0; k < 12; k++) b[k] = ((skin[PART.thighL] as Affine)[k] as number) * 0.5 + ((skin[PART.thighR] as Affine)[k] as number) * 0.5;
  for (const bone of SKIRT) blend(bone, skin[PART.pelvis] as Affine, b, 0.5);
  FEET.forEach((f, i) => {
    const ankle = rig.ankles[i] as TrialRig["ankles"][number];
    // The foot turns half back to level: flat while it bears, its toes down as the leg swings back.
    b.set(parts[f.part] as Affine);
    rotX(translate(b, 0, -ankle.drop, 0), -(pose[f.thigh] + pose[f.knee]) * 0.5);
    mulTo(a, b, ankle.rest);
    put(out, o + f.bone * 16, a);
  });
  if (!near) return;
  for (let i = 0; i < rig.fingers.length; i++) {
    mulTo(a, skin[i < 15 ? PART.foreL : PART.foreR] as Affine, rig.fingers[i] as Affine);
    put(out, o + (FAR_BONES + i) * 16, a);
  }
  // The eyes, the jaw, the toes and the chest, still for the trial.
  const rest = [PART.head, PART.head, PART.head, -1, -1, PART.torso];
  for (let i = 0; i < rest.length; i++) {
    const part = rest[i] as number;
    const at = o + (FAR_BONES + 30 + i) * 16;
    if (part >= 0) put(out, at, skin[part] as Affine);
    else out.copyWithin(at, o + (i === 3 ? 11 : 18) * 16, o + (i === 3 ? 12 : 19) * 16);
  }
};

/** Bones a person takes in the skeleton of its level. */
export const bonesAt = (near: boolean): number => (near ? NEAR_BONES : FAR_BONES);
