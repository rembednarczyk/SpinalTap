import { describe, expect, it } from "vitest";
import { JUDGED_FRAMES, KEEPS_UP_MS, KEPT_UP_FRAMES, MOST_HELD, REST_FRAMES, ThirdFrame, WORTH } from "../src/renderer/third-frame";

/** A game that draws a frame every `ms`, `refused` of them told by a full queue (twice each), on a card that keeps up. */
const game = () => {
  const third = new ThirdFrame();
  let now = 5000;
  const play = (frames: number, ms = 40, refused = 0) => {
    for (let i = 0; i < frames; i++) {
      now += ms;
      third.finished(50);
      if (i < refused) for (let k = 0; k < 2; k++) third.refused();
      third.drawn(now, third.allowed);
    }
    return third.allowed;
  };
  /** Until the third is allowed: with two in flight a frame takes `ms`. The next frame drawn is the first with three. */
  const begin = (ms = 40) => {
    for (let i = 0; i < 2 * JUDGED_FRAMES; i++) {
      now += ms;
      third.drawn(now, false);
    }
    for (let i = 0; i < KEPT_UP_FRAMES; i++) third.finished(50);
    expect(third.allowed).toBe(true);
    // The frame the first count begins with.
    now += ms;
    third.drawn(now, true);
  };
  return { third, play, begin };
};
/** Allowed still, after its first count: frames of `ms`, `refused` of them held back, against `two` ms with two in flight. */
const judged = (ms: number, refused: number, two = 40) => {
  const g = game();
  g.begin(two);
  g.play(59, ms, refused);
  return g;
};

describe("the third frame in flight (ADR-0079)", () => {
  it("is allowed once 60 frames in a row were done within 300 ms", () => {
    expect([KEEPS_UP_MS, KEPT_UP_FRAMES]).toEqual([300, 60]);
    const after = (...finished: number[]) => {
      const third = new ThirdFrame();
      finished.forEach((ms, i) => {
        third.finished(ms);
        third.drawn(i * 40, false);
      });
      return third.allowed;
    };
    const quick = (count: number, ms = 300) => Array<number>(count).fill(ms);
    expect([after(...quick(59)), after(...quick(60)), after(...quick(60), 301), after(...quick(30), 301, ...quick(59)), after(...quick(30), 301, ...quick(60))]).toEqual([false, true, false, false, true]);
  });

  it("stays without a question while no more than 12 of 60 frames found the queue full, however long they are", () => {
    expect([JUDGED_FRAMES, MOST_HELD]).toEqual([60, 12]);
    expect([0, 12, 13, 59].map((refused) => judged(60, refused).third.allowed)).toEqual([true, true, false, false]);
  });

  it("stays on a full queue only where the frame is a tenth shorter than with two", () => {
    expect(WORTH).toBe(0.9);
    expect([20, 35.9, 36.1, 40, 46].map((ms) => judged(ms, 60).third.allowed)).toEqual([true, true, false, false, false]);
    expect([53.9, 54.1].map((ms) => judged(ms, 60, 60).third.allowed)).toEqual([true, false]);
  });

  it("is judged over 60 frames, not before, and anew after them", () => {
    const g = game();
    g.begin();
    expect(g.play(58, 40, 58)).toBe(true);
    expect(g.play(1, 40)).toBe(false);
    const twice = judged(40, 12);
    expect(twice.play(59, 40, 12)).toBe(true);
    expect(twice.play(59, 40, 13)).toBe(false);
  });

  it("comes back after 900 frames, goes again where nothing changed and stays where it helps", () => {
    expect(REST_FRAMES).toBe(900);
    const g = judged(40, 60);
    expect([g.play(899), g.play(1)]).toEqual([false, true]);
    expect([g.play(59, 40, 59), g.play(1, 40, 1)]).toEqual([true, false]);
    expect(g.play(900)).toBe(true);
    expect(g.play(600)).toBe(true);
  });

  it("is judged by the last pace with two, not by the first", () => {
    const g = judged(60, 60, 60);
    // Another street while it rests, twice as quick: 30 ms with two and with three.
    g.play(900, 30);
    expect(g.play(61, 30, 61)).toBe(false);
  });

  it("measures the first pace with two from its first frame, not from the page's start", () => {
    const { third, play } = game();
    // Sixty frames with two, five seconds into the page, then the first with three.
    expect(play(60)).toBe(true);
    // As long with three: it goes.
    expect([play(60, 40, 60), play(1)]).toEqual([false, false]);
    expect(third.keptUp).toBe(true);
  });

  it("measures the pace with two again after 900 frames on a full queue, for the street may have changed", () => {
    const g = judged(30, 60);
    let frames = 60;
    while (g.play(1, 30, 1) && frames < 2000) frames++;
    // The first count that ends past 900 frames.
    expect([frames > REST_FRAMES, frames <= REST_FRAMES + JUDGED_FRAMES]).toEqual([true, true]);
    // It is 30 ms with two as well now: the third no longer helps, and rests.
    expect([g.play(59, 30), g.play(1, 30)]).toEqual([false, true]);
    expect(g.play(60, 30, 60)).toBe(false);
    expect(g.play(200, 30)).toBe(false);
  });

  it("waits for the pace with two, even where 60 frames were done sooner", () => {
    const third = new ThirdFrame();
    for (let i = 0; i < 100; i++) third.finished(50);
    for (let i = 0; i < 60; i++) {
      expect([third.allowed, third.keptUp]).toEqual([false, false]);
      third.drawn(i * 40, false);
    }
    expect([third.allowed, third.keptUp]).toEqual([true, true]);
  });

  it("counts nothing over a late frame, and rests on through one", () => {
    const g = game();
    g.begin();
    g.play(57, 40, 57);
    g.third.refused();
    g.third.finished(301);
    expect(g.play(59)).toBe(false);
    expect(g.play(1)).toBe(true);
    expect(g.play(60, 40, 13)).toBe(true);
    expect(g.play(59, 40, 13)).toBe(false);

    const resting = judged(40, 60);
    resting.play(100);
    resting.third.finished(301);
    expect(resting.third.keptUp).toBe(false);
    expect([resting.play(799), resting.third.keptUp, resting.play(1)]).toEqual([false, true, true]);
  });

  it("begins anew after a context loss: neither the rest nor the pace holds", () => {
    const g = judged(40, 60);
    g.third.reset();
    expect([g.play(59), g.play(1)]).toEqual([false, true]);
  });
});
