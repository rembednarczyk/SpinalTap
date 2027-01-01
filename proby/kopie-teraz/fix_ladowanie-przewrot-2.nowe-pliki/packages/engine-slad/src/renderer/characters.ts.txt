/**
 * Procedural characters (ADR-0031): the rig type, the cast builds, skinning and animation live
 * in their own modules; this file keeps the public surface in one place.
 */
export { plantFull } from "./clips/full-lean";
export { reachOthers } from "./full-reach";
export type { CharacterRig, Swing } from "./character-rig";
export { clearArms, clearCutArms } from "./arm-clear";
export { keepOffBody } from "./upper-fit";
export { hangBag } from "./carried-load";
export { buildCivilian, buildCorpo, buildFixer, buildGanger, buildHeroine, buildRipperdoc } from "./character-builds";
export {
  CROUCH_KNEE,
  CROUCH_LEAN,
  CROUCH_THIGH,
  type CrouchOffset,
  LANDING_DIP,
  type RigCombat,
  type RigMotion,
  animateRig,
  crouchOffset,
  deathFinished,
  jumpLegs,
  raiseWeapon,
  setWeaponDrawn,
  startDeath,
  startReload,
  startStagger,
  startSwing,
} from "./character-animation";
export { DRAW_SECONDS } from "./character-poses";
export { meleePose } from "./melee-poses";
export { SWING_STRIKE, swingPhase } from "./melee-timing";
