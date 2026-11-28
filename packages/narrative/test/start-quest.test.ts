import { describe, expect, it, vi } from "vitest";
import type * as Core from "@seki/core";
import { type GameCommand, type Locale, createDomainState, questStartFlag } from "@seki/core";
import { NarrativeRuntime, STORY_SOURCES } from "../src";

/**
 * ink's `start_quest(id)` (ADR-0108): a conversation takes a side quest by raising its start
 * flag through `set-flag`, which the simulation's quest graph starts it by. A fixture quest: the
 * game has no side quest yet.
 */
vi.mock("@seki/core", async (importOriginal) => {
  const core = await importOriginal<typeof Core>();
  const side: Core.QuestDefinition = {
    id: "sq_fixture",
    title: "quest.sq_fixture.title",
    main: false,
    steps: [{ id: "ask", objective: "quest.sq_fixture.ask", completeWhen: { type: "flag", flag: "sq_asked" }, rewards: [] }],
  };
  return { ...core, QUEST_DEFINITIONS: [...core.QUEST_DEFINITIONS, side] };
});

/** The fixture's knots, put after the game's story in each language (which declares `start_quest`). */
const FIXTURE = `
=== sq_fixture_offer ===
SEKI: Need a hand?
* [Take it]
  ~ start_quest("sq_fixture")
  {has_flag("quest_start:sq_fixture"): SEKI: Taken.}
  -> END
* [Leave it] -> END

=== sq_fixture_main ===
~ start_quest("m0_first_contract")
-> END

=== sq_fixture_unknown ===
~ start_quest("sq_nowhere")
-> END
`;

const setup = (locale: Locale = "en") => {
  const commands: GameCommand[] = [];
  const runtime = new NarrativeRuntime({ pl: STORY_SOURCES.pl + FIXTURE, en: (STORY_SOURCES.en ?? "") + FIXTURE }, (c) => commands.push(c), { locale });
  return { runtime, commands };
};

describe("start_quest (ADR-0108)", () => {
  it("raises the side quest's start flag, seen by has_flag in the same conversation, in either language", () => {
    for (const locale of ["en", "pl"] as const) {
      const { runtime, commands } = setup(locale);
      runtime.start("sq_fixture_offer", createDomainState());
      const view = runtime.choose(0);
      expect(commands, locale).toEqual([{ type: "set-flag", flag: questStartFlag("sq_fixture") }]);
      expect(view.lines.map((l) => l.text)).toContain("Taken.");
      expect(view.ended).toBe(true);
    }
  });

  it("sends nothing when the offer is turned down", () => {
    const { runtime, commands } = setup();
    runtime.start("sq_fixture_offer", createDomainState());
    runtime.choose(1);
    expect(commands).toEqual([]);
  });

  it("refuses a main quest and an unknown one", () => {
    for (const knot of ["sq_fixture_main", "sq_fixture_unknown"]) {
      const { runtime, commands } = setup();
      expect(() => runtime.start(knot, createDomainState()), knot).toThrow(/no side quest/);
      expect(commands).toEqual([]);
    }
  });
});
