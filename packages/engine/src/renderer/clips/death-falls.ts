import type { Vec3 } from "@seki/core";
import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import type { BodyClip } from "./body-clip";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, mirrorFrame, sampleBody } from "./body-sample";
import { DEATH_CLIPS } from "./death-clips.generated";
import { smooth } from "./lay-frame";
import type { LyingWay } from "./lying-lift";

/*
 * The falls of the death clips (ADR-0090, ADR-0145 stage 5b), one for each way a hit throws a body: from the front on its
 * back, from behind on its face, from a side over to the other, in the head from the front on its back and from behind onto
 * its face over the knees; of one crouched, onto its face from the knee, and hit from the front it sits back and lies down on
 * its back. Each also turned left for right.
 */

export const FALL_WAYS = ["front", "back", "head", "headBack", "side", "crouch", "crouchFront"] as const;
export type FallWay = (typeof FALL_WAYS)[number];

export interface Fall {
  readonly way: FallWay;
  readonly clip: BodyClip;
  /** Left for right. */
  readonly mirror: boolean;
  readonly lies: LyingWay;
  /**
   * From when to when (seconds of the clip) its carry along the ground is shortened (`DEATH_CARRY`): while the body comes
   * down and the legs fly up after it, and nothing stands on the feet. Shortened the whole way through, as far as the
   * hips had gone, the feet slid under it from the first step on (G-1153).
   */
  readonly slips: readonly [number, number];
  /** The farthest it carries the hips from where the figure stood (m). */
  readonly carry: number;
  /** The model's hips are as high as the clip's all the way down: with the trunk half over they came up again. */
  readonly levels: boolean;
  /** It goes down over its knees, onto its front. */
  readonly kneels: boolean;
  /** Seconds into the clip it goes down from, for one already low: the crouched ones' first stay or come up off the knee. */
  readonly downFrom: number;
}

const CLIPS: Readonly<Record<FallWay, Omit<Fall, "way" | "mirror" | "kneels" | "downFrom" | "carry" | "levels">>> = {
  front: { clip: BODY_CLIPS.deathFront, lies: "front", slips: [0.7, 1.5] },
  back: { clip: BODY_CLIPS.deathBack, lies: "back", slips: [1.05, 1.85] },
  head: { clip: BODY_CLIPS.deathHead, lies: "head", slips: [1.1, 1.75] },
  headBack: { clip: DEATH_CLIPS.deathHeadBack, lies: "headBack", slips: [0.2, 1.1] },
  side: { clip: DEATH_CLIPS.deathRight, lies: "side", slips: [1.05, 1.8] },
  crouch: { clip: DEATH_CLIPS.deathCrouch, lies: "crouch", slips: [0.95, 1.55] },
  crouchFront: { clip: DEATH_CLIPS.deathCrouchFront, lies: "crouchFront", slips: [0.4, 1.3] },
};
/**
 * The farthest the clips carry the hips from where the figure stood (m). The clips' own carry ends 1.11 m (“Death”) and
 * 1.14 m (“Death From The Back”) from there, 0.38 m in the head: a body the simulation keeps (ADR-0119 §4) lies with its hips
 * about 0.6 m from its entity, so that picking it up and finding it go with the picture. Longer carries are shortened to this.
 */
export const DEATH_CARRY = 0.5;
/** Over its knees it goes further, or the legs went back from under it for the trunk to lie down where they had been. */
const CARRIES: Readonly<Partial<Record<FallWay, number>>> = { headBack: 0.85, crouch: 0.75, crouchFront: 0.36 };
const FALLS = Object.fromEntries(FALL_WAYS.map((way) => [way, [false, true].map((mirror) => ({ way, mirror, kneels: way === "headBack" || way === "crouch", downFrom: way === "crouch" || way === "crouchFront" ? 0.34 : 0, carry: CARRIES[way] ?? DEATH_CARRY, levels: way !== "front" && way !== "back" && way !== "head", ...CLIPS[way] }))])) as unknown as Readonly<Record<FallWay, readonly [Fall, Fall]>>;

/**
 * The simulation's hit boxes (`world/hitboxes.ts`), at hips `STAND` high: one from the front or from behind lands on a face at
 * least so far ahead or back (the arms', the nearest), and a body crouched has them so far ahead. Nearer than that it came from the side.
 */
const [STAND, FACE, LEANS] = [0.92, 0.09, 0.06];

/** The fall of a hit at `at` (world), in the head or not, on a figure crouched or standing; from the right, as the side's clip has it, or turned over from the left. */
export const fallFrom = (rig: CharacterRig, hit: { readonly at: Vec3; readonly head: boolean } | null, crouched: boolean): Fall => {
  if (!hit) return FALLS.front[0];
  rig.root.computeWorldMatrix(true);
  const d = rig.root.getDirection(Vector3.Forward());
  const [x, z] = [hit.at.x - rig.root.position.x, hit.at.z - rig.root.position.z];
  const scale = rig.legL.position.y / STAND;
  const [ahead, right] = [d.x * x + d.z * z - (crouched ? LEANS * scale : 0), d.z * x - d.x * z];
  if (Math.abs(right) > Math.abs(ahead) && (hit.head || Math.abs(ahead) < FACE * scale)) return FALLS.side[right > 0 ? 0 : 1];
  if (crouched) return FALLS[hit.head || ahead < 0 ? "crouch" : "crouchFront"][0];
  if (ahead < 0) return FALLS[hit.head ? "headBack" : "back"][0];
  return FALLS[hit.head ? "head" : "front"][0];
};

/** The same fall the other way round, its other foot ahead. */
export const turnedOver = (fall: Fall): Fall => FALLS[fall.way][fall.mirror ? 0 : 1];

/** So much of it is left for when one comes down off its knees onto its face (s): thicker knees than the clip's went 14 cm on along the ground. */
const LATE = { share: 0.35, from: 2.2, to: 2.55 } as const;
/** How much of what a fall is shortened by is gone `t` seconds into its clip, none of it yet at `skip`, where the fall begins. */
export const slipAt = ({ way, slips: [from, to] }: Fall, t: number, skip: number): number => {
  const late = way === "headBack" ? LATE.share * smooth((t - LATE.from) / (LATE.to - LATE.from)) : 0;
  const gone = smooth((skip - from) / (to - from));
  return gone < 1 ? ((smooth((t - from) / (to - from)) - gone) / (1 - gone)) * (way === "headBack" ? 1 - LATE.share : 1) + late : 1;
};
/** How high the feet go over the ground meanwhile, of 1 at the fastest. */
export const overAt = ({ slips: [from, to] }: Fall, t: number): number => {
  const k = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return Math.sqrt(4 * k * (1 - k));
};

/** One over onto its side leans that way with the hips, not after them: the trunk is so far ahead of the clip's (s) from the first of these seconds of it on, and together with it again over the last ones. */
const LEADS = { by: 0.09, from: [1, 1.25], to: [1.6, 1.9] } as const;
/** From how far over on its side to how far (the sine of its roll) the trunk comes to lie along the ground, as much of the way, and the head down onto it (radians at the neck): on broader shoulders than the clip's both hung in the air. */
const ON_SIDE = { from: 0.6, to: 0.9, flat: 0.65, head: 0.42 } as const;
/** How far over on its side a trunk turned to `q` is, 0..1. */
export const onSide = (q: Quaternion): number => smooth((Math.abs(Vector3.Right().applyRotationQuaternion(q).y) - ON_SIDE.from) / (ON_SIDE.to - ON_SIDE.from));

/** On its face the trunk of the clips goes down from the hips to the shoulders, which are thin there: this much of that is taken out, or the seat was twice as high as the back. */
const ALONG = 0.75;
const laidAlong = (q: Quaternion): Quaternion => {
  const up = Vector3.Up().applyRotationQuaternion(q);
  if (up.y >= 0) return q;
  return Quaternion.FromUnitVectorsToRef(up, new Vector3(up.x, up.y * (1 - ALONG), up.z).normalize(), new Quaternion()).multiply(q);
};

/** The whole figure as the fall has it `t` seconds into its clip. */
export const fallFrame = ({ way, clip, mirror, kneels }: Fall, t: number): BodyFrame => {
  const at = (s: number): BodyFrame => (mirror ? mirrorFrame(sampleBody(clip, s, false)) : sampleBody(clip, s, false));
  const own = at(t);
  if (kneels) return { ...own, chest: laidAlong(own.chest) };
  if (way !== "side") return own;
  const { by, from, to } = LEADS;
  const lead = by * smooth((t - from[0]) / (from[1] - from[0])) * (1 - smooth((t - to[0]) / (to[1] - to[0])));
  const upper = lead > 0 ? at(t + lead) : own;
  const over = onSide(upper.chest);
  const up = Vector3.Up().applyRotationQuaternion(upper.chest);
  const flat = new Vector3(up.x, up.y * (1 - ON_SIDE.flat * over), up.z).normalize();
  const turn = Quaternion.FromUnitVectorsToRef(up, flat, new Quaternion());
  const down = ON_SIDE.head * over * Math.sign(Vector3.Right().applyRotationQuaternion(upper.chest).y);
  return { ...own, chest: turn.multiply(upper.chest), head: Quaternion.RotationAxis(Vector3.Forward(), down).multiply(upper.head), arms: upper.arms, fingers: upper.fingers };
};
