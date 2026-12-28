import type { FacadeFrame } from "../facade-frame";

/**
 * How worn a house of 2077 is (ADR-0143 P3a-3): 0 kept, 1 as the vision has its walls, 2 neglected. All of today's stand on
 * Krakowskie, the middle of the city. TRIAL: `?sciany=0|0.5` shows the two answers to the user's question side by side; the
 * one he picks stays as a number here and the switch goes.
 */
let center = 0.5;

export const setCenterState = (s: number): void => {
  center = s;
};

/** A kept street: every second house whole, the others with a flaw or two; else all about as worn, an eighth more or less. */
export const wallState = (f: FacadeFrame): number => {
  const turn = (f.b.look >>> 5) & 1;
  return center === 0 ? 0.25 * turn : center + (turn ? 0 : 0.125);
};
