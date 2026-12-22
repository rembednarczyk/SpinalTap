import type { WeaponLook } from "@seki/core";
import type { TransformNode, Vector3 } from "../babylon";
import type { FistsInView } from "./view-fists";
import type { LegInView } from "./view-kick";

/** One forearm in the camera's frame (metres: +X right, +Y up, +Z ahead): its elbow and the way it points. */
export interface Forearm {
  readonly elbow: Vector3;
  readonly dir: Vector3;
}

/** What the FPP arms follow in a frame, after the camera rig has placed the viewmodel. */
export interface ViewArmsFrame {
  /** The viewmodel (a child of the camera) with the weapon in hand; null when it is out of view. */
  readonly viewmodel: TransformNode | null;
  /** The weapon in hand (null: an empty hand, posed as the pistol). */
  readonly look: WeaponLook | null;
  /** 0 from the hip .. 1 aimed down sights (the viewmodel's own blend). */
  readonly aim: number;
  /** Both forearms on a grabbed target's neck (ADR-0075), or null outside a takedown grab. */
  readonly choke: { readonly right: Forearm; readonly left: Forearm } | null;
  /** Bare fists up (ADR-0125): each fist where the stance and its punch put it, in the viewmodel's space. */
  readonly fists?: FistsInView | null;
  /** Her kicking leg (ADR-0125 4b2a), in the viewmodel's space; absent or null without a kick. */
  readonly kick?: LegInView | null;
}

/**
 * Seki's own arms in first person, posed after the viewmodel each frame (the renderer's part,
 * `FppHands`). `pose` returns true while they are there to be drawn: the camera then hides its
 * procedural forearms, which stand in until her model has loaded and without models.
 */
export interface ViewArms {
  pose(frame: ViewArmsFrame | null): boolean;
}
