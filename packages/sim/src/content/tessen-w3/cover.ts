import type { CoverPoint } from "../cover-points";
import { ARMS_X, BELT_L1, BELT_L2, BELT_X } from "./layout";
import { w3 } from "./site";

/**
 * W-3's cover points (ADR-0089 stage 7a): the bays the airlocks' wave comes in by, behind belts L1
 * and L2 (1.2 m, a crouching gunner's cover), between the arms' bases. Four in the south bay face
 * north over L1, four in the north bay face south over L2: a gunner there hides from the player
 * on the production aisle by stations S1-S4 and fires over the belt standing.
 */

/** Its feet this far off the belt's side: a body's half width and a little. */
const OFF_BELT = 0.7;
/** Halfway between the arms' bases (1.4 m wide, 8 m apart at `ARMS_X`), the last short of the belt's end. */
const BAYS_X: readonly number[] = ARMS_X.map((x) => x + 4).filter((x) => x < BELT_X.maxX);

export const W3_COVER_POINTS: readonly CoverPoint[] = [
  ...BAYS_X.map((x): CoverPoint => ({ id: `w3-l1-${x}`, at: w3(x, 0, BELT_L1.minZ - OFF_BELT), facing: 0, low: true })),
  ...BAYS_X.map((x): CoverPoint => ({ id: `w3-l2-${x}`, at: w3(x, 0, BELT_L2.maxZ + OFF_BELT), facing: Math.PI, low: true })),
];
