import { describe, expect, it } from "vitest";
import { brightness, burst, heard, loudness, octaves, peak, repetition } from "../src/miary";
import { CEILING, blind, joined, level, piece, together } from "../src/pary";
import { residue } from "../src/reszta";

const RATE = 48_000;
const tone = (f: number, seconds: number, size = 1): Float32Array => Float32Array.from({ length: seconds * RATE }, (_, i) => size * Math.sin((2 * Math.PI * f * i) / RATE));

describe("what the tool measures", () => {
  it("reads a sine's loudness as ITU-R BS.1770 has it, with silence around it or not", () => {
    // 997 Hz at 0 dBFS in one channel: -3.01 LUFS.
    expect(loudness(tone(997, 3, 0.1), RATE)).toBeCloseTo(-23.01, 1);
    expect(heard(tone(997, 20, 0.1), RATE)).toBeCloseTo(-23.1, 0);
    // Under the gate at -70 LUFS only its level is lost, not the sound.
    expect(heard(tone(997, 3, 1e-5), RATE)).toBeCloseTo(heard(tone(997, 3, 0.1), RATE) - 80, 3);
  });

  it("reads brightness, octaves, peak and burst", () => {
    expect(brightness(tone(2000, 1), RATE)).toBeCloseTo(2000, -2);
    expect(octaves(tone(1000, 1), RATE).indexOf(0)).toBe(4);
    expect(peak(tone(1000, 1, 0.5))).toBeCloseTo(0.5, 3);
    expect(burst(tone(1000, 1, 0.5), RATE)).toBeCloseTo(-9.03, 1);
  });

  it("finds what a sound repeats at, its lowest tone missing too", () => {
    const x = tone(160, 2).map((v, i) => v + Math.sin((2 * Math.PI * 240 * i) / RATE) + Math.sin((2 * Math.PI * 320 * i) / RATE));
    expect(Math.abs(repetition(x, RATE, 20, 500) / 80 - 1)).toBeLessThan(0.002);
  });
});

describe("the listening files", () => {
  const pair = (what: string, f: number) => ({ what, old: [`${what}-stary`, tone(f, 0.5, 0.9)] as const, made: [`${what}-nowy`, tone(3 * f, 1, 0.02)] as const });

  it("brings sounds to one loudness under the ceiling", () => {
    const made = level([tone(300, 0.3, 0.9), tone(2000, 2, 0.001)], RATE);
    expect(Math.abs(heard(made[0]!, RATE) - heard(made[1]!, RATE))).toBeLessThan(0.01);
    expect(Math.max(...made.map(peak))).toBeLessThanOrEqual(CEILING + 1e-6);
    const [quiet, loud] = together([tone(300, 0.3, 0.1), tone(300, 0.3, 0.4)]);
    expect(peak(loud!) / peak(quiet!)).toBeCloseTo(4, 3);
    expect(peak(loud!)).toBeCloseTo(CEILING, 3);
  });

  it("joins with silence and cuts without a click", () => {
    const x = joined([tone(300, 0.1), tone(300, 0.2)], RATE, 0.5);
    expect(x.length).toBe(1.3 * RATE);
    expect(peak(x.slice(0.1 * RATE, 0.6 * RATE))).toBe(0);
    const cut = piece(new Float32Array(RATE).fill(1), 0.2, 0.5, RATE);
    expect([cut.length, cut[0], cut[cut.length - 1], cut[7000]]).toEqual([0.3 * RATE, 0, 0, 1]);
  });

  it("hides which is which the same way each time, with one pair of the same sound twice", () => {
    const pairs = ["a", "b", "c", "d", "e", "f"].map((w, i) => pair(w, 200 + 50 * i));
    const drawn = blind(pairs, 5, RATE);
    expect(drawn.map(({ file, a, b }) => [file, a, b])).toEqual(blind(pairs, 5, RATE).map(({ file, a, b }) => [file, a, b]));
    expect(drawn).toHaveLength(7);
    const control = drawn.filter((p) => p.a === p.b);
    expect(control.map((p) => p.what)).toEqual(["kontrolna"]);
    expect(control[0]!.sounds[0]).toEqual(control[0]!.sounds[1]);
    const oldFirst = drawn.filter((p) => p.a.endsWith("stary") && p.b.endsWith("nowy")).length;
    expect(oldFirst).toBeGreaterThan(0);
    expect(oldFirst).toBeLessThan(6);
    // The key names the sound that is there: an old one here lasts half as long as a new one.
    for (const p of drawn) expect([p.sounds[0].length, p.sounds[1].length]).toEqual([p.a, p.b].map((n) => (n.endsWith("stary") ? 0.5 : 1) * RATE));
    for (const p of drawn) expect(Math.abs(heard(p.sounds[0], RATE) - heard(p.sounds[1], RATE))).toBeLessThan(0.5);
  });

  it("takes the tone out of a recording and leaves its crack", () => {
    const x = tone(1000, 1, 0.3);
    x[24_000] = 1;
    const left = residue(x);
    expect(left.length).toBe(x.length);
    expect(burst(left.slice(4800, 20_000), RATE)).toBeLessThan(burst(x.slice(4800, 20_000), RATE) - 25);
    expect(left[24_000]).toBeGreaterThan(0.6);
  });
});
