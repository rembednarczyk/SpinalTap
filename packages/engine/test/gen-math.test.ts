import { describe, expect, it } from "vitest";
import { clamp, cosTurn, exp, ln, pow, sinTurn } from "../src/audio/gen/math";
import { Delay, at, finish, pushAt, randomOf, ring } from "../src/audio/gen/signal";

/** The generator's own sine and exponential (ADR-0146): as good as the engine's, out of exact operations alone. */
describe("the generator's arithmetic", () => {
  const steps = Array.from({ length: 2001 }, (_, i) => (i - 1000) / 97);

  it("is the sine and the cosine of turns", () => {
    for (const t of steps) {
      expect(Math.abs(sinTurn(t) - Math.sin(2 * Math.PI * t))).toBeLessThan(1e-11);
      expect(Math.abs(cosTurn(t) - Math.cos(2 * Math.PI * t))).toBeLessThan(1e-11);
    }
  });

  it("is the exponential, the logarithm and the power", () => {
    for (const x of [...steps, -600, -40, 300]) expect(Math.abs(exp(x) / Math.exp(x) - 1)).toBeLessThan(1e-12);
    expect(exp(-701)).toBe(0);
    for (const x of [1e-9, 0.2, 0.70710678, 1, 1.4142136, 3, 5e12]) expect(Math.abs(ln(x) - Math.log(x))).toBeLessThan(1e-12);
    expect(pow(7, 0.2)).toBeCloseTo(7 ** 0.2, 12);
    expect(pow(0, 0.2)).toBe(0);
    expect([clamp(-1, 0, 2), clamp(1, 0, 2), clamp(3, 0, 2)]).toEqual([0, 1, 2]);
  });
});

describe("the generator's parts", () => {
  it("reads a curve straight between its points and holds its ends", () => {
    const curve = { rate: 2, values: [1, 3, 2] };
    expect([-1, 0, 0.25, 0.5, 0.75, 1, 9].map((t) => at(curve, t))).toEqual([1, 1, 2, 3, 2.5, 2, 2]);
  });

  it("delays by a part of a sample too", () => {
    const line = new Delay(2.5, 1);
    const out = [1, 0, 0, 0, 0].map((x) => {
      const y = line.read();
      line.push(x);
      return y;
    });
    expect(out).toEqual([0, 0, 0.5, 0.5, 0]);
  });

  it("rings at its pitch, half as loud after the time its decay says", () => {
    const out = new Float32Array(4000);
    ring(out, [[100, 1]], 100, Math.LN2 * 10, 4000);
    expect(out.slice(0, 101).every((x) => x === 0)).toBe(true);
    expect(out[110]).toBeCloseTo(0.5 ** (10 / 400), 5);
    expect(out[510]).toBeCloseTo(0.5 ** (410 / 400), 5);
  });

  it("lets a short push through to high tones and a long one only to low", () => {
    expect(pushAt(0, 1e-3)).toBe(1);
    expect(pushAt(1000, 1e-3)).toBeCloseTo(0.5, 3);
    expect(Math.abs(pushAt(5500, 1e-3))).toBeLessThan(0.01);
    expect(pushAt(5500, 1e-4)).toBeGreaterThan(0.7);
  });

  it("never reaches full scale and ends in silence", () => {
    const x = finish(new Float32Array(1000).fill(50), 10, 1000, 0.1);
    expect(Math.max(...x)).toBeLessThanOrEqual(1);
    expect(x[899]).toBeGreaterThan(0.99);
    expect(x[950]).toBeCloseTo(0.49, 2);
    expect(x[999]).toBe(0);
  });

  it("draws the same numbers for a seed", () => {
    const [a, b, c] = [randomOf(7), randomOf(7), randomOf(8)];
    const first = [a(), a(), a()];
    expect(first).toEqual([b(), b(), b()]);
    expect(first).not.toEqual([c(), c(), c()]);
  });
});
