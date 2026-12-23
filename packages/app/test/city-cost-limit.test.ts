import type { FrameRecord } from "@seki/engine";
import { describe, expect, it } from "vitest";
import { CostMeter, LONG_MS, NEAR } from "../src/city-cost-meter";

/** `?koszt=` on a phone: a window at the screen's or the processor's limit no longer shows the graphics card's cost, and says so. */

const HZ60 = 1000 / 60;
const frame = (at: number, ms: number, turn = 9): FrameRecord => ({ at, ms, cpu: turn, turn, step: 2, draw: 5, programs: 0, names: [], buffers: 0, bufferBytes: 0, textures: 0 });

/** 15 s of a phone: the page turns with the screen, the processor takes `cpu` and the card `gpu` a frame (each ±20%), two frames in flight as in `GpuPacer`. */
const phone = (hz: number, cpu: number, gpu: number) => {
  const m = new CostMeter(0, Infinity);
  let seed = 1;
  const about = (ms: number) => ms * (0.8 + 0.4 * ((seed = (seed * 16807) % 2147483647) / 2147483647));
  const inFlight: number[] = [];
  let [busy, card, last] = [0, 0, 0];
  for (let at = 0; at < 15_000; at += 1000 / hz) {
    if (at < busy) continue;
    m.addTurn(at);
    while (inFlight.length > 0 && inFlight[0]! <= at) inFlight.shift();
    if (inFlight.length >= 2) continue;
    const turn = about(cpu);
    busy = at + turn;
    card = Math.max(card, busy) + about(gpu);
    inFlight.push(card);
    m.add(frame(busy, busy - last, turn), null);
    last = busy;
  }
  return m.sample();
};

describe("a window at the limit", () => {
  it("is one where the card's cost does not move the mean", () => {
    const held = (hz: number, cpu: number, gpus: readonly number[]) => gpus.map((gpu) => phone(hz, cpu, gpu).limit !== null);
    expect(held(60, 9, [8, 12, 15])).toEqual([true, true, true]);
    expect(held(60, 9, [20, 25, 28, 33, 40])).toEqual([false, false, false, false, false]);
    expect(held(60, 20, [8, 15, 22, 28])).toEqual([true, true, true, true]);
    expect(held(60, 20, [38, 45])).toEqual([false, false]);
    expect(held(120, 9, [8, 12])).toEqual([true, true]);
    expect(held(120, 9, [20, 25, 28])).toEqual([false, false, false]);
  });

  it("tells the screen's period and what the limit is", () => {
    const [screen, processor] = [phone(60, 9, 12), phone(60, 20, 12)];
    expect([screen.period, screen.limit, processor.limit].map((v) => v!.toFixed(1))).toEqual(["16.7", "16.7", "33.3"]);
    expect(phone(120, 9, 28).period!.toFixed(1)).toBe("8.3");
  });

  /** A window on a screen of 10 ms a period: `turns` gaps of it, then one frame. */
  const window = (ms: number, turn: number) => {
    const m = new CostMeter(0, Infinity);
    for (let i = 0; i < 100; i++) m.addTurn(i * 10);
    m.add(frame(1000, ms, turn), null);
    return m.sample().limit;
  };

  it("is one within a tenth of a period above it", () => {
    expect(NEAR).toBe(0.1);
    expect([window(10.9, 5), window(11.1, 5), window(20.9, 15), window(21.1, 15)]).toEqual([10, null, 20, null]);
  });

  it("takes a turn that ends a tenth before the beat for one that misses it", () => {
    expect([window(20, 8.9), window(20, 9.1)]).toEqual([null, 20]);
  });

  it("counts neither hitches nor a window without a frame", () => {
    const m = new CostMeter(0, Infinity);
    for (let i = 0; i < 100; i++) m.addTurn(i * HZ60);
    expect(m.sample()).toMatchObject({ limit: null });
    m.add(frame(1000, HZ60), null);
    m.add(frame(1200, LONG_MS + 100, 190), null);
    expect(m.sample().limit!.toFixed(1)).toBe("16.7");
  });
});

describe("the screen's period", () => {
  /** 100 gaps between turns, the first `short` of them 5 ms, the rest 20 ms. */
  const period = (short: number) => {
    const m = new CostMeter(0, Infinity);
    let at = 0;
    m.addTurn(at);
    for (let i = 0; i < 100; i++) m.addTurn((at += i < short ? 5 : 20));
    return m.sample().period;
  };

  it("is the shortest gap but for a stray one in twenty", () => {
    expect([period(0), period(5), period(6)]).toEqual([20, 20, 5]);
  });

  it("is not known before two turns, nor right after a new window", () => {
    const m = new CostMeter(0);
    m.addTurn(0);
    expect(m.sample().period).toBeNull();
    m.addTurn(10);
    expect(m.sample().period).toBe(10);
    m.reset();
    m.addTurn(20);
    expect(m.sample().period).toBeNull();
  });

  it("forgets in the panel the turns older than 30 s", () => {
    const m = new CostMeter(0);
    for (const at of [0, 8, 30_000]) m.addTurn(at);
    expect(m.sample().period).toBe(8);
    m.addTurn(30_001);
    expect(m.sample().period).toBe(1);
  });
});
