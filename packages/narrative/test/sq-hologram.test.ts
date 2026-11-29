import { describe, expect, it } from "vitest";
import { type DomainState, FAITHFUL, type GameCommand, type Locale, METRO_PASS_FLAG, SQ_FAITHFUL_HOLOGRAM, createDomainState, questStartFlag } from "@seki/core";
import { type DialogueView, NarrativeRuntime, STORY_SOURCES } from "../src";

/**
 * "Wierni hologramu" in ink (ADR-0108): the same flow and the same commands in both languages.
 * Setsuko takes the job (`start_quest`), Hideo shows the order and later takes the permit or the
 * projector only after dark, Kurosawa makes Kagami's offer (also in act II's passage), Nao decides
 * by the projector. The conversations branch by `has_flag`, as `quest_step` is the main thread's.
 */

const LOCALES: readonly Locale[] = ["en", "pl"];

const setup = (locale: Locale) => {
  const commands: GameCommand[] = [];
  const runtime = new NarrativeRuntime(STORY_SOURCES, (c) => commands.push(c), { locale });
  return { runtime, commands };
};

const at = (hour: number, flags: readonly string[] = [], patch: Partial<DomainState> = {}): DomainState => {
  const d = createDomainState();
  return { ...d, character: { ...d.character, alias: "Seki" }, quests: { m0_first_contract: { status: "completed" } }, clock: { seconds: hour * 3600 }, flags: [...flags], ...patch };
};

const flagsOf = (commands: readonly GameCommand[]) => commands.flatMap((c) => (c.type === "set-flag" ? [c.flag] : []));
const mainChoice = (v: DialogueView) => v.choices.findIndex((c) => c.tone === "main");
const STARTED = [questStartFlag(SQ_FAITHFUL_HOLOGRAM)];

describe("Wierni hologramu in ink (ADR-0108)", () => {
  it.each(LOCALES)("Setsuko asks for help and the job starts in her talk (%s)", (locale) => {
    const { runtime, commands } = setup(locale);
    const open = runtime.start("setsuko", at(22));
    expect(open.lines[0]?.speaker).toBe("speaker.setsuko");
    expect(open.choices.map((c) => c.tone)).toEqual(["optional", "main", "leave"]);
    const ask = runtime.choose(1);
    expect(ask.choices.map((c) => c.tone)).toEqual(["main", "leave"]);
    const done = runtime.choose(0);
    expect(done.ended).toBe(true);
    expect(flagsOf(commands)).toEqual([questStartFlag(SQ_FAITHFUL_HOLOGRAM)]);
    // Turned down, nothing starts, and she asks again next time.
    const again = setup(locale);
    again.runtime.start("setsuko", at(22));
    again.runtime.choose(1);
    expect(again.runtime.choose(1).ended).toBe(true);
    expect(again.commands).toEqual([]);
    expect(again.runtime.start("setsuko", at(22)).choices.map((c) => c.tone)).toContain("main");
  });

  it.each(LOCALES)("Hideo shows the order only after dark, once (%s)", (locale) => {
    // By day he stands by the bus stop on Zamkowa, some 24 m from Kurosawa's place: the order's flag
    // brings Kurosawa there, so it is given only where Hideo stands after dark, far out of his sight.
    const day = setup(locale);
    const asked = day.runtime.choose(mainChoice(day.runtime.start("hideo", at(12, STARTED))));
    expect(flagsOf(day.commands)).toEqual([]);
    expect(mainChoice(asked)).toBeGreaterThanOrEqual(0);
    const { runtime, commands } = setup(locale);
    const talk = runtime.start("hideo", at(22, STARTED));
    const i = mainChoice(talk);
    expect(i).toBeGreaterThanOrEqual(0);
    const after = runtime.choose(i);
    expect(flagsOf(commands)).toEqual([FAITHFUL.warrant]);
    // Back in his talk, the order's question gone.
    expect(mainChoice(after)).toBe(-1);
    expect(mainChoice(setup(locale).runtime.start("hideo", at(22)))).toBe(-1);
  });

  it.each(LOCALES)("Kurosawa on the Castle's courtyard makes the offer while act III is at the chapel (G-1009, %s)", (locale) => {
    for (const stepIndex of [1, 2]) {
      const { runtime, commands } = setup(locale);
      runtime.start("kurosawa_castle", at(22, [...STARTED, FAITHFUL.warrant], { quests: { m3_zrodlo: { status: "active", stepIndex } } }));
      expect(flagsOf(commands), `step ${stepIndex}`).toEqual([FAITHFUL.offer]);
    }
  });

  it.each(LOCALES)("Kurosawa makes Kagami's offer on Zamkowa and in act II's passage (%s)", (locale) => {
    const zamkowa = setup(locale);
    const pitch = zamkowa.runtime.start("faithful_kurosawa", at(22, [...STARTED, FAITHFUL.warrant]));
    expect(pitch.ended).toBe(true);
    expect(pitch.lines.every((l) => l.speaker === "Kurosawa")).toBe(true);
    expect(flagsOf(zamkowa.commands)).toEqual([FAITHFUL.offer]);
    expect(setup(locale).runtime.start("faithful_kurosawa", at(22, [...STARTED, FAITHFUL.warrant, FAITHFUL.offer])).lines).toHaveLength(1);
    // In act II's deal: an optional question, then back to the deal's choices.
    const passage = setup(locale);
    const deal = passage.runtime.start("kurosawa", at(22, [...STARTED, FAITHFUL.warrant, "kagami_job"], { quests: { m3_lustro: { status: "active", stepIndex: 3 } } }));
    const ask = deal.choices.findIndex((c, k) => c.tone === "optional" && k === 0);
    expect(ask).toBe(0);
    const back = passage.runtime.choose(ask);
    expect(flagsOf(passage.commands)).toEqual([FAITHFUL.offer]);
    expect(back.choices.filter((c) => c.tone === "main").length).toBeGreaterThanOrEqual(2);
  });

  it.each(LOCALES)("Nao offers the three ways by the projector once Kagami made its offer (%s)", (locale) => {
    const before = setup(locale).runtime.start("nao", at(22, [...STARTED, FAITHFUL.warrant]));
    expect(before.choices).toEqual([]);
    const flags = [...STARTED, FAITHFUL.warrant, FAITHFUL.offer];
    for (const [index, flag] of [[1, FAITHFUL.planKeep], [2, FAITHFUL.sold], [3, FAITHFUL.planHand]] as const) {
      const { runtime, commands } = setup(locale);
      const choice = runtime.start("nao", at(22, flags));
      expect(choice.choices.map((c) => c.tone)).toEqual(["optional", "main", "main", "main", "leave"]);
      expect(runtime.choose(index).ended).toBe(true);
      expect(flagsOf(commands), flag).toEqual([flag]);
    }
  });

  it.each(LOCALES)("Hideo takes the permit only after dark, forged or paid for (%s)", (locale) => {
    const flags = [...STARTED, FAITHFUL.warrant, FAITHFUL.offer, FAITHFUL.planKeep];
    const day = setup(locale);
    const refused = day.runtime.choose(mainChoice(day.runtime.start("hideo", at(12, flags))));
    expect(refused.ended).toBe(false);
    expect(day.commands).toEqual([]);
    // Without Setsuko's envelope only Nao's forgery (G-1010).
    const bare = setup(locale);
    expect(bare.runtime.choose(mainChoice(bare.runtime.start("hideo", at(23, flags)))).choices.map((c) => c.tone)).toEqual(["hack", "leave"]);
    for (const [k, way] of [[0, FAITHFUL.forged], [1, FAITHFUL.bribed]] as const) {
      for (const hour of [23, 3]) {
        const { runtime, commands } = setup(locale);
        const permit = runtime.choose(mainChoice(runtime.start("hideo", at(hour, [...flags, FAITHFUL.envelope]))));
        expect(permit.choices.map((c) => c.tone)).toEqual(["hack", "persuade", "leave"]);
        runtime.choose(k);
        expect(flagsOf(commands), `${way} ${hour}`).toEqual([way, FAITHFUL.kept]);
      }
    }
  });

  it.each(LOCALES)("Setsuko gives the collection's envelope once the plan is to keep the hologram (%s)", (locale) => {
    const { runtime, commands } = setup(locale);
    runtime.start("setsuko", at(22, [...STARTED, FAITHFUL.warrant, FAITHFUL.offer, FAITHFUL.planKeep]));
    expect(flagsOf(commands)).toEqual([FAITHFUL.envelope]);
    const earlier = setup(locale);
    earlier.runtime.start("setsuko", at(22, [...STARTED, FAITHFUL.warrant, FAITHFUL.offer]));
    expect(flagsOf(earlier.commands)).toEqual([]);
  });

  it.each(LOCALES)("Hideo takes the projector after dark and gives the metro pass (%s)", (locale) => {
    const flags = [...STARTED, FAITHFUL.warrant, FAITHFUL.offer, FAITHFUL.planHand];
    const day = setup(locale);
    day.runtime.choose(mainChoice(day.runtime.start("hideo", at(15, flags))));
    expect(day.commands).toEqual([]);
    const { runtime, commands } = setup(locale);
    const after = runtime.choose(mainChoice(runtime.start("hideo", at(22, flags))));
    expect(flagsOf(commands)).toEqual([FAITHFUL.surrendered, METRO_PASS_FLAG]);
    expect(mainChoice(after)).toBe(-1);
  });

  it.each(LOCALES)("every ending reads in Setsuko's, Nao's and the vigil's words (%s)", (locale) => {
    const done = [...STARTED, FAITHFUL.warrant, FAITHFUL.offer];
    const lines = (knot: string, flags: string[], hour = 22) => setup(locale).runtime.start(knot, at(hour, flags)).lines.map((l) => l.text);
    const kept = [...done, FAITHFUL.planKeep, FAITHFUL.kept, FAITHFUL.forged];
    const sold = [...done, FAITHFUL.sold];
    const gone = [...done, FAITHFUL.planHand, FAITHFUL.surrendered];
    expect(lines("setsuko", kept)).not.toEqual(lines("setsuko", sold));
    expect(lines("nao", kept)).not.toEqual(lines("nao", sold));
    expect(lines("nao", sold)).not.toEqual(lines("nao", gone));
    expect(lines("faithful_vigil", kept, 23)).not.toEqual(lines("faithful_vigil", kept, 12));
    for (const flags of [kept, sold, gone]) expect(setup(locale).runtime.start("nao", at(22, flags)).ended).toBe(true);
  });

  it("speaks English by default and Polish when asked, with the same choices' tones", () => {
    const en = setup("en").runtime.start("setsuko", at(22));
    const pl = setup("pl").runtime.start("setsuko", at(22));
    expect(en.choices.map((c) => c.tone)).toEqual(pl.choices.map((c) => c.tone));
    expect(en.choices[0]?.text).toBe("What church?");
    expect(pl.choices[0]?.text).toBe("Jaki kościół?");
  });
});
