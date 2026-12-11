import type { DriveInput, Vec3 } from "@seki/core";
import type { PoliceCall, PoliceUnit } from "./components/police";

export type { PoliceCall, PoliceStage, PoliceUnit } from "./components/police";

/*
 * A patrol car of Tessen's on a call (ADR-0116 §4, stage 5a). Pattern: State (GoF; Nystrom, "Game
 * Programming Patterns"): the unit goes `respond` (to the call along the lane graph) → `arrive` (stops
 * by the kerb nearest the call) → `dismount` → `engage` (the call's own: at a crime foiled, it secures
 * the place some 60 s) → `remount` → `return` (to the nearest point of its beat) → back on its beat (the
 * traffic's again, on its timetable, out of the player's sight as `RESYNC`). Its driver is a Command:
 * it drives through the `DriveInput` the player's keys give a car (`input`), on the same physics.
 * Stage 5a: no crew of bodies yet (the timed stages stand in for them) and nothing of it saved; a load
 * puts every patrol back on its beat.
 */

/** How long a unit secures the place of a crime foiled (s): "some 60 s" (ADR-0116 §4). */
export const SECURE_SECONDS = 60;

/** The calls not yet answered and the units on theirs. Transient, not saved (stage 5a). */
export interface PoliceDispatch {
  calls: PoliceCall[];
  units: PoliceUnit[];
}

export const freshDispatch = (): PoliceDispatch => ({ calls: [], units: [] });

/** At most this many units on calls at once (ADR-0116 §4), a bound of the call's ring (`police-reach.ts`). */
export { MAX_UNITS } from "../content/police-reach";

/** Stands still: no thrust, the brake and the air brake on (as `HELD`). */
export const PARKED_INPUT: DriveInput = { throttle: 0, brake: 1, steer: 0, handbrake: true };

/** Calls Tessen to `at` (a crime foiled: it comes to secure the place). */
export const callPolice = (dispatch: PoliceDispatch, at: Vec3, seconds = SECURE_SECONDS): void => {
  dispatch.calls.push({ at: { x: at.x, y: at.y, z: at.z }, kind: "secure", seconds });
};

/** Is the patrol of beat `unit` out on a call (off its beat: the traffic does not bring it on)? */
export const onCall = (dispatch: PoliceDispatch, unit: number): boolean => dispatch.units.some((u) => u.unit === unit);
