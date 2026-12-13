import { describe, expect, it } from "vitest";
import { type DomainState, type GameCommand, type ShopId, createDomainState } from "@seki/core";
import { type DialogueView, NarrativeRuntime, storySource } from "../src";

/**
 * Every shopkeeper starts with a talk; the shop panel is one of its lines (ink `open_shop`) and
 * the goodbye another (ADR-0101, addendum of 13.12). Mori, Oyaji and Fumiko keep the counters.
 */
const KEEPERS: readonly (readonly [knot: string, shop: ShopId, hour: number])[] = [
  ["mori", "clinic", 12],
  ["oyaji", "oyaji", 12],
  ["fumiko", "yatai", 20],
];

const domain = (hour: number, patch: Partial<DomainState> = {}): DomainState => {
  const d = createDomainState();
  return { ...d, quests: { m0_first_contract: { status: "completed" } }, clock: { seconds: hour * 3600 }, ...patch };
};

const setup = (lang: "pl" | "en") => {
  const commands: GameCommand[] = [];
  return { runtime: new NarrativeRuntime(storySource(lang), (c) => commands.push(c)), commands };
};

const pick = (view: DialogueView, tone: "main" | "leave"): number => {
  const choice = [...view.choices].reverse().find((c) => c.tone === tone);
  if (!choice) throw new Error(`no ${tone} choice in ${view.dialogueId}`);
  return choice.index;
};

describe("shopkeepers talk first, the shop is a line (13.12)", () => {
  for (const lang of ["pl", "en"] as const) {
    for (const [knot, shop, hour] of KEEPERS) {
      it(`${knot} (${lang}): the talk opens, its shop line asks for "${shop}", the goodbye asks for nothing`, () => {
        const { runtime, commands } = setup(lang);
        const first = runtime.start(knot, domain(hour));
        expect(first.ended).toBe(false);
        expect(first.shop).toBeUndefined();
        const sent = commands.length;
        const wares = runtime.choose(pick(first, "main"));
        expect(wares).toMatchObject({ ended: true, shop });
        expect(commands).toHaveLength(sent);

        const again = runtime.start(knot, domain(hour));
        const bye = runtime.choose(pick(again, "leave"));
        expect(bye.ended).toBe(true);
        expect(bye.shop).toBeUndefined();
      });
    }
  }

  it("Mori's first words in the game (find_fixer) end at the counter, not in the shop", () => {
    const { runtime } = setup("pl");
    const view = runtime.start("mori", { ...createDomainState(), clock: { seconds: 12 * 3600 } });
    expect(view.lines.map((l) => l.text).join("\n")).toContain("Czeka na ciebie w Neon Koi");
    expect(view.choices.map((c) => c.text)).toEqual(["Pokaż, co masz na półkach.", "Muszę iść."]);
    expect(runtime.choose(0).shop).toBe("clinic");
  });

  it("a hostile street still gets Fumiko's takeaway after her refusal", () => {
    const { runtime } = setup("en");
    const civilians = { reputation: { ...createDomainState().reputation, civilians: -50 } };
    const view = runtime.start("fumiko", domain(20, civilians));
    expect(view.lines.map((l) => l.text).join("\n")).toContain("Eat somewhere else");
    expect(view.choices.map((c) => c.text)).toEqual(["Takeaway, then.", "I'm going."]);
    expect(runtime.choose(0).shop).toBe("yatai");
  });
});
