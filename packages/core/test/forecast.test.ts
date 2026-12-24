import { describe, expect, it } from "vitest";
import {
  FORECAST_HOURS,
  FORECAST_STEP_SECONDS,
  type ForecastPoint,
  SECONDS_PER_DAY,
  SECONDS_PER_HOUR,
  START_CLOCK,
  type WeatherId,
  forecastFrom,
  formatClock,
  pointAfter,
  skyAt,
  typicalWeather,
  weatherAt,
  weatherSpells,
} from "../src";

/** ADR-0137 E1: the forecast is the run's own weather read ahead, so it holds at every hour it names. */

const SEEDS = [1, 7, 2024] as const;
const HOURS = 1000;
/** 21:10 of day 1: the hours of a wait are counted from the clock, not from the hour. */
const START = START_CLOCK.seconds + 600;

/** Readings of the weathers given, a step apart from the start: a sky the curves need not make. */
const points = (ids: readonly WeatherId[]): ForecastPoint[] =>
  ids.map((id, i) => ({ clock: { seconds: START + i * FORECAST_STEP_SECONDS }, weather: typicalWeather(id), sight: 1, hearing: 1 }));

describe("the forecast (ADR-0137)", () => {
  it.each(SEEDS)("holds for 1000 hours running, sky and senses (seed %i)", (seed) => {
    for (let h = 0; h < HOURS; h += FORECAST_HOURS) {
      const ahead = forecastFrom(seed, { seconds: START + h * SECONDS_PER_HOUR });
      for (let n = 0; n < FORECAST_HOURS && h + n < HOURS; n++) {
        const clock = { seconds: START + (h + n) * SECONDS_PER_HOUR };
        const { weather, sight, hearing, clock: at } = pointAfter(ahead, n);
        const then = weatherAt(seed, clock);
        expect(at).toEqual(clock);
        expect(weather).toEqual(then);
        expect(sight).toBeCloseTo(Math.max(0.4, 1 - 0.5 * then.fog - 0.3 * then.smog), 10);
        expect(hearing).toBeCloseTo(1 - 0.5 * Math.sqrt(then.rain), 10);
      }
    }
  });

  it("runs from the clock itself to 24 hours on, a reading every five minutes", () => {
    const ahead = forecastFrom(7, { seconds: START });
    expect(ahead).toHaveLength(24 * 12 + 1);
    expect(ahead[0]).toEqual({ clock: { seconds: START }, ...skyAt(7, { seconds: START }) });
    expect(ahead[1]!.clock.seconds - START).toBe(300);
    expect(ahead.at(-1)).toEqual({ clock: { seconds: START + SECONDS_PER_DAY }, ...skyAt(7, { seconds: START + SECONDS_PER_DAY }) });
    expect(pointAfter(ahead, 0)).toBe(ahead[0]);
    expect(pointAfter(ahead, 24)).toBe(ahead.at(-1));
  });

  it("goes past midnight onto the next day without a break", () => {
    const ahead = forecastFrom(7, { seconds: SECONDS_PER_DAY - 60 });
    expect(formatClock(ahead[0]!.clock)).toBe("23:59");
    const midnight = forecastFrom(7, { seconds: SECONDS_PER_DAY - 300 })[1]!;
    expect(formatClock(midnight.clock)).toBe("00:00");
    expect(midnight).toEqual({ clock: { seconds: SECONDS_PER_DAY }, ...skyAt(7, { seconds: SECONDS_PER_DAY }) });
  });

  it("joins the readings into spells with no gap, each the weather of its readings", () => {
    for (const seed of SEEDS) {
      const ahead = forecastFrom(seed, { seconds: START });
      const spells = weatherSpells(ahead);
      expect(spells.length).toBeGreaterThan(3);
      expect(spells[0]!.from).toBe(START);
      expect(spells.at(-1)!.to).toBe(START + SECONDS_PER_DAY);
      for (const [i, s] of spells.entries()) {
        if (i > 0) expect([s.from, s.id === spells[i - 1]!.id]).toEqual([spells[i - 1]!.to, false]);
        const inside = ahead.filter((p) => p.clock.seconds >= s.from && p.clock.seconds < s.to);
        expect(inside.every((p) => p.weather.id === s.id)).toBe(true);
      }
    }
  });

  it("keeps a weather longer than the forecast as one spell, and a change at the last reading as one with no length", () => {
    const end = START + SECONDS_PER_DAY;
    const day = Array.from({ length: 289 }, (): WeatherId => "overcast");
    expect(weatherSpells(points(day))).toEqual([{ id: "overcast", from: START, to: end }]);
    expect(weatherSpells(points([...day.slice(1), "drizzle"]))).toEqual([
      { id: "overcast", from: START, to: end },
      { id: "drizzle", from: end, to: end },
    ]);
  });

  it("the example of the ADR: seed 7 at 21:00 has fog from 03:25 to 09:55", () => {
    const fog = weatherSpells(forecastFrom(7, START_CLOCK)).filter((s) => s.id === "fog");
    expect(fog.map((s) => [formatClock({ seconds: s.from }), formatClock({ seconds: s.to })])).toEqual([["03:25", "09:55"]]);
  });
});
