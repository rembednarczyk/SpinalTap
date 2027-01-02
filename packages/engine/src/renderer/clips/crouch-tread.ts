import { type Quaternion, Vector3 } from "../../babylon";
import { crouchSinks } from "../character-animation";
import type { CharacterRig } from "../character-rig";
import { solesOf } from "../soles";
import { tipToes } from "../toes-up";
import { type Over, treadOf } from "./crouch-feet";
import { ankleOf, ankleTipped, bootLow, footUnder, hipOf, hipsAt, kneeBends, moveAnkle, settle } from "./ground";
import { turnTowards } from "./leg-pose";
import { rotationOf } from "./pose-lay";

/* The hips and the boots of a figure that goes about crouched (ADR-0145 stage 5a), put where its walk's clips have them (`crouch-feet.ts`). */

/** Under way both boots may be this far off the ground (m), or as far as the clips have them. */
const LETS = 0.012;
/** A foot caught tipped comes flat in so long (s). */
const TIP_GOES = 0.05;

/** A leg longer than the first of these (shares of its length) reaches less and less further, never over the second: quite straight, its knee jumped 5 cm in a frame as it bent again. One let reach as far as `as` slows down only past that. */
const REACHES = [0.93, 0.985] as const;
const reach = (share: number, as = 0): number => {
  const from = Math.max(REACHES[0], as);
  const most = from + ((REACHES[1] - REACHES[0]) / (1 - REACHES[0])) * (1 - from);
  return share <= from ? share : most - (most - from) * Math.exp(-(share - from) / (most - from));
};
/** How far a knee is off its leg's line, as a share of the half of it, and a leg as straight as that (a share of its length). */
const offLine = (share: number): number => Math.sqrt(Math.max(0, 1 - share * share));
/** How straight a leg may get before it slows down, `low` of the way into the crouched walk: as the knee comes onto the line evenly, the last of it is most of the way up (by the length alone it went 7 cm in the last frame but one). */
const straightest = (upright: number, low: number): number => offLine(between(offLine(upright), offLine(REACHES[0]), Math.sqrt(low)));
type Bend = ReturnType<typeof kneeBends>;
/** A figure as it would be without the crouched walk: how high its hips are, its ankles and the lowest points of its boots (m). */
interface Upright {
  readonly hips: number;
  readonly ankles: readonly [number, number];
  readonly boots: readonly [number, number];
  /** How far its ankles are from its hips (shares of the leg). */
  readonly far: readonly [number, number];
  /** Which way its knees are bent, and the crouched walk's (`kneeBends`). */
  readonly bends: readonly [Bend, Bend];
  readonly walks: readonly [Bend, Bend];
}
const uprightOf = (rig: CharacterRig, { legs, walk, rest }: Over, crouch: number, up: number): Upright => {
  const nodes = [[rig.legL, rig.kneeL], [rig.legR, rig.kneeR]] as const;
  const now = nodes.map((n) => n.map((k) => rotationOf(k).clone()));
  const y = rig.body.position.y;
  const turn = (to: readonly (readonly Quaternion[])[]): void => nodes.forEach((n, side) => n.forEach((k, i) => turnTowards(k, to[side]![i]!, 1)));
  turn(walk);
  const walks = [kneeBends(rig, 0), kneeBends(rig, 1)] as const;
  turn(legs);
  rig.body.position.y += crouchSinks(rig, crouch) - crouchSinks(rig, rest) - up;
  rig.body.position.y += Math.max(0, footUnder(rig)) * Math.min(1, 2 * rest);
  const far = (side: 0 | 1): number => Vector3.Distance(ankleOf(rig, side), hipOf(rig, side, hip)) / (solesOf(rig).feet[side].thigh + solesOf(rig).feet[side].shin.length());
  const out: Upright = { far: [far(0), far(1)], hips: hipsAt(rig), ankles: [ankleOf(rig, 0).y, ankleOf(rig, 1).y], boots: [bootLow(rig, 0), bootLow(rig, 1)], bends: [kneeBends(rig, 0), kneeBends(rig, 1)], walks };
  turn(now);
  rig.body.position.y = y;
  return out;
};
/** How far down the hips are, `low` of the way: the knees bend evenly, and so the hips go slowly at first. */
const sinks = (low: number): number => 1 - Math.cos((low * Math.PI) / 2);
const between = (a: number, b: number, k: number): number => a + (b - a) * k;
/** A knee bent less than this (m) turns round no quicker for it. */
const BENT = 0.05;
/** Which way a knee is bent, `low` of the way from `a` to `b`, always round by ahead: the less it is bent the quicker, so it goes about as far in every frame. */
const turned = (a: Bend, b: Bend, low: number): number => {
  const grows = Math.max(BENT, b.far) / Math.max(BENT, a.far) - 1;
  return between(a.way, b.way, Math.abs(grows) < 1e-3 ? low : Math.log(1 + grows * low) / Math.log(1 + grows));
};

const to = new Vector3();
const hip = new Vector3();
/**
 * Puts the hips as high as the walk has them and the boots as far off the ground, `w` of what the legs have of it. Up from the knee (`kneel`, 0..1, how
 * far down on it she still is) the walk has the rest only.
 */
export const treadCrouched = (rig: CharacterRig, dt: number, w: number, kneel: number, up = 0, crouch = 1): void => {
  const s = treadOf(rig);
  if (!s) return;
  const stands = s.w * w;
  const k = stands * (1 - kneel);
  const low = s.over?.low ?? 1;
  const from = s.over && stands >= 1e-3 ? uprightOf(rig, s.over, crouch, up) : null;
  s.tipped = Math.max(k * low, s.tipped - dt / TIP_GOES);
  s.w = 0;
  tipToes(rig, s.feet.tip, s.tipped);
  if (stands < 1e-3) return;
  const soles = solesOf(rig);
  const leg = soles.feet[0].thigh + soles.feet[0].shin.length();
  const flat = (soles.feet[0].ankle + soles.feet[1].ankle) / 2;
  const high = s.feet.high * leg + flat;
  rig.body.position.y += ((from ? between(from.hips, high, sinks(low)) : high) - hipsAt(rig)) * k;
  const deep = (side: 0 | 1): number => (from ? Math.min(0, from.boots[side]) * (1 - low) : 0);
  for (const side of [0, 1] as const) {
    const { thigh, shin } = soles.feet[side];
    const goes = ankleOf(rig, side);
    hipOf(rig, side, hip);
    // Told by the leg as it is: under hips that come down by 14 cm the line to the ankle turned past a knee nearly on it, and that went 35 cm round in a frame.
    const way = from ? turned(from.bends[side], from.walks[side], low) : kneeBends(rig, side).way;
    // The shin leans otherwise over an ankle put elsewhere, and the boot with it: once more for that.
    for (let i = 0; i < 2; i++) {
      const walks = s.feet.lift[side] * leg + ankleTipped(rig, side, s.feet.tip[side]);
      goes.y = from ? between(from.ankles[side], walks, sinks(low)) : walks;
      goes.subtractToRef(hip, to);
      const far = to.length() / (thigh + shin.length());
      to.scaleInPlace(reach(far, from ? straightest(from.far[side], low) : 0) / far).addInPlace(hip);
      moveAnkle(rig, side, to.subtractInPlace(ankleOf(rig, side)).scaleInPlace(k), 0, way);
    }
    // Between the knee and the walk the boot is neither's: it is kept out of the ground.
    for (let i = 0; i < 2; i++) moveAnkle(rig, side, to.set(0, Math.max(0, deep(side) - bootLow(rig, side)), 0));
  }
  // A leg too short for it, or half way between the knee and the walk, had both boots up to 3 cm over the ground: the hips come down for the lower one.
  const over = Math.max(LETS, Math.min(...s.feet.lift) * leg);
  settle(rig, from ? between(Math.min(...from.boots), over, low) : over, stands);
};
