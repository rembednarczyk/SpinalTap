import { FORECAST_HOURS, type ForecastPoint, type GameClock, forecastFrom, pointAfter, weatherSpells } from "@seki/core";
import { type ForecastHourVm, type ForecastStretch, type ForecastVm, isDull } from "@seki/ui";

/** A share of a guard's range as the window shows it. */
const percent = (share: number): number => Math.round(share * 100);

/** The stretches where a guard's sight or hearing is dull, by the percent the window shows. */
const coverOf = (points: readonly ForecastPoint[]): readonly ForecastStretch[] => {
  const cover: { from: number; to: number }[] = [];
  let open = false;
  for (const p of points) {
    // The stretch runs to this reading, whether it goes on from here or ends.
    if (open) cover.at(-1)!.to = p.clock.seconds;
    const dull = isDull(percent(p.sight)) || isDull(percent(p.hearing));
    if (dull && !open) cover.push({ from: p.clock.seconds, to: p.clock.seconds });
    open = dull;
  }
  return cover.filter((c) => c.to > c.from);
};

/**
 * The wait window's forecast (ADR-0137): the run's weather for the hours the window offers, read
 * from its seed and clock. The clock stands while the window is up, so it is read once, at the
 * opening.
 */
export const forecastVm = (seed: number, clock: GameClock): ForecastVm => {
  const points = forecastFrom(seed, clock);
  const spells = weatherSpells(points).map((s) => ({ weather: s.id, from: s.from, to: s.to }));
  const hours = Array.from({ length: FORECAST_HOURS }, (_, i): ForecastHourVm => {
    const p = pointAfter(points, i + 1);
    const spell = spells.filter((s) => s.from <= p.clock.seconds).at(-1)!;
    return { weather: p.weather.id, until: spell.to, open: spell === spells.at(-1), sight: percent(p.sight), hearing: percent(p.hearing) };
  });
  // A weather that begins with the last reading has no width on the strip.
  return { spells: spells.filter((s) => s.to > s.from), cover: coverOf(points), hours };
};
