import { MELEE_KNOCKDOWN } from "@seki/core";
import { type AbstractMesh, Vector3 } from "../src/babylon";
import { startStagger } from "../src/renderer/characters";
import { type armScene, worldOf } from "./arm-scene";

/* Where the skin of a figure on the ground and getting up off it is, told on the skinned meshes (G-2193, G-2211). */

type Scene = ReturnType<typeof armScene>;
type Dressed = Awaited<ReturnType<Scene["dressed"]>>;
const HANGS = /skirt|sleeve|hair|coat|tie/i;
const TRUNK = /Hips|Spine|Chest|UpperLeg/;
const LEFT_BOOT = /L_(Foot|Toe)/;
const LEFT_HAND = /L_(Hand|Thumb|Index|Middle|Ring|Little)/;
/** The lowest point of the skin and the clothes on it, of all but the left hand, of the trunk and the thighs, and of the left boot (m). */
export const lowest = (d: Dressed): { low: number; rest: number; trunk: number; boot: number; of: string } => {
  let [low, rest, trunk, boot, name] = [Infinity, Infinity, Infinity, Infinity, ""];
  const p = new Vector3();
  for (const m of d.meshes as AbstractMesh[]) {
    const bones = m.skeleton?.bones;
    // The backpack (G-2149) goes into the ground under a back that lies on it: raised by its depth the figure would hang over it.
    if (!bones || m.metadata?.toonSource?.source?.part === "hair" || m.name.endsWith("-pack")) continue;
    m.skeleton!.prepare(true);
    const [at, world, of, share] = [m.getPositionData(true)!, m.computeWorldMatrix(true), m.getVerticesData("matricesIndices")!, m.getVerticesData("matricesWeights")!];
    for (const i of new Set(m.getIndices()!)) {
      let most = i * 4;
      for (let k = most + 1; k < i * 4 + 4; k++) if (share[k]! > share[most]!) most = k;
      const bone = bones[of[most]!]!.name;
      if (HANGS.test(bone)) continue;
      const { y } = Vector3.TransformCoordinatesFromFloatsToRef(at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!, world, p);
      if (y < low) [low, name] = [y, bone];
      if (!LEFT_HAND.test(bone)) rest = Math.min(rest, y);
      if (TRUNK.test(bone)) trunk = Math.min(trunk, y);
      if (LEFT_BOOT.test(bone)) boot = Math.min(boot, y);
    }
  }
  return { low, rest, trunk, boot, of: name };
};

/** The two ways up: woken after a takedown, off its chest, and after a knockdown, off its back. */
export const RISES = ["woken", "knocked"] as const;
export type Rise = (typeof RISES)[number];
/** Frames (30 a second) of a way up that are looked at: of a knockdown from where it lies. */
const FRAMES = { woken: [0, 92], knocked: [42, 154] } as const;
/** How high the hips of the model itself are (m). */
const pelvis = (d: Dressed): number => (worldOf(d.legs[0]![0]!).y + worldOf(d.legs[1]![0]!).y) / 2;

export interface Risen {
  /** The deepest the skin was in the ground (m, negative in it), all but the left hand and all of it once the clip has the arms (0.25 s in). */
  readonly rest: number;
  readonly all: number;
  /** The highest the lowest point of it was over the ground once it stands (its last second). */
  readonly over: number;
  /** The most the hips went up or down in a frame (m). */
  readonly jump: number;
  readonly said: string;
}
/** `cast` getting up `way`, looked at every `every` frames. */
export const rising = async (s: Scene, cast: string, way: Rise, every = 2): Promise<Risen> => {
  const d = await s.dressed(cast);
  s.go(d, {}, 10);
  const [from, to] = FRAMES[way];
  if (way === "woken") s.go(d, { with: { unconscious: true } }, 80);
  else {
    startStagger(d.rig, MELEE_KNOCKDOWN);
    s.go(d, {}, from);
  }
  let [rest, all, over, jump, was, said] = [Infinity, Infinity, -Infinity, 0, pelvis(d), ""];
  for (let i = from; i < to; i++) {
    s.go(d, {}, 1);
    const now = pelvis(d);
    jump = Math.max(jump, Math.abs(now - was));
    was = now;
    if ((i - from) % every > 0) continue;
    const l = lowest(d);
    if (l.rest < rest) [rest, said] = [l.rest, `${l.of}, frame ${i}`];
    if (i >= from + 8 && l.low < all) all = l.low;
    if (i >= to - 30) over = Math.max(over, l.low);
  }
  s.leave(d);
  return { rest, all, over, jump, said };
};
