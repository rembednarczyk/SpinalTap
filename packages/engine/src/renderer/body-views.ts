import { handWay } from "./hand-way";
import type { Transform } from "@seki/core";
import { type WallProbe, layBody, placeLaid } from "./body-lay";
import type { CharacterDeaths } from "./character-deaths";
import { setWeaponDrawn } from "./character-animation";
import type { CharacterKit } from "./character-kit";
import type { CharacterModels } from "./character-models";
import type { CharacterRig } from "./character-rig";
import { getsUp } from "./clips/takedown-clips";
import type { Corpse } from "./corpse-memory";
import { type DroppedWeapons, pushOf } from "./dropped-weapons";
import { inGrab, placeHeld } from "./grab-clip";
import type { Ragdolls } from "./ragdoll/ragdolls";

/* What `CharacterViews` does with a figure that goes down or goes: parts of it with no state of their own. */

/** First off the model's bones (gun, add-ons) and its own colours back, then into the pool; the weapon it let fall goes too. */
export const disposeRig = (rig: CharacterRig, kit: CharacterKit, models: CharacterModels, dropped: DroppedWeapons): void => {
  dropped.forget(rig);
  kit.loadouts.dispose(rig);
  models.release(rig);
  rig.root.dispose(false, false);
};

/**
 * Dead now and kept in the simulation (ADR-0119 E0, `Transform.dead`), the view standing a moment
 * ago (`was`): the fall of the death clips, or on a car's throw the ragdoll to its rest (ADR-0118),
 * then the pose held. Down already or not up yet (shot while knocked out or getting up, killed in a grab): the knockout's way.
 */
export const dieInView = (rig: CharacterRig, was: Transform, deaths: CharacterDeaths, ragdolls: Ragdolls): void => {
  if (was.unconscious || was.grab !== undefined || inGrab(rig) || rig.knockout > 0 || (getsUp(rig) && !was.struck)) return;
  deaths.keep(rig, ragdolls.keep(rig, was));
};

/** Dying (`t`: its transform at the death): the weapon in its hand falls from it (the user 13.12), let go or thrown the way it was hit. */
export const letFall = (rig: CharacterRig, t: Transform, kit: CharacterKit, dropped: DroppedWeapons): void => {
  const onWay = handWay(rig).reaching === "way" && rig.melee;
  const loose = kit.loadouts.letGo(rig);
  if (loose) dropped.drop(rig, loose, pushOf(rig, t), onWay);
};

/** The root of a body lying turned away from a wall (G-458) or held in a grab (ADR-0075), over the simulation's place. */
export const placeBody = (v: { readonly rig: CharacterRig; readonly transform: Transform; readonly lift: number }, dt: number, carried: boolean, holder: CharacterRig | null, wall: WallProbe | undefined): void => {
  const t = v.transform;
  const lay = layBody(v.rig, dt, t, carried, wall);
  if (!placeHeld(v.rig, t, v.lift, holder, lay) && lay) placeLaid(v.rig, t, v.lift, lay);
};

/** The weapon of one made dead (a load, a chunk back), `was` how it lay: where it had fallen, still in its holster, or taken (G-1301); not known, on the ground by the body. */
export const layWeapon = (rig: CharacterRig, was: Corpse | null, kit: CharacterKit, dropped: DroppedWeapons): void => {
  if (was?.weapon === "holstered") {
    // A figure is made with its weapon drawn, and this one is not animated any more.
    setWeaponDrawn(rig, false);
    rig.drawn = 0;
    return;
  }
  const loose = kit.loadouts.letGo(rig, true);
  if (!loose) return;
  if (was?.weapon === "taken") loose.node.dispose();
  else dropped.lay(rig, loose, was?.weapon ?? null);
};
