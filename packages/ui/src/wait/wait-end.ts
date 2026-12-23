import { FORECAST_HOURS, SECONDS_PER_HOUR, dayOf, formatClock } from "@seki/core";

/** The hours the window offers: one to a whole day, as far as its forecast goes, an hour by default. */
export const WAIT_MIN_HOURS = 1;
export const WAIT_MAX_HOURS = FORECAST_HOURS;
export const WAIT_DEFAULT_HOURS = 1;

/** Whole hours in the window's range; anything else (NaN, a fraction) is rounded and clamped. */
export const clampWaitHours = (hours: number): number =>
  Number.isFinite(hours) ? Math.min(WAIT_MAX_HOURS, Math.max(WAIT_MIN_HOURS, Math.round(hours))) : WAIT_DEFAULT_HOURS;

/** A game time as the window shows it: "HH:MM" and the day. */
export const clockAt = (seconds: number): { readonly time: string; readonly day: number } => {
  const clock = { seconds };
  return { time: formatClock(clock), day: dayOf(clock) };
};

/** The game time `hours` (whole, 1 to 24) after `clockSeconds`, past midnight onto the next day. */
export const waitEnd = (clockSeconds: number, hours: number): { readonly time: string; readonly day: number } =>
  clockAt(clockSeconds + clampWaitHours(hours) * SECONDS_PER_HOUR);

/** The strip's marks stand at these hours of the clock: midnight, six, noon and eighteen. */
const TICK_HOURS = 6;

/** The game times of the marks along the hours ahead of `clockSeconds`, both ends of the strip counted. */
export const ticksFrom = (clockSeconds: number): readonly number[] => {
  const step = TICK_HOURS * SECONDS_PER_HOUR;
  const end = clockSeconds + WAIT_MAX_HOURS * SECONDS_PER_HOUR;
  const ticks: number[] = [];
  for (let at = Math.ceil(clockSeconds / step) * step; at <= end; at += step) ticks.push(at);
  return ticks;
};

/** The whole hours nearest to `x` on a strip that starts at `left` and is `width` wide, a whole wait long. */
export const hoursAlong = (x: number, left: number, width: number): number => clampWaitHours(((x - left) / width) * WAIT_MAX_HOURS);
