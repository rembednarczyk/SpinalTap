import type { UpperRig } from "./upper-rig";
import type { ActivityId, MeleeMove } from "@seki/core";
import type { Mesh, Quaternion, TransformNode } from "../babylon";
import type { ArmsOut } from "./arm-room";
import type { LadderRungs } from "./ladder-rungs";
import type { ArmReach, TwoHandGrip } from "./two-hand-grip";

/** A procedurally built character with a jointed skeleton for procedural animation. */
export interface CharacterRig extends UpperRig {
  readonly root: TransformNode;
  /** Everything above the feet; bobs while walking and tips over on death. */
  readonly body: TransformNode;
  readonly head: TransformNode;
  readonly legL: TransformNode;
  readonly legR: TransformNode;
  readonly kneeL: TransformNode;
  readonly kneeR: TransformNode;
  readonly armL: TransformNode;
  readonly armR: TransformNode;
  readonly elbowL: TransformNode;
  readonly elbowR: TransformNode;
  /** Wrists at the forearms' ends: the hands turn here (the procedural box hands and a dressed model's). */
  readonly wristL: TransformNode;
  readonly wristR: TransformNode;
  /** A long gun held in both hands hangs here, on the body, placed every frame (G-282). */
  readonly gunHold: TransformNode;
  /** The long gun in hand while one is the active weapon, or null (set by the loadout). */
  grip: TwoHandGrip | null;
  /** The arms the hold is solved for while an imported model is dressed over the rig; null: the rig's own. */
  reach: ArmReach | null;
  /** The dressed model's hip joints over its feet (m), where they differ from the rig's own; unset: the rig's. */
  hips?: number;
  /** The dressed model's head bone over its feet (m), where it differs from the rig's own; unset: the rig's. */
  headY?: number;
  /** What the fingers do, shown by an imported model (`finger-pose.ts`). */
  readonly hands: RigHands;
  readonly meshes: Mesh[];
  /** A man's build, the procedural one's or the dressed model's: the walk and the idle are a man's (ADR-0090). */
  masculine?: boolean;
  /** How hurt it is, 0..1, eased from the transform's `hurt` (ADR-0090 point 14): the injured walk and stance. */
  hurt?: number;
  /** Carries a pistol: holster at the right hip, drawn into the right hand. */
  readonly aiming: boolean;
  /** Pistol in the hand and in the holster; the one not in use is scaled to zero. */
  readonly gunHand: TransformNode | null;
  readonly gunHip: TransformNode | null;
  /** 0 holstered .. 1 drawn, eased towards `drawTarget` over DRAW_SECONDS. */
  drawn: number;
  drawTarget: boolean;
  /** The next `easeDrawn` puts `drawn` at its target at once (a character brought in, G-1324). */
  snapDraw?: boolean;
  /** Both hands taken (a takedown grab, a body on the shoulder; G-459): the weapon stays holstered. */
  handsBusy: boolean;
  /** Seki with no weapon in the active slot (the prologue, before Kaito's pistol): nothing to draw, the arm hangs free. */
  emptyHand?: boolean;
  /** 0 low ready (muzzle down, arm loose) .. 1 aimed; raised by a shot, lowered after `aimHold`. */
  aim: number;
  aimHold: number;
  /** Seconds left of a reload step, and its full length; 0 when not reloading (`reload-motion.ts`). */
  reload: number;
  reloadTotal: number;
  /** The step loads one round of a run, and how far that run holds the weapon down. */
  reloadRound: boolean;
  reloadHold: number;
  /** Holds a melee weapon (from the appearance): swings and guards instead of aiming (ADR-0019). */
  melee: boolean;
  /** Bare fists (ADR-0125): the melee slot active with no weapon in it; the fight clips pose the body. */
  fists: boolean;
  /** The melee weapon in hand is the blade (ADR-0125 stage 2): its cuts are the sword's clips, the baton's the axe's. */
  blade: boolean;
  /**
   * How the melee weapon's clips turn it in the fist (ADR-0125 stage 2): in the forearm's frame, the
   * handle along the clip's knuckles, and how much of that holds (0 without the clips).
   */
  meleeGrip: { readonly turn: Quaternion; readonly weight: number } | null;
  /** The melee swing being played, or null. */
  swing: Swing | null;
  /** 0..1 guard pose, eased towards the transform's guard. */
  guard: number;
  /** `time` when bare fists last parried a blow (ADR-0125 etap 3, “Outward Block”); absent before. */
  parriedAt?: number;
  /** `time` when a blow knocked the figure down (ADR-0125 etap 3b, a stagger of `MELEE_KNOCKDOWN`); absent when on its feet. */
  knockedAt?: number;
  /** Seconds left of a stagger, and its full length; 0 when steady. */
  stagger: number;
  staggerTotal: number;
  /** How far its free arms lean out from the body: the procedural figure's own, or what clears the dressed model's clothes (`arm-room.ts`, G-2011). */
  armsOut: ArmsOut;
  /** Left arm held in a fixed pose (shoulder X, elbow X), e.g. holding an umbrella; null under an imported model, which does not show the umbrella. */
  leftHold: readonly [number, number] | null;
  phase: number;
  /** Shows every bone of the clips that have them (`clips/full-clip.ts`, G-2252): the grown ones near enough (`full-reach.ts`). */
  full?: boolean;
  /** How much of them shows (0..1), eased as the figure comes nearer; all of it when absent. */
  fullShare?: number;
  /** Its head and its free arms keep out of the ground and off its thighs in those clips: other bodies than the heroine's, whose were looked over as they are. */
  fullClears?: boolean; absent: it hangs straight. */
  straight?: readonly [Quaternion | null, Quaternion | null];
  /** Forward stoop of the body at rest (radians around X), e.g. an old woman's bent back. */
  stoop: number;
  /** Stride of the walk, 1 the rig's; an older model's figure shortens it (ADR-0076 decision 7). */
  pace?: number;
  /**
   * The activities whose pose lies over the walk now (ADR-0040; the one blending out and the one
   * blending in), empty or absent while walking and standing. The dressed model's walking stick
   * and long skirt read it (ADR-0076 decision 7).
   */
  doing?: readonly ActivityId[];
  /** Seconds alive; drives idle breathing. */
  time: number;
  /** 0..1 flinch after a hit, decays quickly. */
  flinch: number;
  /** null while alive; seconds since death otherwise. */
  dying: number | null;
  /** Height of the root when the fall began (the ground the body lies on, sidewalk lift included). */
  deathGround: number;
  /** Vertical speed last frame while airborne, null on the ground (ADR-0021). */
  lastAir: number | null;
  /** Seconds into a dodge roll (ADR-0126, `Transform.moves.roll`), null outside one. */
  roll: number | null;
  /** Off a ladder (ADR-0127, `Transform.ladderOut`): the way out over its top or the drop, and the seconds into it; null otherwise. */
  ladderOut: { readonly kind: "top" | "off"; readonly t: number } | null;
  /** In cover (ADR-0129, `Transform.cover`): how far in, the speed along it and how low; null outside one. */
  cover: { readonly amount: number; readonly lateral: number; readonly low: boolean } | null;
  /** 0..1 blend of the jump pose, eased in on take-off and out on landing. */
  airBlend: number;
  /** 0..1 knee dip after landing, stronger after a long drop; decays. */
  landing: number;
  /** 0..1 blend of the ladder pose, and the phase of the hand-over-hand cycle. */
  climbBlend: number;
  climbPhase: number;
  /** 0 on the feet .. 1 lying knocked out (ADR-0065), eased through the slump and the getting up. */
  knockout: number;
  /** 0 lying .. 1 over a carrier's shoulder, eased while picked up and put down. */
  carried: number;
  /** The rungs of the ladder climbed last (null: none in view); the hands keep to them while the pose eases out. */
  ladder: LadderRungs | null;
}

/** How the right hand goes round a flat thing: its fingers' bends, index to little, and the most the thumb's root bends. */
export interface Grip {
  readonly fingers: readonly number[];
  readonly thumb: number;
}

/** What the two hands do (G-2017), the left first; the rules are `finger-pose.ts`'s. */
export interface RigHands {
  /** How far each hand closes on what it holds, 0 open .. 1 a fist. */
  readonly fist: [number, number];
  /** How far each hand holds something: 0 free, as `fingers` has it .. 1 closed as `fist` says. */
  readonly hold: [number, number];
  /** The free hands' fingers, 0 straight .. 1 a fist: the left's `BENDS_OF_HAND`, then the right's. */
  readonly fingers: number[];
  /** What the right hand goes round, as drawn only, and how far it does. */
  flat: { readonly grip: Grip; readonly w: number } | null;
}

/** A melee swing in progress: strike `strike` of the combo, timed like the simulation's. */
export interface Swing {
  readonly strike: number;
  readonly windup: number;
  readonly recovery: number;
  elapsed: number;
  /** A blow outside the combo (ADR-0125 4b2a), with its own clip (`move-clips.ts`); `own`: the player's. */
  readonly move?: MeleeMove;
  readonly own?: boolean;
  /** An NPC's blow of the combo: how many it threw before this one (`npcBlowClip`, ADR-0125 4b2b1). */
  readonly nth?: number;
  /** Begun off the ground, set by the first frame of the move. */
  air?: boolean;
}
