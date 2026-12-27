import { hasBag } from "../carried-load";
import type { CharacterRig } from "../character-rig";

/** How far both arms are free for a gait's clip (0..1): nothing drawn, held, carried or thrown, no guard, no stagger, no way off a ladder, no roll, no cover. */
export const armsFree = (rig: CharacterRig): number => {
  if (rig.grip || rig.handsBusy || rig.swing || rig.leftHold || rig.stagger > 0 || rig.roll !== null || rig.ladderOut || rig.cover || hasBag(rig)) return 0;
  return (1 - rig.guard) * (rig.aiming ? 1 - rig.drawn : 1);
};
