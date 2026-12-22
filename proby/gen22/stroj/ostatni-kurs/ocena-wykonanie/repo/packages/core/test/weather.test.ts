import { describe, expect, it } from "vitest";
import { WEATHER_IDS, type WeatherId, hourOf, typicalWeather, weatherAt, weatherIdOf } from "../src";

/**
 * The weather of Lublin 2077 (ADR-0112): the climate the user chose on 29.11 ("Lublin's", rain of
 * any kind some 25-30% of the time), sensible changes, and a pure function of the seed and the clock.
 */

const STEP = 600;
const DAYS = 60;
const SEEDS = [1, 7, 42, 1234];

/** The states every ten game minutes over `DAYS` days for `seed`. */
const run = (seed: number): WeatherId[] => {
  const out: WeatherId[] = [];
  for (let s = 0; s < DAYS * 86_400; s += STEP) out.push(weatherAt(seed, { seconds: s }).id);
  return out;
};

const share = (ids: readonly WeatherId[], which: readonly WeatherId[]): number => ids.filter((id) => which.includes(id)).length / ids.length;

/** Each state's share of the time, a band round the ADR's climate. */
const BANDS: Readonly<Record<WeatherId, readonly [number, number]>> = {
  clear: [0.2, 0.31],
  overcast: [0.17, 0.3],
  drizzle: [0.05, 0.12],
  rain: [0.11, 0.2],
  storm: [0.025, 0.07],
  fog: [0.07, 0.14],
  smog: [0.07, 0.17],
};

describe("the weather of Lublin (ADR-0112)", () => {
  const runs = SEEDS.map(run);

  it("rains, of any kind, some 25-30% of the time, and every state has its share", () => {
    for (const ids of runs) {
      expect(share(ids, ["drizzle", "rain", "storm"])).toBeGreaterThan(0.25);
      expect(share(ids, ["drizzle", "rain", "storm"])).toBeLessThan(0.32);
      for (const id of WEATHER_IDS) {
        const [lo, hi] = BANDS[id];
        expect(share(ids, [id]), id).toBeGreaterThan(lo);
        expect(share(ids, [id]), id).toBeLessThan(hi);
      }
    }
  });

  it("changes sensibly: no downpour out of a clear sky, a storm only out of rain, spells of an hour and more", () => {
    for (const ids of runs) {
      let spells = 0;
      for (let i = 1; i < ids.length; i++) {
        const [a, b] = [ids[i - 1]!, ids[i]!];
        if (a === b) continue;
        spells++;
        expect(a === "clear" && (b === "rain" || b === "storm"), `${a} to ${b}`).toBe(false);
        if (b === "storm") expect(a).toBe("rain");
      }
      // Sixty days of ten-minute samples: on average a state holds over an hour.
      expect(ids.length / Math.max(1, spells)).toBeGreaterThan(6);
    }
  });

  it("lays fog only in the small hours and the morning", () => {
    for (let s = 0; s < DAYS * 86_400; s += STEP) {
      const w = weatherAt(SEEDS[0]!, { seconds: s });
      if (w.id === "fog") expect(hourOf({ seconds: s })).toBeGreaterThanOrEqual(3);
      if (w.id === "fog") expect(hourOf({ seconds: s })).toBeLessThan(11);
    }
  });

  it("wets the streets in the rain and dries them for an hour and more after it", () => {
    let seen = 0;
    for (let s = STEP; s < DAYS * 86_400 && seen < 10; s += STEP) {
      const was = weatherAt(SEEDS[1]!, { seconds: s - STEP });
      const now = weatherAt(SEEDS[1]!, { seconds: s });
      if (was.rain > 0.3) expect(was.wetness).toBeGreaterThan(0.7);
      if (was.rain > 0 && now.rain === 0) {
        seen++;
        const later = weatherAt(SEEDS[1]!, { seconds: s + 3_600 });
        if (later.rain === 0) {
          expect(later.wetness).toBeGreaterThan(0);
          expect(later.wetness).toBeLessThan(now.wetness);
        }
      }
    }
    expect(seen).toBe(10);
  });

  it("eases every channel, a game minute at a time: the renderer follows them without a jump", () => {
    const channels = ["cloud", "rain", "fog", "smog", "wetness"] as const;
    for (const seed of SEEDS.slice(0, 2)) {
      let was = weatherAt(seed, { seconds: 0 });
      let worst = 0;
      for (let s = 60; s < 30 * 86_400; s += 60) {
        const now = weatherAt(seed, { seconds: s });
        for (const c of channels) worst = Math.max(worst, Math.abs(now[c] - was[c]));
        was = now;
      }
      expect(worst, `seed ${seed}`).toBeLessThan(0.1);
    }
  });

  it("is a pure function of the seed and the clock: the same sky again, another for another seed", () => {
    const at = { seconds: 12 * 86_400 + 7_777 };
    expect(weatherAt(5, at)).toEqual(weatherAt(5, at));
    expect(run(5).slice(0, 500)).toEqual(run(5).slice(0, 500));
    expect(runs[0]!.slice(0, 2000)).not.toEqual(runs[1]!.slice(0, 2000));
  });

  it("holds a typical sky of each state for the debug page, one the run's own curves give (G-1042)", () => {
    const seen = new Map<WeatherId, { lo: number[]; hi: number[] }>();
    for (const seed of SEEDS) for (let s = 0; s < DAYS * 86_400; s += STEP) {
      const w = weatherAt(seed, { seconds: s });
      const v = [w.cloud, w.rain, w.fog, w.smog, w.wetness];
      const e = seen.get(w.id) ?? { lo: [...v], hi: [...v] };
      v.forEach((x, i) => ((e.lo[i] = Math.min(e.lo[i]!, x)), (e.hi[i] = Math.max(e.hi[i]!, x))));
      seen.set(w.id, e);
    }
    for (const id of WEATHER_IDS) {
      const t = typicalWeather(id);
      const e = seen.get(id)!;
      expect(t.id).toBe(id);
      [t.cloud, t.rain, t.fog, t.smog, t.wetness].forEach((x, i) => {
        expect(x, `${id} channel ${i}`).toBeGreaterThanOrEqual(e.lo[i]!);
        expect(x, `${id} channel ${i}`).toBeLessThanOrEqual(e.hi[i]!);
      });
      expect(weatherIdOf(id)).toBe(id);
    }
    expect(weatherIdOf("snow")).toBeNull();
    expect(weatherIdOf(null)).toBeNull();
  });
});
