import type { EntityId, Transform, ViewDescriptor, WeaponLook } from "@seki/core";
import { Quaternion, type TransformNode, Vector3 } from "../babylon";
import { withinDrawDistance } from "./character-lod";
import { HALF_THICK, type LooseWeapon, freshWorld, lying } from "./dropped-weapons";

/*
 * The weapons dead enemies let fall, as the simulation keeps them (ADR-0119 E3, the user 13.12):
 * each an item on the ground ("weapon:<key>") that she picks up; the renderer only draws it where
 * the simulation laid it. Its holder's body drawn, the weapon is the one from its hand: taken off
 * the hand (or out of its fall, `DroppedWeapons`) and carried on to the simulation's place in a
 * short drop. Without one (a load, a chunk back, a body out of sight) it lies there at once. It
 * goes when the simulation takes it away (picked up, expired), not with the body.
 */

export type FallenWeaponView = Extract<ViewDescriptor, { kind: "loot"; style: "weapon" }>;

export const isFallenWeapon = (view: ViewDescriptor): view is FallenWeaponView => view.kind === "loot" && view.style === "weapon";

const GRAVITY = 9.81;
/** The drop to its place (s): no shorter, so it does not snap there, and no longer than a fall from the hand. */
const DROP = { min: 0.3, max: 0.8 } as const;
/** The drawn terrain counts as the ground within this of the simulation's (m), as `DroppedWeapons`' does. */
const GROUND_TRUST = 0.35;

export interface FallenWeaponsDeps {
  /** The weapon from the hand of `holder`'s body (or out of its fall), null when its body is not drawn. */
  readonly release: (holder: EntityId) => LooseWeapon | null;
  /** A new weapon of `look` on no one. */
  readonly build: (look: WeaponLook, name: string) => TransformNode;
  /** The drawn ground at (x, z). */
  readonly ground?: (x: number, z: number) => number | null;
}

interface Fallen {
  readonly node: TransformNode;
  readonly look: WeaponLook;
  readonly from: Vector3;
  readonly to: Vector3;
  readonly turn: { readonly from: Quaternion; readonly to: Quaternion };
  /** Upward speed at the start of the drop (m/s), so it comes down on `to` at `over`. */
  readonly rise: number;
  readonly over: number;
  t: number;
}

const smooth = (k: number): number => k * k * (3 - 2 * k);

export class FallenWeapons {
  private readonly weapons = new Map<EntityId, Fallen>();

  constructor(private readonly deps: FallenWeaponsDeps) {}

  has(id: EntityId): boolean {
    return this.weapons.has(id);
  }

  ids(): EntityId[] {
    return [...this.weapons.keys()];
  }

  /** The weapon's node lying (or dropping) for the simulation's `id`, null without one. */
  nodeOf(id: EntityId): TransformNode | null {
    return this.weapons.get(id)?.node ?? null;
  }

  /** The simulation laid a weapon on the ground: from its holder's hand when drawn, else at once. */
  spawn(id: EntityId, view: FallenWeaponView, t: Transform): void {
    const p = t.position;
    const ground = this.deps.ground?.(p.x, p.z) ?? null;
    const to = new Vector3(p.x, (ground !== null && Math.abs(ground - p.y) <= GROUND_TRUST ? ground : p.y) + HALF_THICK[view.look], p.z);
    const rest = lying(new Vector3(Math.sin(t.yaw), 0, Math.cos(t.yaw)), 1);
    const loose = view.holder === undefined ? null : this.deps.release(view.holder);
    const node = loose?.node ?? this.deps.build(view.look, `fallen-weapon-${id}`);
    if (!loose) {
      place(node, to, rest);
      this.weapons.set(id, { node, look: view.look, from: to, to, turn: { from: rest, to: rest }, rise: 0, over: 0, t: 0 });
      return;
    }
    const scale = new Vector3();
    const rot = new Quaternion();
    const from = new Vector3();
    freshWorld(node).decompose(scale, rot, from);
    node.parent = null;
    node.scaling.copyFrom(scale);
    place(node, from, rot);
    const over = Math.min(DROP.max, Math.max(DROP.min, Math.sqrt((2 * Math.max(0, from.y - to.y)) / GRAVITY)));
    const rise = (to.y - from.y + (GRAVITY * over * over) / 2) / over;
    this.weapons.set(id, { node, look: view.look, from, to, turn: { from: rot, to: rest }, rise, over, t: 0 });
  }

  /** `dress` puts the model on every one: those let fall before the models were known are plain shapes (G-1301). */
  redress(dress: (holder: TransformNode, look: WeaponLook) => void): void {
    for (const w of this.weapons.values()) dress(w.node, w.look);
  }

  /** Picked up or expired: it goes. */
  despawn(id: EntityId): void {
    this.weapons.get(id)?.node.dispose();
    this.weapons.delete(id);
  }

  /** The drops go on and land; those far from the camera at `eye` are not drawn (ADR-0040). */
  update(dt: number, eye: { readonly x: number; readonly z: number }): void {
    for (const w of this.weapons.values()) {
      const near = withinDrawDistance(w.node.position, eye);
      if (w.node.isEnabled(false) !== near) w.node.setEnabled(near);
      if (w.t >= w.over) continue;
      w.t = Math.min(w.over, w.t + dt);
      const k = w.t / w.over;
      const at = Vector3.Lerp(w.from, w.to, k);
      at.y = w.t >= w.over ? w.to.y : w.from.y + w.rise * w.t - (GRAVITY * w.t * w.t) / 2;
      place(w.node, at, Quaternion.Slerp(w.turn.from, w.turn.to, smooth(k)));
    }
  }
}

const place = (node: TransformNode, at: Vector3, rot: Quaternion): void => {
  node.position.copyFrom(at);
  node.rotationQuaternion = rot.clone();
  node.setEnabled(true);
};
