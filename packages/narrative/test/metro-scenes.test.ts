import { describe, expect, it } from "vitest";
import { type Locale, METRO_BENCH_PLACES, METRO_SEATED_ACTIVITIES, METRO_STANDING_PLACES, METRO_STATION_IDS, type MetroArchetype, type MetroStationId, createDomainState, readSeconds } from "@seki/core";
import { INK_EN, INK_PL, METRO_SCENES, NarrativeRuntime, SPEAKERS, STORY_SOURCES, metroStopKnot } from "../src";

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
/** The speaker codes of a knot's lines in an ink source (`PASAZER: …`). */
const speakersOf = (source: string, knot: string): string[] => {
  const body = source.split(/^===\s*/m).find((part) => part.startsWith(`${knot} `) || part.startsWith(`${knot}=`)) ?? "";
  return [...body.matchAll(/^([A-Z]+):/gm)].map((m) => m[1] ?? "");
};
/** The car's voices that are no one in it. */
const VOICES = ["GLOSNIK", "REKLAMA"];
const MEN: readonly MetroArchetype[] = ["docker", "ganger", "corpo", "busker", "preacher", "commuter"];
const WOMEN: readonly MetroArchetype[] = ["mother", "granny", "student", "night_worker"];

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

  it("has at least thirty scenes (ADR-0117 §7)", () => {
    expect(METRO_SCENES.length).toBeGreaterThanOrEqual(30);
  });

  it.each(LOCALES)("casts every speaker of a scene and lets every speaking role speak, in %s (ADR-0117 §6)", (locale) => {
    const source = locale === "pl" ? INK_PL.metro : (INK_EN.metro ?? "");
    for (const rule of METRO_SCENES) {
      const said = new Set(speakersOf(source, rule.knot).filter((code) => !VOICES.includes(code)));
      const cast = (rule.cast ?? []).flatMap((r) => (r.speaker === undefined ? [] : [r.speaker]));
      expect([...said].sort(), rule.knot).toEqual([...new Set(cast)].sort());
      for (const code of cast) expect(SPEAKERS[code], `${rule.knot}: ${code}`).toHaveProperty("key");
    }
  });

  it("casts a man on the train as a man and a woman as a woman, and never more people than the car has places", () => {
    for (const rule of METRO_SCENES) {
      const cast = rule.cast ?? [];
      for (const r of cast) {
        if (r.speaker === "PASAZER") expect(MEN, `${rule.knot}: ${r.archetype}`).toContain(r.archetype);
        if (r.speaker === "PASAZERKA") expect(WOMEN, `${rule.knot}: ${r.archetype}`).toContain(r.archetype);
      }
      expect(cast.filter((r) => METRO_SEATED_ACTIVITIES.includes(r.activity)).length, rule.knot).toBeLessThanOrEqual(METRO_BENCH_PLACES.length);
      expect(cast.filter((r) => !METRO_SEATED_ACTIVITIES.includes(r.activity)).length, rule.knot).toBeLessThanOrEqual(METRO_STANDING_PLACES.length);
    }
  });

  it.each(LOCALES)("fits every scene and the longest call of a destination into its shortest ride, in %s", (locale) => {
    const call = Math.max(...METRO_STATION_IDS.map((id) => seconds(play(metroStopKnot(id), locale).lines)));
    const over = METRO_SCENES.map((r) => ({ knot: r.knot, need: call + seconds(play(r.knot, locale).lines), ride: r.minRide })).filter((s) => s.need > s.ride + 1e-9);
    expect(over).toEqual([]);
  });
});
