import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { KOZIOL_SPEC } from "../../../packages/core/src/world/vehicle-spec";
import { hitCue } from "../../../packages/app/src/presenters/car-audio";
import { engineToday, loopRate } from "../src/dzis";
import { STEPS, drive } from "../src/jazda";
import { peak, repetition } from "../src/miary";
import { ROOT } from "../src/nagrania";
import { TODAY, fromOnset, withResidue } from "../src/proba";
import { hashOf } from "../src/przegladarka";
import { ENERGIES, RATE, SOUNDS, bytesOf, make } from "../src/zestaw";

const GEN = "packages/engine/src/audio/gen";
const sources = (dir: string): string[] => readdirSync(join(ROOT, dir), { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && /\.tsx?$/.test(f.name)).map((f) => join(f.parentPath, f.name));
const codeOf = (file: string): string => readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");

describe("stage 1 of the generator leaves the game as it is (ADR-0146)", () => {
  it("is imported by no source of the game", () => {
    const game = readdirSync(join(ROOT, "packages")).flatMap((p) => sources(`packages/${p}/src`)).filter((f) => !f.startsWith(join(ROOT, GEN)));
    expect(game.length).toBeGreaterThan(500);
    expect(game.filter((f) => /["'](?:[^"']*\/)?gen(?:\/[^"']*)?["']/.test(codeOf(f)))).toEqual([]);
  });

  it("stands on no browser, no Babylon and nothing that differs between engines", () => {
    const files = sources(GEN);
    expect(files.length).toBeGreaterThan(7);
    for (const f of files) {
      const code = codeOf(f);
      expect(code.match(/\bMath\.(?!floor|sqrt|min|max|abs|imul)\w+|\bDate\b|performance|AudioContext|\*\*/g) ?? [], f).toEqual([]);
      for (const [, from] of code.matchAll(/from "([^"]+)"/g)) expect(from, f).toMatch(/^\.\/\w+$/);
    }
  });
});

describe("the trial's sounds", () => {
  const revs = { rate: 1, seconds: 0.5, rpm: [3000, 3600], torque: [300, 300] };

  it("are the same samples each time, whatever makes them (Node and Chromium: `pnpm dzwieki proba`)", () => {
    const hashes = Object.fromEntries(["zderzenie-5kJ-budowa", "zderzenie-20kJ-tony", "silnik-budowa", "silnik-v8", "wentylator-maly", "wentylator-duzy", "dron-maly", "dron-duzy"].map((n) => [n, hashOf(make(n, revs)).slice(0, 16)]));
    expect(hashes).toMatchInlineSnapshot(`
      {
        "dron-duzy": "33e5776d0e253574",
        "dron-maly": "ae0be0f38c9df85e",
        "silnik-budowa": "3634562f088d8f09",
        "silnik-v8": "e2e0d248b6f41e95",
        "wentylator-duzy": "4c3055100f8aa236",
        "wentylator-maly": "3c5b27e10d5a06b3",
        "zderzenie-20kJ-tony": "91ec9ad34dbe3c3c",
        "zderzenie-5kJ-budowa": "26eb5fcb3ed3e0b1",
      }
    `);
  });

  it("name nothing they cannot make, and hand their bytes over whole", () => {
    expect(new Set(SOUNDS).size).toBe(16);
    expect(() => make("silnik-v12", revs)).toThrow("silnik-v12");
    const x = Float32Array.from({ length: 20_000 }, (_, i) => i / 7);
    expect(Buffer.from(bytesOf(x), "base64").equals(Buffer.from(x.buffer))).toBe(true);
    // A part of a longer buffer is hashed and handed over as itself.
    expect(hashOf(x.subarray(5))).toBe(hashOf(x.slice(5)));
    expect(hashOf(x.subarray(5))).not.toBe(hashOf(x.slice(0, -5)));
    expect(bytesOf(x.subarray(5))).toBe(bytesOf(x.slice(5)));
  });

  it("stand beside the recording the game plays for that energy", () => {
    for (const e of ENERGIES) expect(TODAY[e].replace(/-\d+$/, "")).toBe(hitCue(e * 1000));
  });

  it("start a recording just before its hit, without a click, and lay its residue under the tones", () => {
    const x = new Float32Array(RATE);
    for (let i = 20_000; i < 20_500; i++) x[i] = i % 2 ? 0.5 : -0.5;
    x.fill(0.01, 0, 20_000);
    const from = fromOnset(x);
    expect(from.length).toBe(RATE - 20_000 + 192);
    expect([from[0], from[192]]).toEqual([0, -0.5]);
    const tones = new Float32Array(RATE / 2).fill(0.1);
    const sum = withResidue(tones, x);
    expect(sum.length).toBe(from.length);
    expect(peak(sum.slice(0, 1000))).toBeGreaterThan(0.11);
    expect(sum[23_000]).toBeCloseTo(0.1, 3);
  });
});

describe("the drive every engine plays", () => {
  const d = drive();
  const at = (t: number): number => Math.round(t * STEPS);

  it("idles, pulls through three gears, is held back by the engine and slows down", () => {
    expect(d.rpm.length).toBe(20 * STEPS);
    expect(d.rpm.slice(0, at(2.4)).every((n) => n === KOZIOL_SPEC.engine.idle)).toBe(true);
    expect(new Set(d.gear.slice(0, at(9.3)))).toEqual(new Set([1, 2, 3]));
    expect(Math.max(...d.rpm)).toBeLessThanOrEqual(KOZIOL_SPEC.engine.limiter);
    expect(d.torque[at(8)]).toBeGreaterThan(350);
    expect(d.torque[at(12)]).toBeLessThan(-20);
    expect(d.speed.at(-1)).toBeLessThan(d.speed[at(14)]!);
  });

  it("drops the revs at the change into second as the gears say, the flywheel a moment later", () => {
    const up = d.gear.indexOf(2);
    const { ratios } = KOZIOL_SPEC.gearbox;
    expect(d.rpm[up]! / d.rpm[up - 1]!).toBeCloseTo(ratios[1]! / ratios[0]!, 2);
    expect(d.smooth[up]).toBeGreaterThan(d.rpm[up]! + 1500);
    expect(Math.abs(d.smooth[up + STEPS / 4]! - d.rpm[up + STEPS / 4]!)).toBeLessThan(60);
  });

  it("is played by today's loop from 0.7 to 2.2 and, over the whole range, as many times faster as the engine", () => {
    const { idle, limiter } = KOZIOL_SPEC.engine;
    expect([loopRate("dzis", idle), loopRate("dzis", limiter)]).toEqual([0.7, 2.2]);
    expect(loopRate("pelny-zakres", limiter) / loopRate("pelny-zakres", idle)).toBeCloseTo(8, 9);
    const loop = Float32Array.from({ length: RATE }, (_, i) => Math.sin((2 * Math.PI * 200 * i) / RATE));
    const still = { ...d, rpm: Array<number>(STEPS * 2).fill(limiter), throttle: Array<number>(STEPS * 2).fill(1), speed: d.speed };
    for (const [kind, f] of [["dzis", 440], ["pelny-zakres", 1120]] as const) {
      const x = engineToday(loop, still, kind, RATE);
      expect(Math.abs(repetition(x.slice(RATE / 2), RATE, 100, 2000) / f - 1)).toBeLessThan(0.002);
      // Full level under a low-pass wide open, as `engineVoice` sets it.
      expect(peak(x.slice(RATE))).toBeCloseTo(1, 1);
    }
  });
});
