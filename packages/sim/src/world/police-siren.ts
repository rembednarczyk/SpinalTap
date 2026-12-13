import { SIM_HZ } from "../step-rate";
import type { PoliceUnit } from "./police-unit";

/*
 * The siren of a Tessen car on a call (ADR-0116 §4, stage 5c): on while it drives to the call
 * (`respond`), off from its stop by the kerb on and on its way back. With it on, the unit drives its
 * lanes at `SIREN_SPEED` times their pace, and the street's traffic ahead of it pulls over to the right
 * (`traffic-siren.ts`). A wail every `SIREN_PERIOD` within the player's earshot is the `PoliceSiren`
 * event. Nothing of it is saved: it follows from the unit's stage and the step.
 */

/** With the siren on, a unit drives at this many times its lanes' pace (ADR-0116 §4: "z syreną prędkość pasa × 1,4"). */
export const SIREN_SPEED = 1.4;

/** One wail of the siren (the `alarm-siren` cue, as W-3's) lasts this long (s); it starts again while the siren is on. */
export const SIREN_PERIOD = 2.4;

/** Within this much of the player (m) she hears a unit's siren: the event's, a sound with no place (`AudioPort.play`). */
export const SIREN_HEARD = 150;

/** Is the unit's siren on: driving to its call. */
export const sirenOn = (u: Pick<PoliceUnit, "stage">): boolean => u.stage === "respond";

/** How many times its lanes' pace the unit drives at now. */
export const paceOf = (u: Pick<PoliceUnit, "stage">): number => (sirenOn(u) ? SIREN_SPEED : 1);

/** Does a wail of unit `id`'s siren start at step `tick`? Each unit's own beat, from the step alone. */
export const wailsAt = (tick: number, id: number): boolean => (tick + id) % Math.round(SIREN_PERIOD * SIM_HZ) === 0;
