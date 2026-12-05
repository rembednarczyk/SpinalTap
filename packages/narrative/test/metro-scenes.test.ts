import { describe, expect, it } from "vitest";
import { type Locale, METRO_STATION_IDS, type MetroStationId, createDomainState, readSeconds } from "@seki/core";
import { INK_EN, INK_PL, METRO_SCENES, NarrativeRuntime, STORY_SOURCES, metroStopKnot } from "../src";

/** The metro car's scenes and calls (ADR-0117): every rule plays in both languages and fits its ride. */

/** Lublin's names of the stations (ADR-0042), as the simulation has them; the app's test checks they agree. */
const NAMES: Readonly<Record<MetroStationId, string>> = { shinsekai: "Plac Litewski", kanal: "Brama Krakowska", targ: "Plac Zamkowy", doki: "Nabrzeże Bystrzycy" };
const LOCALES: readonly Locale[] = ["en", "pl"];
const SPEAKER = "speaker.glosnik";

const runtime = new NarrativeRuntime(STORY_SOURCES, () => {});
const fresh = runtime.saveState();
const play = (knot: string, locale: Locale) => {
  runtime.setLanguage(locale);
  runtime.loadState(fresh);
  return runtime.start(knot, createDomainState());
};
const seconds = (lines: readonly { text: string }[]): number => lines.reduce((s, l) => s + readSeconds(l.text), 0);
const knotsOf = (source: string): string[] => [...source.matchAll(/^===\s*(\w+)\s*===/gm)].map((m) => m[1] ?? "");

describe("metro calls", () => {
  it.each(LOCALES)("calls each station by its own name only, in %s", (locale) => {
    for (const id of METRO_STATION_IDS) {
      const view = play(metroStopKnot(id), locale);
      expect(view.choices).toEqual([]);
      expect(view.lines.map((l) => l.speaker)).toEqual([SPEAKER]);
      const text = view.lines[0]?.text ?? "";
      expect(text).toContain(NAMES[id]);
      for (const other of METRO_STATION_IDS) if (other !== id) expect(text, id).not.toContain(NAMES[other]);
    }
  });
});

describe("metro scenes", () => {
  it("has a rule for every scene of the file and a scene for every rule, once each", () => {
    const rules = METRO_SCENES.map((r) => r.knot);
    expect(new Set(rules).size).toBe(rules.length);
    for (const source of [INK_PL.metro, INK_EN.metro ?? ""]) expect(knotsOf(source).filter((k) => k.startsWith("metro_ride_")).sort()).toEqual([...rules].sort());
  });

  it.each(LOCALES)("plays every scene without choices, in %s, with no station named by the speaker", (locale) => {
    for (const { knot } of METRO_SCENES) {
      const view = play(knot, locale);
      expect(view.choices, knot).toEqual([]);
      expect(view.lines.length, knot).toBeGreaterThanOrEqual(1);
      expect(view.lines.length, knot).toBeLessThanOrEqual(4);
      for (const line of view.lines.filter((l) => l.speaker === SPEAKER)) for (const name of Object.values(NAMES)) expect(line.text, knot).not.toContain(name);
    }
  });

  it.each(LOCALES)("fits every scene and the longest call of a destination into its shortest ride, in %s", (locale) => {
    const call = Math.max(...METRO_STATION_IDS.map((id) => seconds(play(metroStopKnot(id), locale).lines)));
    const over = METRO_SCENES.map((r) => ({ knot: r.knot, need: call + seconds(play(r.knot, locale).lines), ride: r.minRide })).filter((s) => s.need > s.ride + 1e-9);
    expect(over).toEqual([]);
  });
});
