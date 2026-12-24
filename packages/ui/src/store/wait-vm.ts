import type { WeatherId } from "@seki/core";

/** Why the player cannot let the hours pass now: a fight, a gang's warning, a raised alarm, a pursuit, Tessen's squad after her, or something under way. */
export type WaitBlock = "combat" | "warned" | "alarm" | "wanted" | "hunt" | "busy";

/** A stretch of the forecast's strip, clocks in game seconds as `WaitVm.clockSeconds`. */
export interface ForecastStretch {
  readonly from: number;
  readonly to: number;
}

/** One weather of the strip, up to the next one. */
export interface ForecastSpellVm extends ForecastStretch {
  readonly weather: WeatherId;
}

/** The sky at the end of a wait. The guards' senses are whole percent of their usual range. */
export interface ForecastHourVm {
  readonly weather: WeatherId;
  /** When this weather ends, in game seconds; the forecast's end when it may go on past it (`open`). */
  readonly until: number;
  readonly open: boolean;
  readonly sight: number;
  readonly hearing: number;
}

/** The weather of the hours the window offers (ADR-0137); it holds, whatever hour she picks. */
export interface ForecastVm {
  readonly spells: readonly ForecastSpellVm[];
  /** When the guards see or hear badly (`isDull`). */
  readonly cover: readonly ForecastStretch[];
  /** After one hour, two, and so on to the longest wait. */
  readonly hours: readonly ForecastHourVm[];
}

/** From this percent of its usual range down a guard's sense is dull: fog and rain, not a drizzle (some 85%). */
export const DULL_PERCENT = 70;

/** A guard's sense at `percent` of its usual range is a help to her. */
export const isDull = (percent: number): boolean => percent <= DULL_PERCENT;

/** The open wait window: the game clock (seconds since 00:00 of day 1) when it opened, and the forecast from it. */
export interface WaitVm {
  readonly clockSeconds: number;
  readonly forecast: ForecastVm;
}

/** Waiting (let the hours pass). Written by the app's wait controller. */
export interface WaitUiState {
  /** The wait window, null when closed. */
  readonly wait: WaitVm | null;
  /** Why the pause menu's Wait is off; null when waiting is allowed. */
  readonly waitBlocked: WaitBlock | null;
}

export const NO_WAIT: WaitUiState = { wait: null, waitBlocked: null };
