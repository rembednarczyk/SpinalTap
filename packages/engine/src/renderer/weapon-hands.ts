import { handWay } from "./hand-way";
import type { AppearanceDescriptor } from "@seki/core";
import { Quaternion, Vector3 } from "../babylon";
import type { CharacterRig } from "./character-rig";
import { chestWithHand, fallsBack, layInFist, mayTakeNext, putsAwayFirst, reachForWeapon, reachesForWeapon, takeNext } from "./draw-reach";
import { changesWeapon, drawnOf, freshWorld } from "./loadout";
import { type HumanoidRetarget, armsNow } from "./model-rig";
import { CollarOut } from "./shoulder-out";

/** The hands of the figures on their way to weapons and back (ADR-0132 E14j), and the looks that wait for a weapon to be put away. */
export class WeaponHands {
  private readonly next = new WeakMap<CharacterRig, AppearanceDescriptor>();

  /** True: the look has another weapon in hand, and waits (`take`) until the one there is in its place. */
  waits(rig: CharacterRig, look: AppearanceDescriptor, seen: boolean): boolean {
    this.next.delete(rig);
    const waits = seen && changesWeapon(rig, look) && putsAwayFirst(rig);
    handWay(rig).putsAway = waits;
    if (waits) this.next.set(rig, look);
    return waits;
  }

  /** The look that waited, once it may be worn; `now`: at once. */
  take(rig: CharacterRig, now: boolean): AppearanceDescriptor | undefined {
    const look = this.next.get(rig);
    if (!look || !(now || mayTakeNext(rig))) return undefined;
    this.next.delete(rig);
    takeNext(rig);
    return look;
  }

  /** The hand on the way, and the model after it. Call once the model follows the rig and the weapons are in their places. */
  reach(rig: CharacterRig, model: HumanoidRetarget | undefined, dt: number): void {
    if (!reachesForWeapon(rig, dt) || !model) return this.fall(rig, model, dt);
    const weapon = drawnOf(rig);
    if (!weapon) return;
    const back = turnChest(rig, chestWithHand(rig, weapon.way));
    if (back) model.update(0);
    const arms = armsNow(model, freshWorld);
    if (arms) {
      const out = reachForWeapon(rig, weapon, arms, freshWorld);
      const collar = CollarOut.of.get(model);
      if (collar) collar.next = out;
      model.update(0);
      layInFist(rig, weapon, freshWorld);
    }
    back?.();
  }

  /** One killed with the hand on the way: the shoulder and the chest it took along go back as it falls. */
  fall(rig: CharacterRig, model: HumanoidRetarget | undefined, dt: number): void {
    const left = model && fallsBack(rig, dt);
    if (!left) return;
    const back = turnChest(rig, left.chest);
    const collar = CollarOut.of.get(model);
    if (collar) collar.next = left.shoulder;
    model.update(0);
    back?.();
  }
}

/** Turns the chest to the left (radians) for the model to follow; returns what turns it back after that, null for no turn. */
const turnChest = (rig: CharacterRig, by: number): (() => void) | null => {
  const chest = rig.chest?.rotationQuaternion;
  if (!chest || by < 1e-4) return null;
  const was = chest.clone();
  Quaternion.RotationAxis(Vector3.Up(), -by).multiplyToRef(was, chest);
  return () => void chest.copyFrom(was);
};
