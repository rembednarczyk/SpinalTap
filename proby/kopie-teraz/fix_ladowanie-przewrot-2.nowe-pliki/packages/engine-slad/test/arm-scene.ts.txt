import type { ActivityId, EntityId, Transform } from "@seki/core";
import { type TransformNode, Vector3 } from "../src/babylon";
import type { CharacterDescriptor } from "../src/renderer/character-views";
import { givesAlways } from "../src/renderer/upper-fit";
import { ArmClearance, type Reading, fresh } from "./arm-clearance";
import { pressedIn } from "./dented";
import { STAND, fingerStage } from "./finger-measure";
import { serveModels } from "./game-models";

/*
 * The game's figures posed as the game does it, 30 frames a second, and where their hands are meanwhile: in the
 * clothes, off them, and how far a wrist goes in a frame (G-2104, G-2097).
 */

export const DT = 1 / 30;
/** Those the manifest has under a role of their own, beside the cast: the enemies' file and two of the first passers-by. */
export const ROLES = ["ganger", "fixer", "ripperdoc"] as const;
const viewOf = (cast: string): CharacterDescriptor =>
  (cast === "seki" ? { kind: "heroine" } : cast === "ganger" ? { kind: "enemy" } : (ROLES as readonly string[]).includes(cast) ? { kind: "npc", preset: cast } : { kind: "npc", preset: "civilian", cast }) as CharacterDescriptor;

/** A figure of each file, a child and an old one in a long skirt. */
export const CAST = ["seki", "mei", "hina", "hana", "ume", "tetsu", "kaito", "kurosawa"] as const;

/** What a figure does in a frame. */
export interface Doing {
  readonly speed?: number;
  /** Which way it goes: aside and ahead; ahead alone when not told. */
  readonly way?: readonly [number, number];
  /** How fast it turns (radians a second). */
  readonly spin?: number;
  readonly activity?: ActivityId;
  readonly with?: Partial<Transform>;
  /** How long the frame is (s); 1/30 when not told. */
  readonly dt?: number;
}

export interface Front {
  readonly ahead: number;
  readonly hand: number;
  readonly elbow: number;
}

export interface Seen {
  /** The deepest each hand and each forearm was in anything (m), and in what. */
  readonly hand: [number, number];
  readonly fore: [number, number];
  readonly into: [string, string];
  /** How far off the clothes each hand was: the nearest, the farthest and the mean (m). */
  readonly near: [number, number];
  readonly far: [number, number];
  readonly mean: [number, number];
  /** How far out from straight down each upper arm was on average, as seen from the front (degrees). */
  readonly out: [number, number];
  /** Where each hand came the furthest ahead: how far ahead (m), how far from the body's middle its knuckles were then and how far its elbow. */
  readonly front: [Front, Front];
  /** The most each wrist went in a frame against the figure (m). */
  readonly jump: [number, number];
}

const NOWHERE: Front = { ahead: -Infinity, hand: 0, elbow: 0 };

/** Where a node is, all it hangs on worked out anew; `done`: but for those worked out already in this pose, for one who asks of many. */
export const worldOf = (n: TransformNode, done = new Set<TransformNode>()): Vector3 => {
  fresh(n, done);
  return n.getWorldMatrix().getTranslation();
};

/** `fullMotion` false: nobody shows every bone of the clips (`?ruch=dawny`). */
export const armScene = (fullMotion = true) => {
  const stage = fingerStage(() => 999 as EntityId, undefined, 0, undefined, fullMotion);
  let [x, z, yaw] = [0, 0, 0];
  /** A figure as it is drawn now: where its clothes give way in every pose (`givesAlways`), with the dents. */
  const look = (id: EntityId) => {
    const rig = stage.views.rigOf(id)!;
    const own = new Set<unknown>(rig.meshes);
    const under = (n: unknown): boolean => n === rig.root || (!!(n as { parent?: unknown })?.parent && under((n as { parent: unknown }).parent));
    // What it carries is no obstacle to the hand: Ume's cane stands in hers.
    const held = (n: { name: string; parent: unknown } | null): boolean => !!n && n !== (rig.root as unknown) && (/_Hand$/.test(n.name) || held(n.parent as never));
    const meshes = stage.scene.meshes.filter((m) => under(m) && !own.has(m) && m.isEnabled() && !held(m.parent as never) && !m.name.endsWith("-cane"));
    // A model back from the pool keeps the names it was made with.
    const hips = stage.scene.transformNodes.find((n) => under(n) && n.name.endsWith("-J_Bip_C_Hips"))!;
    const bone = (name: string): TransformNode => stage.scene.transformNodes.find((n) => under(n) && n.name === hips.name.replace("C_Hips", name))!;
    const bones = (["L", "R"] as const).map((s) => ({ shoulder: bone(`${s}_UpperArm`), elbow: bone(`${s}_LowerArm`), wrist: bone(`${s}_Hand`), knuckle: bone(`${s}_Middle1`) }));
    const legs = (["L", "R"] as const).map((s) => [bone(`${s}_UpperLeg`), bone(`${s}_LowerLeg`), bone(`${s}_Foot`)]);
    return { id, rig, legs, meshes, bones: [bones[0]!, bones[1]!] as const, arms: ArmClearance.of(meshes, hips.name.replace("J_Bip_C_Hips", ""), undefined, givesAlways(rig) && pressedIn) };
  };

  /** `cast` in its model, by an id of its own choosing: the id seeds the clips and the sway, so a test measures the same whatever ran before it. `fights`: as an enemy, only those kick. */
  const dressed = async (cast: string, seed: number = 1, fights = false) => {
    serveModels();
    const id = seed as EntityId;
    // One a failed test left.
    stage.views.despawn(id, false);
    stage.acts.forget(id);
    [x, z, yaw] = [0, 0, 0];
    stage.views.spawn(id, fights && cast !== "ganger" ? ({ kind: "enemy", preset: "ganger", cast } as CharacterDescriptor) : viewOf(cast), STAND);
    await stage.ready();
    return look(id);
  };
  /** Reads the game's cast in, for a file's `beforeAll`: the first figure of the cast has all of it to wait for, about 8 s on CI. */
  const warm = async (): Promise<void> => stage.views.despawn((await dressed("mei")).id, false);
  type Dressed = Awaited<ReturnType<typeof dressed>>;
  const frame = ({ id }: Dressed, { speed = 0, way = [0, 1], spin = 0, activity, with: more, dt = DT }: Doing): void => {
    x += way[0] * speed * dt;
    z += way[1] * speed * dt;
    yaw += spin * dt;
    stage.cam.set(x, 1.6, z - 4);
    if (stage.acts.activityOf(id) !== (activity ?? null)) stage.acts.set(id, activity ?? null);
    stage.views.move(id, { ...STAND, position: { x, y: 0, z }, yaw, speed, ...more } as Transform);
    stage.views.update(dt);
  };
  /** Does it for `frames`, looking at the arms every `every`; `each` runs before a frame. */
  const watch = (d: Dressed, doing: Doing | ((i: number) => Doing), frames: number, every = 1, each?: (i: number) => void): Seen => {
    const seen: Seen = { hand: [0, 0], fore: [0, 0], into: ["", ""], near: [Infinity, Infinity], far: [0, 0], mean: [0, 0], out: [0, 0], front: [NOWHERE, NOWHERE], jump: [0, 0] };
    const at = (n: TransformNode): Vector3 => {
      const world = worldOf(n);
      return Vector3.TransformCoordinates(world, d.rig.root.getWorldMatrix().clone().invert());
    };
    const was = d.bones.map(({ wrist }) => at(wrist));
    let looks = 0;
    for (let i = 0; i < frames; i++) {
      each?.(i);
      frame(d, typeof doing === "function" ? doing(i) : doing);
      d.bones.forEach(({ wrist, elbow, knuckle }, side) => {
        const now = at(wrist);
        seen.jump[side as 0 | 1] = Math.max(seen.jump[side as 0 | 1], Vector3.Distance(now, was[side]!));
        was[side] = now;
        const k = at(knuckle);
        if (k.z > seen.front[side as 0 | 1].ahead) seen.front[side as 0 | 1] = { ahead: k.z, hand: Math.abs(k.x), elbow: Math.abs(at(elbow).x) };
      });
      if (i % every > 0) continue;
      looks++;
      const r = d.arms.read();
      for (const side of [0, 1] as const) {
        const deeper = (part: "hand" | "fore", reading: Reading): void => {
          if (reading.depth > seen[part][side]) [seen[part][side], seen.into[side]] = [reading.depth, `${part} ${reading.of} into ${reading.into}, frame ${i}`];
        };
        deeper("fore", r.fore[side]);
        deeper("hand", r.hand[side]);
        const { gap } = r.hand[side];
        seen.near[side] = Math.min(seen.near[side], gap);
        seen.far[side] = Math.max(seen.far[side], gap);
        seen.mean[side] += gap;
        const arm = at(d.bones[side].elbow).subtract(at(d.bones[side].shoulder));
        seen.out[side] += (Math.asin((side === 0 ? -arm.x : arm.x) / arm.length()) * 180) / Math.PI;
      }
    }
    for (const side of [0, 1] as const) [seen.mean[side], seen.out[side]] = [seen.mean[side] / looks, seen.out[side] / looks];
    return seen;
  };
  const go = (d: Dressed, doing: Doing, frames = 45): void => {
    for (let i = 0; i < frames; i++) frame(d, doing);
  };
  return { stage, warm, dressed, look: ({ id }: Dressed) => look(id), watch, go, leave: ({ id }: Dressed) => stage.views.despawn(id, false) };
};
