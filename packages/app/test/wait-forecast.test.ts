import { beforeAll, describe, expect, it } from "vitest";
import { EMPTY_INPUT, SECONDS_PER_DAY, SECONDS_PER_HOUR, formatClock, weatherAt } from "@seki/core";
import type { ForecastHourVm } from "@seki/ui";
import { weatherHearingShare } from "../../sim/src/systems/ai/weather-hearing";
import { weatherSightShare } from "../../sim/src/systems/ai/weather-sight";
import type { GameSession } from "../src/game-session";
import { forecastVm } from "../src/presenters/forecast";
import { CITY_BUILD_MS, buildCity, setup as game } from "./story-helpers";

beforeAll(buildCity, CITY_BUILD_MS);

/** The wait window's forecast in the running game (ADR-0137): what it says of an hour is what the guards have when it comes. */

const SEEDS = [1, 7, 2024] as const;
/** A new game's clock, 21:00 of day 1. */
const EVENING = { seconds: 21 * SECONDS_PER_HOUR };

const setup = (seed: number) => {
  const { session, ui } = game(undefined, undefined, seed);
  session.newGame();
  return { session, ui };
};
type Ui = ReturnType<typeof setup>["ui"];

/** The senses as the simulation's own rules read them this step. */
const senses = (session: GameSession) => {
  const ctx = session.sim["context"](EMPTY_INPUT);
  return { sight: weatherSightShare(ctx) * 100, hearing: weatherHearingShare(ctx) * 100 };
};

/** Opens the window, waits `hours` of it and steps once; returns what it promised for that hour. */
const waitFor = (session: GameSession, ui: Ui, hours: number): ForecastHourVm => {
  session.intents.openWait();
  const promised = ui.getState().wait!.forecast.hours[hours - 1]!;
  session.intents.waitHours(hours);
  session.step(EMPTY_INPUT);
  return promised;
};

const holds = (session: GameSession, promised: ForecastHourVm): void => {
  const now = senses(session);
  expect(weatherAt(session.sim.seed, session.sim.clock).id).toBe(promised.weather);
  expect(Math.abs(now.sight - promised.sight)).toBeLessThanOrEqual(1);
  expect(Math.abs(now.hearing - promised.hearing)).toBeLessThanOrEqual(1);
};

describe("the wait window's forecast (ADR-0137)", () => {
  it.each(SEEDS)("comes true after 1, 8 and 24 hours, a load between or not (seed %i)", (seed) => {
    const { session, ui } = setup(seed);
    const save = session.saves.snapshot();
    for (const hours of [1, 8, 24]) {
      session.restore(save, false);
      const promised = waitFor(session, ui, hours);
      holds(session, promised);
      // The same save in a game begun anew, of another seed: the same forecast, and it holds there.
      const other = setup(seed + 1);
      other.session.restore(save, false);
      expect(waitFor(other.session, other.ui, hours)).toEqual(promised);
      holds(other.session, promised);
    }
  });

  it.each(SEEDS)("opened again after a wait, it starts from the new hour and comes true (seed %i)", (seed) => {
    const { session, ui } = setup(seed);
    for (const hours of [8, 3, 13]) {
      const { seconds } = session.sim.clock;
      const promised = waitFor(session, ui, hours);
      holds(session, promised);
      expect(session.sim.clock.seconds).toBeGreaterThanOrEqual(seconds + hours * SECONDS_PER_HOUR);
      session.intents.openWait();
      const { clockSeconds, forecast } = ui.getState().wait!;
      expect([clockSeconds, forecast]).toEqual([session.sim.clock.seconds, forecastVm(seed, session.sim.clock)]);
      session.intents.closeWait();
    }
  });

  it("a load closes the window: its forecast was of another clock", () => {
    const { session, ui } = setup(7);
    const save = session.saves.snapshot();
    session.intents.openWait();
    session.restore(save, false);
    expect(ui.getState().wait).toBeNull();
  });

  it("the example of the ADR: seed 7 at 21:00, eight hours on is fog to 09:55 and half the sight", () => {
    const { session, ui } = setup(7);
    expect(session.sim.clock).toEqual(EVENING);
    session.intents.openWait();
    const promised = ui.getState().wait!.forecast.hours[7]!;
    expect({ ...promised, until: formatClock({ seconds: promised.until }) }).toEqual({ weather: "fog", until: "09:55", open: false, sight: 50, hearing: 100 });
  });

  it("covers the day from the clock: 24 hours, the strip end to end, the last weather open", () => {
    for (const seed of SEEDS) {
      const { spells, hours } = forecastVm(seed, EVENING);
      expect(hours).toHaveLength(24);
      expect(spells[0]!.from).toBe(EVENING.seconds);
      expect(spells.at(-1)!.to).toBe(EVENING.seconds + SECONDS_PER_DAY);
      expect(spells.every((s) => s.to > s.from)).toBe(true);
      for (const [i, h] of hours.entries()) expect([h.open, h.until > EVENING.seconds + (i + 1) * SECONDS_PER_HOUR]).toEqual([h.until === EVENING.seconds + SECONDS_PER_DAY, i < 23]);
    }
  });

  it("draws the cover where a sense is at 70% or less, and nowhere else", () => {
    for (const seed of SEEDS) {
      const { cover, hours } = forecastVm(seed, EVENING);
      // The last hour is the strip's end, past every stretch.
      for (const [i, h] of hours.slice(0, -1).entries()) {
        const at = EVENING.seconds + (i + 1) * SECONDS_PER_HOUR;
        expect(cover.some((c) => at >= c.from && at < c.to)).toBe(h.sight <= 70 || h.hearing <= 70);
      }
      expect(cover.length).toBeGreaterThan(0);
      for (const [i, c] of cover.entries()) expect(c.to > c.from && (i === 0 || c.from > cover[i - 1]!.to)).toBe(true);
    }
  });
});
