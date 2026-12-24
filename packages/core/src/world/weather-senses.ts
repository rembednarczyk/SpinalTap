import type { GameClock } from "../time/game-clock";
import { type Weather, weatherAt } from "./weather";

/**
 * How far eyes and ears reach in the weather (ADR-0112 stage 3), for the rules of the simulation
 * and for the forecast of the wait window (ADR-0137): one source, so the forecast always holds.
 *
 * Sight (the user's choice of 2.12: fog cuts sight): fog and smog thin the air, down to
 * `FOG_SIGHT_LOSS` less in full fog and `SMOG_SIGHT_LOSS` less in full smog, never under
 * `LEAST_SIGHT_SHARE`.
 */
export const FOG_SIGHT_LOSS = 0.5;
export const SMOG_SIGHT_LOSS = 0.3;
export const LEAST_SIGHT_SHARE = 0.4;

/** The share of the clear-air range of sight in fog `fog` and smog `smog` (both 0–1). */
export const sightShareIn = (fog: number, smog: number): number => Math.max(LEAST_SIGHT_SHARE, 1 - FOG_SIGHT_LOSS * fog - SMOG_SIGHT_LOSS * smog);

/**
 * Hearing (the user's choice of 3.12: the downpour drowns the steps): 1 − `RAIN_HUSH` · √rain of
 * the weather's precipitation channel: some ×0.85 in a drizzle (0.1), ×0.66 in the rain (0.45),
 * ×0.54 in a storm's downpour (0.85), ×0.5 in the hardest. The square root lets the first drops
 * count most, as the hiss is loud long before the rain is heavy (loudness grows slower than the
 * rain's rate, Stevens' power law).
 */
export const RAIN_HUSH = 0.5;

/** The share of the dry radius of hearing in rain `rain` (0–1, `Weather.rain`). */
export const hearingShareIn = (rain: number): number => 1 - RAIN_HUSH * Math.sqrt(Math.min(1, Math.max(0, rain)));

/** The sky at a moment and what it leaves of the guards' senses. */
export interface Sky {
  readonly weather: Weather;
  /** The share of the clear-air range of sight (`sightShareIn`). */
  readonly sight: number;
  /** The share of the dry radius of hearing (`hearingShareIn`). */
  readonly hearing: number;
}

/** The sky at `clock` for the run's `seed`: what the simulation reads each step and the forecast ahead of it. */
export const skyAt = (seed: number, clock: GameClock): Sky => {
  const weather = weatherAt(seed, clock);
  return { weather, sight: sightShareIn(weather.fog, weather.smog), hearing: hearingShareIn(weather.rain) };
};
