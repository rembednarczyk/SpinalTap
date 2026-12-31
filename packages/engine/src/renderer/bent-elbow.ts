import { type Matrix, Quaternion, type TransformNode, Vector3 } from "../babylon";
import { normaliseBoneName } from "./bone-names";
import { EXTRA, type FullShown } from "./clips/full-pose";

/*
 * An arm its file has bound with a bent elbow, hung straight for the clips that have every bone (G-2252, G-2254). They tell the
 * arms on the ground from a straight one; under way the bent ones hang clear of the hips.
 */

/** An elbow bent further than this as bound is straightened (radians): Mori's file has 26 degrees, the others' about 3. */
const BENT = (10 * Math.PI) / 180;
/** The way from the wrist to the middle knuckle goes so far out from the forearm's in the files (radians). */
const HAND_OUT = (10 * Math.PI) / 180;
const MIDDLE_KNUCKLE = ["lmiddle1", "rmiddle1"] as const;
const COLLARS = EXTRA.indexOf("clavicleL");
const NONE = Quaternion.Identity();

/** The turn that hangs a bone of such an arm straight, and the arm's side. */
export interface Straight {
  readonly turn: Quaternion;
  readonly side: 0 | 1;
}

/** What takes the bend a file's elbow has as bound out of a forearm that hangs; nothing for the few degrees most have. */
export const straightFore = (side: 0 | 1, hand: TransformNode | null, rest: Matrix, down: Vector3): Straight | null => {
  if (!hand) return null;
  const along = Vector3.TransformNormal(hand.position, rest).normalize();
  if (Vector3.Dot(along, down) > Math.cos(BENT)) return null;
  return { turn: Quaternion.FromUnitVectorsToRef(along, down, new Quaternion()), side };
};

/** ... and the hand of such an arm (`fore`) hangs from it as the others' do: turned with the forearm alone, Mori's fingertips went 4 cm into the ground under a palm laid flat. `toModel`: from the rig body's frame to the model's. */
export const straightHand = (fore: Straight | null, hand: TransformNode, rest: Matrix, toModel: Matrix, prefix: string): Straight | null => {
  if (!fore) return null;
  const { side } = fore;
  const knuckle = hand.getChildren((n): n is TransformNode => normaliseBoneName(n.name, prefix) === MIDDLE_KNUCKLE[side], true)[0];
  if (!knuckle) return null;
  const hangs = Vector3.TransformNormal(new Vector3((side ? 1 : -1) * Math.sin(HAND_OUT), -Math.cos(HAND_OUT), 0), toModel).normalize();
  return { turn: Quaternion.FromUnitVectorsToRef(Vector3.TransformNormal(knuckle.position, rest).normalize(), hangs, new Quaternion()), side };
};

/** The turn the bone has now into `out`; false: none. */
export const straightNow = (s: Straight | null, full: FullShown | undefined, out: Quaternion): boolean => {
  const bare = s && full ? full.straight * full.w[COLLARS + s.side]! : 0;
  if (!s || bare <= 0) return false;
  Quaternion.SlerpToRef(NONE, s.turn, bare, out);
  return true;
};
