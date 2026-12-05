import { describe, expect, it } from "vitest";
import { type DomainState, type Locale, METRO_SCENE_MEMORY, METRO_STATION_IDS, type MetroSceneRule, type MetroStationId, type WeatherId, WEATHER_IDS, createDomainState, killedFlag, M0_TARGET_TAG, metroRideSeconds, metroRoute, readSeconds } from "@seki/core";
import { METRO_SCENES, STORY_SOURCES } from "@seki/narrative";
import type { Simulation } from "@seki/sim";
import { MetroScenes } from "../src/controllers/metro-scenes";
import { METRO_STATION_NAMES } from "../src/metro";
import { createKnotLines } from "../src/phone";
import type { TimedLine } from "../src/presenters/metro-ride-lines";

/** The metro car's scene generator (ADR-0117) without a renderer: calls, rules, seed and memory. */

const PAIRS: readonly (readonly [MetroStationId, MetroStationId])[] = METRO_STATION_IDS.flatMap((a) => METRO_STATION_IDS.filter((b) => b !== a).map((b) => [a, b] as const));
const SPEAKER: Readonly<Record<Locale, string>> = { en: "Loudspeaker", pl: "Głośnik" };
const lines = { en: createKnotLines(STORY_SOURCES, () => "en"), pl: createKnotLines(STORY_SOURCES, () => "pl") };

interface Setup {
  readonly hour?: number;
  readonly flags?: readonly string[];
  readonly weather?: WeatherId;
  readonly locale?: Locale;
  readonly seed?: number;
  readonly rules?: readonly MetroSceneRule[];
}

const generator = (o: Setup = {}) => {
  const domain: DomainState = { ...createDomainState(), clock: { seconds: (o.hour ?? 13) * 3600 }, flags: o.flags ?? [] };
  const sim = { domain, tick: 0, seed: o.seed ?? 7 } as unknown as Simulation & { tick: number };
  const scenes = new MetroScenes({ lines: lines[o.locale ?? "en"], sim: () => sim, weather: () => o.weather ?? "clear", rules: o.rules });
  /** The next ride, a minute of ticks after the last. */
  const ride = (from: MetroStationId, to: MetroStationId) => {
    sim.tick += 3600;
    return scenes.script(from, to, metroRideSeconds(from, to));
  };
  return { ride, scenes, sim };
};

/** The knots the generator picks over every pair of stations and a few rounds. */
const picks = (o: Setup, rounds = 6): string[] => {
  const { ride } = generator(o);
  const out: string[] = [];
  for (let r = 0; r < rounds; r++) for (const [a, b] of PAIRS) out.push(ride(a, b).knot ?? "");
  return out;
};

const shown = (l: readonly TimedLine[], i: number, seconds: number): number => (l[i + 1]?.at ?? seconds) - (l[i]?.at ?? 0);

describe("metro calls (ADR-0117 §4)", () => {
  it("names the same stations as the simulation", () => {
    expect(METRO_STATION_NAMES).toEqual({ shinsekai: "Plac Litewski", kanal: "Brama Krakowska", targ: "Plac Zamkowy", doki: "Nabrzeże Bystrzycy" });
  });

  it.each(["en", "pl"] as const)("calls only the ride's own stops, in the ride's order, the destination last, every pair both ways, in %s", (locale) => {
    for (const hour of [2, 13]) {
      const { ride } = generator({ locale, hour, flags: [killedFlag(M0_TARGET_TAG)], weather: "rain" });
      for (let round = 0; round < 3; round++) {
        for (const [from, to] of PAIRS) {
          const route = metroRoute(from, to);
          const called = ride(from, to)
            .lines.filter((l) => l.speaker === SPEAKER[locale])
            .flatMap((l) => METRO_STATION_IDS.filter((id) => l.text.includes(METRO_STATION_NAMES[id])));
          expect(called.every((id) => route.includes(id)), `${from}>${to}: ${called.join(",")}`).toBe(true);
          expect(called[called.length - 1], `${from}>${to}`).toBe(to);
          expect(called).toEqual(route.filter((id) => called.includes(id)));
        }
      }
    }
  });
});

describe("metro scene rules", () => {
  it("keeps the rumour of the girl from the wreck until she has taken out the Hebi courier", () => {
    expect(picks({})).not.toContain("metro_ride_9");
    expect(picks({ flags: [killedFlag(M0_TARGET_TAG)] })).toContain("metro_ride_9");
  });

  it("plays the last train only late at night", () => {
    for (const hour of [7, 13, 18, 21]) expect(picks({ hour }), `${hour}:00`).not.toContain("metro_ride_10");
    expect(picks({ hour: 0 })).toContain("metro_ride_10");
  });

  it("plays the rain forecast only in the rain", () => {
    expect(picks({ weather: "clear" })).not.toContain("metro_ride_7");
    expect(picks({ weather: "rain" })).toContain("metro_ride_7");
  });

  it("plays every scene under some ride", () => {
    const all = new Set([...picks({ hour: 0, flags: [killedFlag(M0_TARGET_TAG)], weather: "rain" }), ...picks({}), ...picks({ seed: 3 })]);
    expect(METRO_SCENES.map((r) => r.knot).filter((k) => !all.has(k))).toEqual([]);
  });
});

describe("metro scene choice", () => {
  it("gives the same scenes for the same seed, other ones for another", () => {
    expect(picks({ seed: 11 })).toEqual(picks({ seed: 11 }));
    expect(picks({ seed: 11 })).not.toEqual(picks({ seed: 12 }));
  });

  // Every pair both ways has more scenes than the memory at any hour and sky with no flag set, so
  // a ride in a row never brings back one of the last (the shortest rides had one or two, PR #1411).
  it.each(["en", "pl"] as const)("does not bring a scene back within the memory, rides in a row on every pair both ways, any hour and sky, in %s", (locale) => {
    for (const hour of [0, 6, 13, 19]) {
      for (const weather of WEATHER_IDS) {
        for (const [from, to] of PAIRS) {
          const { ride } = generator({ locale, hour, weather });
          const seen = Array.from({ length: METRO_SCENE_MEMORY + 3 }, () => ride(from, to).knot);
          for (let i = 0; i < seen.length; i++) {
            const at = `${from}>${to} ${hour}:00 ${weather} ride ${i}: ${seen.join(",")}`;
            expect(seen[i], at).not.toBeNull();
            expect(seen.slice(Math.max(0, i - METRO_SCENE_MEMORY), i), at).not.toContain(seen[i]);
          }
        }
      }
    }
  });

  it("forgets the last scenes when told (a new game or a load): the same rides give the same scenes as a fresh generator", () => {
    const fresh = generator();
    const used = generator();
    for (let i = 0; i < 3; i++) used.ride("kanal", "targ");
    used.scenes.forget();
    used.sim.tick = 0;
    const rides = (g: ReturnType<typeof generator>) => Array.from({ length: 6 }, () => g.ride("kanal", "targ").knot);
    expect(rides(used)).toEqual(rides(fresh));
  });

  it.each(["en", "pl"] as const)("plays the whole scene on every ride, every pair, the calls on the way giving way first, in %s", (locale) => {
    for (const setup of [{ locale }, { locale, hour: 0, flags: [killedFlag(M0_TARGET_TAG)], weather: "rain" as const }]) {
      const { ride } = generator(setup);
      for (let round = 0; round < 4; round++) {
        for (const [from, to] of PAIRS) {
          const script = ride(from, to);
          const scene = (lines[locale](script.knot ?? "", createDomainState()) ?? []).map((l) => l.text);
          const texts = script.lines.map((l) => l.text);
          const start = texts.indexOf(scene[0] ?? "");
          expect(texts.slice(start, start + scene.length), `${from}>${to} ${script.knot}`).toEqual(scene);
        }
      }
    }
  });

  it.each(["en", "pl"] as const)("calls the first stop on the way before the scene when it fits, in %s", (locale) => {
    // The cat on the tracks from Plac Litewski to Nabrzeże: Brama Krakowska fits before it, Plac Zamkowy does not after it.
    const { ride } = generator({ locale, rules: METRO_SCENES.filter((r) => r.knot === "metro_ride_8") });
    const script = ride("shinsekai", "doki");
    const scene = (lines[locale]("metro_ride_8", createDomainState()) ?? []).map((l) => l.text);
    const texts = script.lines.map((l) => l.text);
    expect(texts[0]).toContain(METRO_STATION_NAMES.kanal);
    expect(texts.slice(1, 1 + scene.length)).toEqual(scene);
    expect(texts.slice(1 + scene.length).map((t) => METRO_STATION_IDS.filter((id) => t.includes(METRO_STATION_NAMES[id])))).toEqual([["doki"]]);
  });

  it.each(["en", "pl"] as const)("shows every line long enough to read and ends with the arrival, every pair, in %s", (locale) => {
    const { ride } = generator({ locale, hour: 0, flags: [killedFlag(M0_TARGET_TAG)], weather: "rain" });
    for (let round = 0; round < 4; round++) {
      for (const [from, to] of PAIRS) {
        const seconds = metroRideSeconds(from, to);
        const script = ride(from, to);
        expect(script.knot, `${from}>${to}`).not.toBeNull();
        const l = script.lines;
        expect(l[0]?.at).toBe(0);
        for (let i = 0; i < l.length; i++) expect(shown(l, i, seconds) + 1e-9, `${from}>${to} ${l[i]?.text}`).toBeGreaterThanOrEqual(readSeconds(l[i]?.text ?? ""));
        expect(l[l.length - 1]!.at).toBeLessThan(seconds);
      }
    }
  });
});
