import type { GameClock } from "@seki/core";

/*
 * The street traffic's own clock (ADR-0050, G-1015), out of `traffic-system.ts` (H5): behind the day's while the world is
 * slowed, then catching up with it.
 */

/** The traffic's own clock, the one of its timetables, this step's time on it (s), and is the world slowed. */
export type TrafficTime = { readonly clock: GameClock; readonly dt: number; readonly slowed: boolean };

/** Most a vehicle drives over its lane's speed to catch up with its timetable, and never over its lane's limit (art. 20 PoRD, `hurryCap`). */
export const HURRY = 1.3;
/** Furthest the traffic's clock falls behind the day's (real s): the longest overdrive (4 s, Capacitor 1.4) at 0.3; reckoning. */
const BEHIND_MAX = 4;

/**
 * One step on the traffic's clock (G-1015): how far it is behind the day's after the step and the
 * step's time on it (s). Slowed with the world (the overdrive, the scanner, ADR-0010), it falls
 * behind by the time it lost, so a car keeps to its timetable without a jump, but never further than
 * `BEHIND_MAX`: past that a car falls behind its timetable as in a hold-up (and while slowed does not
 * hurry after it, G-1018), back on it out of sight or by its hurry once the world is unslowed.
 * Unslowed, it runs at a car's hurry till it is the day's again, and the street is as if unslowed.
 * Never saved, as the vehicles: a load in the window or the catching up puts them on the day's.
 */
export const trafficStep = (behind: number, dt: number, scale: number): { behind: number; dt: number; slowed: boolean } => {
  if (scale < 1) return { behind: Math.min(BEHIND_MAX, behind + dt * (1 - scale)), dt: dt * scale, slowed: true };
  const gain = Math.min(behind, dt * (HURRY - 1));
  return { behind: behind - gain, dt: dt + gain, slowed: false };
};
