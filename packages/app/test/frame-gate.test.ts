import { FixedStepLoop } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { CARD_TIMES } from "../src/city-cost-run";
import { EvenFrames, FrameGate } from "../src/frame-gate";
import { runOnPhone } from "./fixtures/phone";

/** The gate of `?koszt=karta` in front of the frame's own work: the pacer asked first, and 30 even frames a second. */

describe("even frames", () => {
  /** The refreshes on which a frame begins, of `count` on a screen of `hz`; its period known only `off` right, some of them `late`. */
  const drawn = (hz: number, count: number, off = 1, late: readonly number[] = []) => {
    const even = new EvenFrames();
    const period = 1000 / hz;
    return Array.from({ length: count }, (_, i) => i).filter((i) => {
      if (late.includes(i) || !even.isDue(i * period, period * off)) return false;
      even.drawn(i * period, period * off);
      return true;
    });
  };
  const gaps = (at: readonly number[]) => at.slice(1).map((v, i) => v - at[i]!);

  it.each([[60, 2], [61.7, 2], [90, 3], [120, 4], [144, 5], [30, 1], [24, 1]])("on a screen of %d Hz stand %d refreshes each", (hz, each) => {
    expect(new Set(gaps(drawn(hz, 600)))).toEqual(new Set([each]));
  });

  it("stay so for minutes with the period measured a twentieth wrong", () => {
    for (const off of [0.95, 1.05]) expect(new Set(gaps(drawn(60, 7200, off))), `${off}`).toEqual(new Set([2]));
  });

  it("keep their beat after a late one, and begin it anew after a stall", () => {
    expect(drawn(60, 12, 1, [4])).toEqual([0, 2, 5, 6, 8, 10]);
    expect(drawn(60, 12, 1, [4, 5])).toEqual([0, 2, 6, 7, 8, 10]);
    expect(drawn(60, 12, 1, [4, 5, 6])).toEqual([0, 2, 7, 9, 11]);
  });

  it("begin up to half a period before their time", () => {
    const even = new EvenFrames();
    even.drawn(0, 16);
    expect([even.isDue(23.9, 16), even.isDue(24.1, 16)]).toEqual([false, true]);
  });

  it("move the picture by the time they stand, while the simulation goes on at 60 steps a second", () => {
    const { windows, perWindow } = runOnPhone({ hz: 60, step: 2, prepare: 6, draw: 5, pixels: 20 }, ["base", "even", "base"]);
    expect(windows.map((w) => w.beats!.map((b) => b.toFixed(2)))[1]).toEqual(["0.00", "1.00", "0.00"]);
    const { steps, frames, moved } = perWindow.even!;
    // The window is closed at most half a second late.
    const seconds = CARD_TIMES.measure / 1000 + 0.25;
    expect([steps, frames].map((n) => n / seconds).map((n, i) => Math.abs(n - [60, 30][i]!) < [1.5, 0.75][i]!)).toEqual([true, true]);
    expect(Math.abs(moved / 1000 - steps / 60)).toBeLessThan(0.05);
  });
});

describe("the gate", () => {
  const world = (refresh = 1000 / 60 + 0.001) => {
    const log: string[] = [];
    const [state, engine] = [{ canDraw: true }, { getDeltaTime: () => 16 }];
    let now = 0;
    const loop = new FixedStepLoop({ now: () => now }, { update: () => log.push("step"), render: () => log.push(`frame ${engine.getDeltaTime()}`) });
    const gate = new FrameGate({ loop, engine, pacer: state, beat: () => now, period: () => null });
    loop.frame();
    const turn = () => {
      now += refresh;
      log.length = 0;
      loop.frame();
      return [...log];
    };
    return { gate, state, turn };
  };

  it("lets the game's own frame through whatever the pacer says", () => {
    const { state, turn } = world();
    state.canDraw = false;
    expect([turn(), turn()]).toEqual([["step", "frame 16"], ["step", "frame 16"]]);
  });

  it("with the pacer asked first does only the steps while the card is behind, then moves the picture by all that time", () => {
    const { gate, state, turn } = world();
    gate.set("first");
    state.canDraw = false;
    expect([turn(), turn()]).toEqual([["step"], ["step"]]);
    state.canDraw = true;
    expect([turn(), turn()]).toEqual([["step", "frame 48"], ["step", "frame 16"]]);
    gate.set(null);
    state.canDraw = false;
    expect(turn()).toEqual(["step", "frame 16"]);
  });

  it("draws every other refresh of a screen not measured yet, and on the next one when the card was behind", () => {
    const { gate, state, turn } = world();
    gate.set("even");
    expect([turn(), turn(), turn()].map((l) => l.length)).toEqual([2, 1, 2]);
    turn();
    state.canDraw = false;
    expect(turn()).toEqual(["step"]);
    state.canDraw = true;
    expect(turn()).toEqual(["step", "frame 48"]);
    // The late frame does not move the beat: the next one stands a single refresh.
    expect(turn()).toEqual(["step", "frame 16"]);
  });

  it("counts a screen not measured yet as one of 60 Hz: a frame may begin 25 ms after the last", () => {
    const drawn = (refresh: number) => {
      const { gate, turn } = world(refresh);
      gate.set("even");
      return Array.from({ length: 5 }, () => turn().some((l) => l.startsWith("frame")));
    };
    expect(drawn(12.6)).toEqual([true, false, true, false, true]);
    expect(drawn(12.4)).toEqual([true, false, false, true, false]);
  });
});
