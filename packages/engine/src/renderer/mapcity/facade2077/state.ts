import type { FacadeFrame } from "../facade-frame";
import { designOf } from "./assigned";

/**
 * How worn a house of 2077 is (ADR-0143 P3a-3): 0 kept, 1 as the vision has its walls, 2 neglected. All of today's stand on
 * Krakowskie, the middle of the city, and are half as worn as the vision's; 0 here makes it a kept street.
 */
export const CENTER_STATE = 0.5;

/** The state of a house with broad places of bare brick (`FacadeDesign.bare`). */
export const BARE_STATE = 0.75;

/** A kept street: every second house whole, the others with a flaw or two; else all about as worn, an eighth more or not. */
export const wallState = (f: FacadeFrame, center: number = CENTER_STATE): number => {
  const turn = (f.b.look >>> 5) & 1;
  if (center > 0 && designOf(f)?.bare) return BARE_STATE;
  return center === 0 ? 0.25 * turn : center + (turn ? 0 : 0.125);
};
