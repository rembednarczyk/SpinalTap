import { type GameClock, SECONDS_PER_HOUR, SECONDS_PER_MINUTE, advanceClock } from "../time/game-clock";
import type { WeatherId } from "./weather";
import { type Sky, skyAt } from "./weather-senses";

/**
 * The weather of the hours to come (ADR-0137): `skyAt` read ahead of the clock, the function the
 * simulation reads at that moment, so the forecast is certain and nothing is simulated or saved.
 * It promises the weather and its effect on the guards' senses only, never their patrols.
 *
 * Pattern: a query of a pure function of time (ADR-0112's value noise), at a later time.
 */

/** How far ahead it looks: the longest wait. */
export const FORECAST_HOURS = 24;
/** How often the sky is read: 29% of the weather's spells hold no whole hour (measured 22.12), so hours alone would lose them. */
export const FORECAST_STEP_SECONDS = 5 * SECONDS_PER_MINUTE;

/** The sky at a moment ahead. */
export interface ForecastPoint extends Sky {
  readonly clock: GameClock;
}

/** One weather with no change between two readings, clocks in game seconds. */
export interface WeatherSpell {
  readonly id: WeatherId;
  readonly from: number;
  /** The first reading with another weather; the forecast's end for the last spell, which may go on. */
  readonly to: number;
}

/** Every reading from `clock` to `FORECAST_HOURS` ahead, both ends in. */
export const forecastFrom = (seed: number, clock: GameClock): readonly ForecastPoint[] => {
  const steps = (FORECAST_HOURS * SECONDS_PER_HOUR) / FORECAST_STEP_SECONDS;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const at = advanceClock(clock, i * FORECAST_STEP_SECONDS);
    return { clock: at, ...skyAt(seed, at) };
  });
};

/** The reading `hours` (whole, 0 to `FORECAST_HOURS`) after the forecast's start. */
export const pointAfter = (points: readonly ForecastPoint[], hours: number): ForecastPoint => points[(hours * SECONDS_PER_HOUR) / FORECAST_STEP_SECONDS]!;

/** The readings joined into spells, in order and with no gap; the last one ends with the forecast. */
export const weatherSpells = (points: readonly ForecastPoint[]): readonly WeatherSpell[] => {
  const starts = points.filter((p, i) => i === 0 || p.weather.id !== points[i - 1]!.weather.id);
  const end = points.at(-1)?.clock.seconds ?? 0;
  return starts.map((p, i) => ({ id: p.weather.id, from: p.clock.seconds, to: starts[i + 1]?.clock.seconds ?? end }));
};
