import type { EntityId, Transform } from "@seki/core";
import { type TransformNode, Vector3 } from "../src/babylon";
import { setWeaponDrawn } from "../src/renderer/character-animation";
import type { CharacterDescriptor } from "../src/renderer/character-views";
import { armScene, worldOf } from "./arm-scene";
import { STAND } from "./finger-measure";
import { type Plan, centreAt, struckTransform } from "./struck-plan";
import { disposeModelScenes } from "./game-models";

/*
 * How far the hips and the head go in a frame over the figure's own way, dressed and posed as the game does it, in
 * every bone of the clips and as before them (`?ruch=dawny`): a roll cut short (G-2273), a cover turned back out of
 * or gone (G-1387, G-1388).
 */

export const WHO = {
  seki: { kind: "heroine" },
  ganger: { kind: "enemy", preset: "ganger", look: 1 },
  policeman: { kind: "enemy", preset: "corpo", enforcer: true },
} as const;
export type Who = keyof typeof WHO;
export const WHOSE = Object.keys(WHO) as Who[];

/** What the simulation tells of a frame; `air` moves the figure too. */
export type Told = Partial<Transform>;

const [HIPS, HEAD] = [0, 1] as const;

export const bodyJumps = () => {
  const scenes = new Map<boolean, ReturnType<typeof armScene>>();
  let ids = 100;
  const open = async (): Promise<void> => {
    for (const full of [true, false]) {
      const s = armScene(full);
      scenes.set(full, s);
      await s.warm();
    }
  };
  const close = (): void => {
    for (const s of scenes.values()) s.stage.scene.getEngine().dispose();
    disposeModelScenes();
  };
  /** One of them, its weapon away, `fps` frames a second. */
  const actor = async (full: boolean, who: Who, fps: number) => {
    const { stage } = scenes.get(full)!;
    const dt = 1 / fps;
    const id = ids++ as EntityId;
    stage.views.spawn(id, WHO[who] as CharacterDescriptor, STAND);
    await stage.ready();
    const rig = stage.views.rigOf(id)!;
    setWeaponDrawn(rig, false, true);
    const bone = (name: string): TransformNode => rig.root.getDescendants(false).find((q): q is TransformNode => q.name.endsWith(`J_Bip_${name}`))!;
    const nodes = [bone("C_Hips"), bone("C_Head")];
    const joints = rig.root.getDescendants(false).filter((q): q is TransformNode => q.name.includes("J_Bip_"));
    const at = new Vector3();
    let was: Vector3[] = [];
    /** One frame, put `aside` metres aside before it: how far the hips or the head went in it, whichever further (m). */
    const step = (t: Told, aside = 0): number => {
      at.addInPlaceFromFloats(aside, (t.air ?? 0) * dt, (t.speed ?? 0) * dt);
      stage.cam.set(at.x, 1.6, at.z - 4);
      stage.views.move(id, { ...STAND, ...t, position: { x: at.x, y: at.y, z: at.z } } as Transform);
      stage.views.update(dt);
      const now = nodes.map((n) => worldOf(n).subtract(at));
      const far = Math.max(...now.map((p, i) => (was[i] ? Vector3.Distance(p, was[i]) : 0)));
      was = now;
      return far;
    };
    /** `told` for so many seconds, from its first frame on: the furthest in a frame. */
    const go = (seconds: number, told: (t: number) => Told): number => {
      let far = 0;
      for (let k = 1; k <= Math.round(seconds * fps); k++) far = Math.max(far, step(told(k * dt)));
      return far;
    };
    /** A frame of the throw `p`, `t` seconds into it: how far the hips or the head went in it past the throw's own way (m). */
    const flies = (p: Plan, t: number, told: Transform | null): number => {
      const before = was.map((n) => n.add(at));
      const [c, last] = [centreAt(p, t), centreAt(p, Math.max(0, t - dt))];
      const gone = new Vector3(c.x - last.x, 0, c.z - last.z);
      const { position } = told ?? struckTransform(p, t);
      at.set(position.x, position.y, position.z);
      if (told) stage.views.move(id, told);
      stage.views.update(dt);
      was = nodes.map((n) => worldOf(n).subtract(at));
      return Math.max(...was.map((n, i) => Vector3.Distance(n.add(at), before[i]!.add(gone))));
    };
    /** A frame of it from where she stands at the origin. */
    const thrown = (p: Plan, t: number, yaw = 0): number => flies(p, t, { ...struckTransform(p, t), yaw });
    /** Killed in the step that struck it: the simulation takes it out before a frame of the throw is shown. Its frames after that. */
    const killed = (p: Plan): ((t: number) => number) => {
      stage.views.move(id, struckTransform(p, 0));
      stage.views.despawn(id, true);
      return (t) => flies(p, t, null);
    };
    /** How high the lowest joint is (m). */
    const low = (): number => Math.min(...joints.map((n) => worldOf(n).y)) - at.y;
    return { rig, at, step, go, thrown, killed, low, hips: () => was[HIPS]!, head: () => was[HEAD]!, leave: () => stage.views.despawn(id, false) };
  };
  return { open, close, actor };
};
export type Actor = Awaited<ReturnType<ReturnType<typeof bodyJumps>["actor"]>>;
