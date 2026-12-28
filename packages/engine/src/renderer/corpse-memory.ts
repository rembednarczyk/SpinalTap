import type { Transform } from "@seki/core";
import type { Quaternion, type TransformNode, Vector3 } from "../babylon";
import type { CharacterRig } from "./character-rig";
import { slackHands } from "./finger-pose";
import { type Shown, blankShown, keep, layShown, skeletonOf } from "./clips/shown-pose";

/*
 * How the corpses lay whose views went with their chunk or with the game loaded over them (G-1169). The simulation keeps
 * where a body lies and that it is dead, not how: the clip of its death, the turn off a wall and the weapon beside it are the
 * picture's. Back at the same place it lies the same; a page loaded anew knows none of them. A part behind `CharacterViews`.
 */

/** Corpses remembered at once: the oldest gives way. */
export const REMEMBERED = 64;

/** Where something lies in the world. */
export interface Lying {
  readonly at: Vector3;
  readonly turn: Quaternion;
}
export interface Corpse {
  readonly pose: Shown;
  readonly root: Lying;
  /** Its weapon: where it had fallen, still in its holster, or taken off it (the simulation's own now, ADR-0119 E3). */
  readonly weapon: Lying | "holstered" | "taken";
}

const nodesOf = (rig: CharacterRig) => skeletonOf([rig.body, rig.head, rig.legL, rig.legR, rig.kneeL, rig.kneeR, rig.armL, rig.armR, rig.elbowL, rig.elbowR, rig.wristL, rig.wristR, rig.gunHold]);
const lyingOf = (n: TransformNode): Lying => ({ at: n.position.clone(), turn: n.rotationQuaternion?.clone() ?? n.rotation.toQuaternion() });
const keyOf = ({ position: p, yaw }: Transform): string => [p.x, p.y, p.z, yaw].map((v) => v.toFixed(3)).join();

/** Lays the figure as `corpse` lay. */
export const layCorpse = (rig: CharacterRig, { pose, root }: Corpse): void => {
  slackHands(rig, 1);
  layShown(rig, nodesOf(rig), pose);
  rig.root.position.copyFrom(root.at);
  rig.root.rotation.copyFrom(root.turn.toEulerAngles());
};

export class CorpseMemory {
  /** By where the simulation has them: a loaded game gives them other ids. */
  private readonly known = new Map<string, Corpse>();
  private readonly back = new WeakMap<CharacterRig, Corpse>();
  private readonly bare = new WeakSet<CharacterRig>();

  /** The view of a corpse goes: how it lies, and where its weapon fell (null: nowhere). */
  keep(rig: CharacterRig, t: Transform, weapon: TransformNode | null): void {
    const pose = blankShown(13);
    keep(rig, nodesOf(rig), pose);
    if (this.known.size >= REMEMBERED) this.known.delete(this.known.keys().next().value!);
    this.known.set(keyOf(t), { pose, root: lyingOf(rig.root), weapon: weapon ? lyingOf(weapon) : this.bare.has(rig) ? "taken" : "holstered" });
  }

  /** How the corpse at `t`, back on `rig`, lay; null when it is not known. */
  recall(rig: CharacterRig, t: Transform): Corpse | null {
    const corpse = this.known.get(keyOf(t)) ?? null;
    this.known.delete(keyOf(t));
    if (corpse) this.back.set(rig, corpse);
    if (corpse?.weapon === "taken") this.bare.add(rig);
    return corpse;
  }

  /** How the body on `rig` lay before it was back. */
  of(rig: CharacterRig): Corpse | null {
    return this.back.get(rig) ?? null;
  }

  /** The weapon of the body on `rig` is the simulation's now. */
  disarmed(rig: CharacterRig): void {
    this.bare.add(rig);
  }
}
