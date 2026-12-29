import { describe, expect, it } from "vitest";
import { type DomainState, createDomainState } from "@seki/core";
import { NarrativeRuntime, STORY_SOURCES } from "../src";

/**
 * Mori's wake-up talk at the start of the game: to pull Seki out of the wreck he had to modify her,
 * and that is why she has the quickhack panel (user's request, 16.12).
 */
const runtime = (locale: "pl" | "en") => new NarrativeRuntime(STORY_SOURCES, () => undefined, { locale });

const atStep = (stepIndex: number): DomainState => ({
  ...createDomainState(),
  quests: { m0_first_contract: { status: "active", stepIndex } },
});

const moriSays = (locale: "pl" | "en", domain: DomainState) =>
  runtime(locale)
    .start("mori", domain)
    .lines.map((l) => l.text)
    .join("\n");

describe("Mori explains the quickhack panel on waking", () => {
  it.each([
    ["pl", "musiałem porobić ci kilka modyfikacji", "masz panel quickhacków"],
    ["en", "I had to make a few modifications", "you've got a quickhack panel now"],
  ] as const)("in %s, on the chair before the first meeting", (locale, mods, panel) => {
    const said = moriSays(locale, atStep(0));
    expect(said).toContain(mods);
    expect(said).toContain(panel);
    // After the cable, before he sends her to Kaito.
    expect(said.indexOf(mods)).toBeLessThan(said.indexOf(panel));
    expect(said.indexOf(panel)).toBeLessThan(said.indexOf(locale === "pl" ? "Czeka na ciebie w Neon Koi" : "He's waiting for you"));
  });

  it("says it only once, not in the small talk later", () => {
    expect(moriSays("pl", atStep(1))).not.toContain("panel quickhacków");
  });

  it.each([
    ["pl", "Mów do tej strony. Po drugiej słyszę już tylko to, co przepuści maszyna."],
    ["en", "Talk to this side. On the other I only hear what the machine lets through."],
  ] as const)("in %s, tells her once which of his ears is his own (ADR-0132 E7)", (locale, line) => {
    expect(moriSays(locale, atStep(0)).split(line)).toHaveLength(2);
    expect(moriSays(locale, atStep(1))).not.toContain(line);
  });
});
