import type { AppearanceDescriptor } from "@seki/core";
import type { CharacterRig } from "./character-rig";
import { layInFist, mayTakeNext, putsAwayFirst, reachForWeapon, reachesForWeapon, takeNext } from "./draw-reach";
import { type Loadouts, freshWorld } from "./loadout";
import type { HumanoidRetarget } from "./model-rig";

/** The hands of the figures on their way to weapons and back (ADR-0132 E14j), and the looks that wait for a weapon to be put away. */
export class WeaponHands {
  private readonly next = new WeakMap<CharacterRig, AppearanceDescriptor>();

  constructor(private readonly loadouts: Loadouts) {}

  /** True: the look has another weapon in hand, and waits (`take`) until the one there is in its place. */
  waits(rig: CharacterRig, look: AppearanceDescriptor, seen: boolean): boolean {
    this.next.delete(rig);
    rig.putsAway = seen && this.loadouts.changesWeapon(rig, look) && putsAwayFirst(rig);
    if (rig.putsAway) this.next.set(rig, look);
    return rig.putsAway;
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
    if (!reachesForWeapon(rig, dt) || !model) return;
    const weapon = this.loadouts.drawnOf(rig);
    const arms = weapon && model.armsNow(freshWorld);
    if (!arms) return;
    model.shoulderOut = reachForWeapon(rig, weapon, arms, freshWorld);
    model.update(0);
    layInFist(rig, weapon, freshWorld);
  }
}
