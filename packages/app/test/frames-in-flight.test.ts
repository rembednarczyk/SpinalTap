import { describe, expect, it } from "vitest";
import { CARD_TIMES } from "../src/city-cost-run";
import { type PhoneTimes, type PhoneWindow, runOnPhone } from "./fixtures/phone";

/**
 * The third frame in flight (ADR-0079 C1) on a phone of the test's own. `STREET` and `SQUARE` come nearest to what the user's
 * phone measured on 26.12 (Krakowskie Przedmieście, the Rynek): the frame with two and three frames in flight and with the
 * pacer asked first, and the processor's time in the turns that drew nothing.
 * `FULL`: the seventh measurement (29.12, the Rynek with `?look=full`), where the card holds the frame.
 */
const STREET: PhoneTimes = { hz: 61, step: 1.5, prepare: 6, draw: 12, pixels: 22, late: 30, spread: 0.4 };
const SQUARE: PhoneTimes = { hz: 61, step: 1.5, prepare: 4, draw: 10, pixels: 16, late: 20, spread: 0.4 };
const FULL: PhoneTimes = { hz: 63, step: 1.5, prepare: 8, draw: 15, pixels: 45, spread: 0.4 };
/** A card quicker than its word, which comes later than three frames: the queue is full, and the third still helps. */
const SLOW_WORD: PhoneTimes = { hz: 60, step: 2, prepare: 3, draw: 9, pixels: 13, late: 40 };
/** A card that holds the frame by itself. */
const BOUND: PhoneTimes = { hz: 61, step: 1.5, prepare: 6, draw: 12, pixels: 45 };
const SEEDS = [1, 2, 3].map((n) => n * 7919);

const on = (times: PhoneTimes, seed = 7) => {
  const { windows, perWindow } = runOnPhone({ ...times, seed }, ["base", "two", "first"]);
  const [game, two, first] = windows;
  return { game: { ...game!, ...perWindow.base! }, two: { ...two!, ...perWindow.two! }, first: { ...first!, ...perWindow.first! } };
};

describe("three frames in flight", () => {
  it.each([["the street", STREET, 4], ["the square", SQUARE, 3]] as const)("shorten the frame on %s, and the empty turns nearly go", (_, times, least) => {
    for (const seed of SEEDS) {
      const { game, two } = on(times, seed);
      expect(two.mean - game.mean).toBeGreaterThan(least);
      expect(game.frames).toBeGreaterThan(two.frames * 1.1);
      expect(two.p95).toBeGreaterThan(game.p95);
      expect([game.idle < 0.5, two.idle > 1]).toEqual([true, true]);
    }
  });

  it("stay on the street and on the square, and go within a few seconds where the card holds the frame, which is no longer for it (ADR-0079)", () => {
    const weighed = (times: PhoneTimes, seed: number) => on({ ...times, weighs: true }, seed);
    for (const seed of SEEDS) {
      for (const times of [STREET, SQUARE, SLOW_WORD]) expect(weighed(times, seed).game.third).toBe(1);
      for (const times of [FULL, BOUND]) {
        const [{ game, two }, always] = [weighed(times, seed), on(times, seed).game];
        // A trial is 60 of the 330 frames of a window, and not in each.
        expect(game.third).toBeLessThan(0.2);
        expect(Math.abs(always.mean - two.mean)).toBeLessThan(2);
        expect(always.stick - two.stick).toBeGreaterThan(40);
        expect(game.stick - two.stick).toBeLessThan(10);
      }
    }
    // As on the phone: 45.7 ms with two in flight.
    expect(Math.abs(on(FULL).two.mean - 45.7)).toBeLessThan(1.5);
  });

  it("leave asking the pacer first nothing to win: it stays out of the game", () => {
    for (const times of [STREET, SQUARE]) for (const seed of SEEDS) {
      const { game, first } = on(times, seed);
      expect(first.mean - game.mean).toBeGreaterThan(-0.5);
    }
  });

  it("are never more on a card of 90 ms, and no more than two on one of 500 ms", () => {
    const queue = (pixels: number) => {
      const { game, two } = on({ ...BOUND, pixels });
      return [game.queue, two.queue];
    };
    expect([queue(45), queue(90), queue(500)]).toEqual([[3, 2], [3, 2], [2, 2]]);
  });

  it("change nothing in the simulation: 60 steps a second, whatever the card does", () => {
    const seconds = CARD_TIMES.measure / 1000 + 0.25;
    const rate = ({ steps }: PhoneWindow) => Math.abs(steps / seconds - 60);
    for (const times of [STREET, SQUARE, BOUND]) {
      const { game, two } = on(times);
      expect([rate(game) < 2, rate(two) < 2]).toEqual([true, true]);
    }
  });

  it("show the stick's move no later where the page waited for the card's word, and a frame of the card later where the card holds the frame", () => {
    const later = (times: PhoneTimes) => {
      const { game, two } = on(times);
      return game.stick - two.stick;
    };
    expect(later(STREET)).toBeLessThan(0);
    expect(later(SQUARE)).toBeLessThan(0);
    expect(Math.abs(later(BOUND) - 45)).toBeLessThan(5);
  });
});
