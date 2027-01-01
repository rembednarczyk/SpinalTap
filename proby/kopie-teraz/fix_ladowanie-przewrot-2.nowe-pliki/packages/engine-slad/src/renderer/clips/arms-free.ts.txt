import { hasBag } from "../carried-bags";
import type { CharacterRig } from "../character-rig";

/** How far both arms are free for a gait's clip (0..1): nothing drawn (nor on its way out of the holster or back), held, carried or thrown, no guard, no stagger, no way off a ladder, no roll, no cover. */
export const armsFree = (rig: CharacterRig): number => {
  if (rig.grip || rig.handsBusy || rig.swing || rig.leftHold || rig.stagger > 0 || rig.roll !== null || rig.ladderOut || rig.cover || hasBag(rig)) return 0;
  return (1 - rig.guard) * (rig.aiming && rig.drawn > 0 ? 0 : 1);
};
