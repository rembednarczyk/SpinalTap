import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { type Sole, solesOf } from "../soles";
import { toesUp } from "../toes-up";
import { type FullBody, fullBodyOf, headJoint, hipJoint, pointOnGround } from "./full-body";
import { EXTRA, type FullShown, fullShown } from "./full-pose";
import { fullClears } from "./full-share";
import { moveAnkle } from "./ground";
import { rotationOf } from "./pose-lay";
import { ROLL_TIME } from "./roll-clips";
import { rollAt, rollCovered } from "./roll-at";
import { calmLeft } from "./cut-blow";
import { getsUp, heldBack } from "./takedown-clips";

/*
 * The feet of a figure that shows every bone of its clip as high over the ground as the clip has them (G-2252). The turns are
 * the original's and its legs are not hers, so a boot came to be 3.6 cm in the ground and another 2.6 cm over it. The body
 * goes with the foot it stands on, the rest is the knees', and a foot keeps the way the clip has it turned: what retargeters do
 * after the turns (`full-math.ts` of the importer).
 */

/** A foot this high over the ground in the clip (m) is less and less brought to its height: under the first wholly, over the second only out of the ground. */
const NEAR = [0.12, 0.4] as const;
/** The body goes up and down with the feet as far as it stands: its up over these. */
const UPRIGHT = [0.5, 0.85] as const;
/** The knees' turn moves the hips a leg too short leaves short of the ground, so it is gone over again. */
const TIMES = 3;
const FOOT = EXTRA.indexOf("footL");
const TOES = EXTRA.indexOf("toesL");
const SIDES = [0, 1] as const;
const turn = new Quaternion();

const smooth = (x: number, [from, to]: readonly [number, number]): number => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

const flats = new WeakMap<Sole, readonly Vector3[]>();
/** The boot's points with it lying flat, from the ankle. */
const flatOf = (s: Sole): readonly Vector3[] => {
  let out = flats.get(s);
  if (!out) {
    const q = Quaternion.RotationAxis(Vector3.RightReadOnly, -s.flat);
    flats.set(s, (out = Array.from({ length: s.points.length / 3 }, (_, i) => new Vector3(s.points[i * 3]!, s.points[i * 3 + 1]!, s.points[i * 3 + 2]!).applyRotationQuaternion(q))));
  }
  return out;
};

/** A leg as it is now, in the body's frame: the ankle, the turns of the shin and of the foot since it lay flat, and how high its boot's lowest point is over the ground. */
interface Leg {
  readonly ankle: Vector3;
  readonly shin: Quaternion;
  readonly foot: Quaternion;
  readonly low: number;
}
const legAt = (rig: CharacterRig, body: FullBody, shown: FullShown, side: 0 | 1): Leg => {
  const soles = solesOf(rig);
  const s = soles.feet[side];
  const thigh = rotationOf(side === 0 ? rig.legL : rig.legR);
  const shin = thigh.multiply(rotationOf(side === 0 ? rig.kneeL : rig.kneeR));
  const ankle = hipJoint(rig, body, side).addInPlace(new Vector3(0, -s.thigh, 0).applyRotationQuaternion(thigh)).addInPlace(s.shin.applyRotationQuaternion(shin));
  const stiff = shin.multiply(Quaternion.RotationAxis(Vector3.RightReadOnly, toesUp(rig)[side] + s.flat));
  const foot = Quaternion.Slerp(stiff, shin.multiply(shown.turns[FOOT + side]!), shown.w[FOOT + side]!);
  const toes = Quaternion.Slerp(foot, foot.multiply(shown.turns[TOES + side]!), shown.w[TOES + side]!);
  const up = Vector3.Up().applyRotationQuaternion(Quaternion.Inverse(rotationOf(rig.body))).multiplyByFloats(soles.wide, 1, soles.wide);
  const ball = body.ball[side];
  const joint = ball.applyRotationQuaternion(foot);
  // The upright told in the boot's frame and in the toes', not every corner turned into the body's: a dozen times a frame, a figure.
  const [inFoot, inToes] = [foot, toes].map((q) => up.applyRotationQuaternion(Quaternion.Inverse(q))) as [Vector3, Vector3];
  const over = Vector3.Dot(joint, up) - Vector3.Dot(ball, inToes);
  let low = Infinity;
  for (const p of flatOf(s)) low = Math.min(low, p.z > ball.z ? p.x * inToes.x + p.y * inToes.y + p.z * inToes.z + over : p.x * inFoot.x + p.y * inFoot.y + p.z * inFoot.z);
  return { ankle, shin, foot, low: rig.body.position.y + Vector3.Dot(ankle, up) + low };
};

/** Where a leg's knee is, in the root's frame. */
export const kneeOf = (rig: CharacterRig, body: FullBody, side: 0 | 1): Vector3 => {
  const thigh = rotationOf(side === 0 ? rig.legL : rig.legR);
  const at = hipJoint(rig, body, side).addInPlace(new Vector3(0, -solesOf(rig).feet[side].thigh, 0).applyRotationQuaternion(thigh));
  return at.applyRotationQuaternion(rotationOf(rig.body)).addInPlace(rig.body.position);
};

/** Where a leg's ankle is, in the root's frame. */
export const ankleOf = (rig: CharacterRig, body: FullBody, side: 0 | 1): Vector3 => {
  const shin = rotationOf(side === 0 ? rig.legL : rig.legR).multiply(rotationOf(side === 0 ? rig.kneeL : rig.kneeR));
  return solesOf(rig).feet[side].shin.applyRotationQuaternion(rotationOf(rig.body).multiply(shin)).addInPlace(kneeOf(rig, body, side));
};

/** Moves an ankle `up` (m); the foot stays turned as it was: the clip's, over a shin that has turned. */
const liftAnkle = (rig: CharacterRig, shown: FullShown, side: 0 | 1, up: number): void => {
  const shin = (): Quaternion => rotationOf(side === 0 ? rig.legL : rig.legR).multiply(rotationOf(side === 0 ? rig.kneeL : rig.kneeR));
  const was = shin();
  moveAnkle(rig, side, new Vector3(0, up, 0));
  Quaternion.Inverse(shin()).multiplyToRef(was, turn).multiplyToRef(shown.turns[FOOT + side]!, shown.turns[FOOT + side]!);
};

/** The hips `by` metres down over bent knees, the feet where they are. */
export const sinkHips = (rig: CharacterRig, shown: FullShown, by: number): void => {
  if (by <= 1e-4) return;
  rig.body.position.y -= by;
  for (const side of [0, 1] as const) liftAnkle(rig, shown, side, by);
};

/** When of a roll she is on the ground whatever the clip's height says (s): from her back on to her feet, eased at both ends. */
const ROLLED = [0.42, 0.52, ROLL_TIME - 0.05, ROLL_TIME] as const;
/** How thick she is about the knees, and from the middle of the pelvis down (m). */
const [KNEE, SEAT] = [0.055, 0.11];
/** Coming up from a roll the pelvis is no higher than from the first to the second (m) over these seconds, a little into the run after it: the run's legs under the clip's push it up at once. */
const [RISES, UP_FROM, UP_BY] = [[0.2, 0.95], 0.6, ROLL_TIME + 0.12] as const;
/** Seconds since a figure's roll began, kept until it is all up. */
const rolled = new WeakMap<CharacterRig, number>();
const rolledFor = (rig: CharacterRig, dt: number): number | null => {
  const last = rolled.get(rig);
  // One that ended before its time ends there.
  const t = rollAt(rig) ?? (last !== undefined && last > ROLL_TIME - 0.1 ? Math.max(last, ROLL_TIME) + dt : null);
  if (t === null || t >= UP_BY || rig.dying !== null) rolled.delete(rig);
  else rolled.set(rig, t);
  return rolled.get(rig) ?? null;
};
/** Coming up from a roll she is on the ground by the lowest of her, a boot, a knee or the seat, and goes up evenly, over bent knees. */
export const rollOnGround = (rig: CharacterRig, dt: number): void => {
  const shown = fullShown(rig);
  const body = fullBodyOf(rig);
  const t = rolledFor(rig, dt);
  if (!shown || !body || t === null) return;
  const down = smooth(t, [ROLLED[0], ROLLED[1]]);
  const w = down * (1 - smooth(t, [ROLLED[2], ROLLED[3]]));
  if (down <= 0) return;
  const high = (): number => body.hips.applyRotationQuaternion(rotationOf(rig.body)).y + rig.body.position.y;
  sinkHips(rig, shown, down * Math.max(0, high() - RISES[0] - (RISES[1] - RISES[0]) * smooth(t, [UP_FROM, UP_BY])));
  const seat = high() - SEAT;
  const low = Math.min(seat, ...([0, 1] as const).flatMap((side) => [kneeOf(rig, body, side).y - KNEE, legAt(rig, body, shown, side).low]));
  rig.body.position.y -= w * low;
};

/** A head going over in a roll is no lower than this (its joint, m): a man's longer back put it 8 cm in the ground. */
const HEAD = 0.045;
/** Rolling, the body goes up as far as the head asks, or the lower elbow `elbow` high (m), the feet where they are. */
export const headOffGround = (rig: CharacterRig, elbow: number): void => {
  const shown = fullShown(rig);
  const body = fullBodyOf(rig);
  if (!shown || !body || rollAt(rig) === null || rig.dying !== null) return;
  const head = rig.body.position.y + headJoint(rig, body).applyRotationQuaternion(rotationOf(rig.body)).y;
  const up = Math.max(HEAD - head, -elbow) * shown.w[EXTRA.indexOf("upperChest")]!;
  if (up <= 1e-4) return;
  rig.body.position.y += up;
  for (const side of SIDES) liftAnkle(rig, shown, side, -up);
};

/** The hips come up again so slowly (s, the time constant) once a clip that had them lower goes: one who stops lets go of the walk's in four frames. */
const UP_IN = 0.12;
/** Getting up, the hips of another than the heroine go up no faster than this (m/s): the clip's way up on a tall man's legs is 1.9. */
const RISE_MOST = 1.75;
/** The knees of one on its hands and knees stay so high for the boots (their joints, m). */
const KNEE_LIES = 0.075;
/** The last of a getting up's clip shows less than this (0..1) as the boots go over to the stand's own height. */
const LAST = 0.2;
/** As what is left of a pose cut short goes from a quarter to nothing its feet come to their clip's heights: leaning still, she was pulled down to them by 40 cm. */
const FOOTS = [0.75, 1] as const;
/** In a roll or on its way out of one cut short, or of a cover gone: the hips go as that pose has them, not after the feet. */
const ownWay = (rig: CharacterRig): boolean => (rollAt(rig) !== null && !rollCovered(rig)) || calmLeft(rig) > 0;
/** How high a getting up last had the hips (m). */
const risen = new WeakMap<CharacterRig, number>();
/** How far the feet had the hips off their pose last frame (m), how much of the clip showed then, and how much lower they still are than that. */
const sunk = new WeakMap<CharacterRig, { by: number; w: number; over: number }>();
/** How far under their pose the feet last had the hips of a figure that shows every bone (m): a walk's clip has them 5 cm lower. */
export const sunkBy = (rig: CharacterRig): number => Math.max(0, -(sunk.get(rig)?.by ?? 0));
const riseSlowly = (rig: CharacterRig, shown: FullShown, body: FullBody, by: number, w: number, dt: number): void => {
  const s = sunk.get(rig) ?? { by: 0, w: 0, over: 0 };
  sunk.set(rig, s);
  // A roll has the hips its own way (`rollOnGround`), one cut short too, and a getting up ends standing.
  if (ownWay(rig) || getsUp(rig)) s.over = 0;
  else if (w < s.w) s.over += Math.max(0, Math.min(by, 0) - s.by);
  s.over *= Math.exp(-dt / UP_IN);
  if (fullClears(rig) && (getsUp(rig) || rig.knockedAt !== undefined)) {
    const high = body.hips.applyRotationQuaternion(rotationOf(rig.body)).y + rig.body.position.y;
    s.over = Math.max(0, high - (risen.get(rig) ?? high) - RISE_MOST * dt);
    risen.set(rig, high - s.over);
  } else risen.delete(rig);
  [s.by, s.w] = [by, w];
  if (s.over < 1e-3) return;
  const was = SIDES.map((side) => legAt(rig, body, shown, side).foot);
  rig.body.position.y -= s.over;
  for (const side of SIDES) {
    moveAnkle(rig, side, new Vector3(0, s.over, 0));
    // The boot stays turned as it was, however the shin has turned over it.
    Quaternion.Inverse(legAt(rig, body, shown, side).shin).multiplyToRef(was[side]!, shown.turns[FOOT + side]!);
    shown.w[FOOT + side] = 1;
  }
};

/** Boots both higher than from the first to the second (m) have nothing to stand on: a run between two steps. */
const FLIES = [0.01, 0.04] as const;
/** Running, the body goes after its feet so slowly (s, the time constant), more than a step, and goes up and down as its clip does: the knees take the rest. How long after a flight a step is still a run's (s). */
const [EVENS, RUNS] = [0.5, 0.4];
/** How high the feet have the body over the way its clip goes up and down (m), and how much of a run it is (0..1): none for one who walks, whose boots never both leave the ground. */
const strides = new WeakMap<CharacterRig, { by: number; run: number }>();
/** How high the body of one who steps goes for its feet, `want` where they ask it at once, `rise` how high the clip has it over a crouch or a landing, `flies` how much of a flight it is, `w` how much of the clip shows: at the feet's word alone the head nodded once more in every flight, and one who goes down into a crouch is held up only as far as it still runs. */
const evenly = (rig: CharacterRig, want: number, rise: number, flies: number, w: number, dt: number): number => {
  const s = strides.get(rig) ?? { by: want - rise, run: 0 };
  strides.set(rig, s);
  s.run = Math.max(flies, s.run * Math.exp(-dt / RUNS));
  s.by += (want - rise - s.by) * (s.run < 1e-4 ? 1 : 1 - Math.exp(-dt / (EVENS * s.run)));
  return want + w * (s.by + rise - want);
};

/** Brings the feet to their clip's heights, after every pose of the frame and before the hands (`full-hands.ts`). */
export const fullFeet = (rig: CharacterRig, dt: number): void => {
  const shown = fullShown(rig);
  const body = fullBodyOf(rig);
  if (!shown || !body || rig.dying !== null) return void sunk.delete(rig);
  const high = rig.body.position.y;
  const w = Math.max(shown.w[FOOT]!, shown.w[FOOT + 1]!) * smooth(1 - calmLeft(rig), FOOTS);
  feetAsClip(rig, shown, body, w, dt);
  riseSlowly(rig, shown, body, rig.body.position.y - high, w, dt);
};
const feetAsClip = (rig: CharacterRig, shown: FullShown, body: FullBody, w: number, dt: number): void => {
  if (w < 1e-3) return void strides.delete(rig);
  const { feet } = solesOf(rig);
  const legs = [legAt(rig, body, shown, 0), legAt(rig, body, shown, 1)] as const;
  const want = shown.low.map((low, i) => low * (feet[i]!.thigh + feet[i]!.shin.length())) as [number, number];
  const near = want.map((high) => 1 - smooth(high, NEAR)) as [number, number];
  /** Killed or knocked out on the way up, it slumps on its boots as they are turned now: `legsOnGround` knows them stiff on the shins alone, and a ganger's was 5 cm in the ground as the clip's went. */
  const slumps = fullClears(rig) && heldBack(rig) === "now";
  /** How much higher each is to be: near the ground as the clip has it, further off only out of the ground. */
  const to = legs.map(({ low }, i) => {
    const by = near[i]! * (want[i]! - low);
    return slumps ? Math.max(0, low + w * by) : low + w * (by + Math.max(0, -(low + by)));
  }) as [number, number];
  const up = smooth(Vector3.Up().applyRotationQuaternion(rotationOf(rig.body)).y, UPRIGHT);
  const stands = up * w;
  // A roll, one cut short that gives way and a getting up have the hips their own way.
  const steps = !ownWay(rig) && !getsUp(rig) && rig.knockedAt === undefined;
  // Bent legs that give way to straight ones had both boots over the ground, a taller figure's 2.5 cm.
  if (fullClears(rig) && getsUp(rig)) {
    const hangs = Math.max(0, Math.min(to[0], to[1]) - Math.min(want[0], want[1])) * up * Math.min(1, w / LAST);
    to[0] -= hangs;
    to[1] -= hangs;
  }
  /** On its hands and knees a boot comes down only as far as the knee has room: a broad man's went 7 cm into the ground. */
  const lies = fullClears(rig) && getsUp(rig) && up < 1;
  const both = near[0] ** 2 + near[1] ** 2;
  const asked = both > 1e-6 ? stands * Math.max(near[0], near[1]) * ((near[0] ** 2 * (to[0] - legs[0].low) + near[1] ** 2 * (to[1] - legs[1].low)) / both) : 0;
  const flies = steps ? w * smooth(Math.min(want[0], want[1]), FLIES) : 0;
  if (!steps) strides.delete(rig);
  const { y } = rig.body.position;
  rig.body.position.y = steps ? evenly(rig, y + asked, shown.dips + shown.rise * (feet[0]!.thigh + feet[0]!.shin.length()), flies, w, dt) : y + asked;
  for (let i = 0; i < TIMES; i++) {
    let short = 0;
    for (const side of [0, 1] as const) {
      const now = legAt(rig, body, shown, side);
      const by = to[side] - now.low;
      const knee = (): number => pointOnGround(rig, kneeOf(rig, body, side)).y;
      const was = lies && by < 0 ? knee() : 0;
      liftAnkle(rig, shown, side, by);
      if (was > 0) {
        const down = was - knee();
        const over = Math.min(down, Math.min(was, KNEE_LIES) - was + down);
        if (over > 1e-4) {
          liftAnkle(rig, shown, side, (-by * over) / down);
          to[side] = legAt(rig, body, shown, side).low;
        }
      }
      short = Math.max(short, (1 - flies) * near[side] * (legAt(rig, body, shown, side).low - to[side]));
    }
    if (short < 1e-3) return;
    rig.body.position.y -= stands * short;
  }
};
