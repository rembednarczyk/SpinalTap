import { MELEE_KNOCKDOWN } from "@seki/core";
import { type AbstractMesh, Vector3, VertexBuffer } from "../src/babylon";
import { startStagger } from "../src/renderer/characters";
import { type armScene, worldOf } from "./arm-scene";
import { posesOf } from "./cloth-left";
import { weightsOf } from "./weights-of";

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

const HANDS = [LEFT_HAND, /R_(Hand|Thumb|Index|Middle|Ring|Little)/] as const;
/** Reads how high the lowest of the skin of each hand is now, left and right (m): only the hands are bent, so every frame may be looked at. */
export const handsOf = (d: Dressed): (() => [number, number]) => {
  const parts = (d.meshes as AbstractMesh[]).flatMap((m) => {
    const weights = weightsOf(m);
    if (!m.skeleton || !weights || m.name.endsWith("-pack")) return [];
    const [bones, at] = [m.getVerticesData(VertexBuffer.MatricesIndicesKind)!, m.getVerticesData(VertexBuffer.PositionKind)!];
    const most = (v: number): string => m.skeleton!.bones[bones[[0, 1, 2, 3].reduce((a, k) => (weights[v * 4 + k]! > weights[v * 4 + a]! ? k : a), 0) + v * 4]!]!.name;
    const of = HANDS.map((hand) => [...new Set(m.getIndices()!)].filter((v) => hand.test(most(v)) && !HANGS.test(most(v))));
    return of.some((vs) => vs.length > 0) ? [{ m, weights, bones, at, of }] : [];
  });
  const [p, q, sum] = [new Vector3(), new Vector3(), new Vector3()];
  return () => {
    const low: [number, number] = [Infinity, Infinity];
    for (const { m, weights, bones, at, of } of parts) {
      const [poses, world] = [posesOf(m, m.skeleton!), m.computeWorldMatrix(true)];
      for (const side of [0, 1] as const)
        for (const v of of[side]!) {
          p.set(at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!);
          sum.setAll(0);
          for (let k = v * 4; k < v * 4 + 4; k++) {
            const pose = poses[bones[k]!];
            if (weights[k]! > 0 && pose) sum.addInPlace(Vector3.TransformCoordinatesToRef(p, pose, q).scaleInPlace(weights[k]!));
          }
          low[side] = Math.min(low[side], Vector3.TransformCoordinatesToRef(sum, world, q).y);
        }
    }
    return low;
  };
};

/** The deepest a hand comes in the next `frames`, and the most a wrist goes in one of them (m). */
export const watchHands = (s: Scene, d: Dressed, doing: Parameters<Scene["go"]>[1], frames: number): { low: number; fast: number } => {
  const read = handsOf(d);
  const wrists = (): Vector3[] => d.bones.map((b) => worldOf(b.wrist).clone());
  let [low, fast, was] = [Infinity, 0, wrists()];
  for (let i = 0; i < frames; i++) {
    s.go(d, doing, 1);
    low = Math.min(low, ...read());
    const now = wrists();
    fast = Math.max(fast, ...now.map((p, k) => Vector3.Distance(p, was[k]!)));
    was = now;
  }
  return { low, fast };
};

/** The two ways up: woken after a takedown, off its chest, and after a knockdown, off its back. */
export const RISES = ["woken", "knocked"] as const;
export type Rise = (typeof RISES)[number];
/** Frames (30 a second) of a way up that are looked at: of a knockdown from where it lies. */
const FRAMES = { woken: [0, 92], knocked: [42, 154] } as const;
/** How high the hips of the model itself are (m). */
const pelvis = (d: Dressed): number => (worldOf(d.legs[0]![0]!).y + worldOf(d.legs[1]![0]!).y) / 2;

export interface Risen {
  /** The deepest the skin was in the ground (m, negative in it), all but the left hand and all of it. */
  readonly rest: number;
  readonly all: number;
  /** The highest the lowest point of it was over the ground once it stands (its last second). */
  readonly over: number;
  /** The most the hips went up or down in a frame (m). */
  readonly jump: number;
  /** The highest the lowest point of it was over the ground still on its feet, knocked off them (a third of a second to 0.9 s after the blow). */
  readonly hang: number;
  /** The most its hips went up or down in a frame of the first third of a second after the blow (m). */
  readonly reel: number;
  readonly said: string;
}
/** `cast` getting up `way`, looked at every `every` frames. */
export const rising = async (s: Scene, cast: string, way: Rise, every = 2): Promise<Risen> => {
  const d = await s.dressed(cast);
  s.go(d, {}, 10);
  const [from, to] = FRAMES[way];
  let [hang, reel] = [-Infinity, 0];
  if (way === "woken") s.go(d, { with: { unconscious: true } }, 80);
  else {
    startStagger(d.rig, MELEE_KNOCKDOWN);
    for (let i = 0, was = pelvis(d); i < 10; i++) {
      s.go(d, {}, 1);
      reel = Math.max(reel, Math.abs(pelvis(d) - was));
      was = pelvis(d);
    }
    for (let i = 10; i < 30; i += 3) {
      hang = Math.max(hang, lowest(d).low);
      s.go(d, {}, 3);
    }
    s.go(d, {}, from - 31);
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
    all = Math.min(all, l.low);
    if (i >= to - 30) over = Math.max(over, l.low);
  }
  s.leave(d);
  return { rest, all, over, jump, hang, reel, said };
};
