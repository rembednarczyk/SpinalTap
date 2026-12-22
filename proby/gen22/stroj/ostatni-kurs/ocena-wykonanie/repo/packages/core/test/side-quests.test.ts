import { describe, expect, it } from "vitest";
import {
  QUEST_DEFINITIONS,
  QUEST_FIRST_CONTRACT,
  type QuestDefinition,
  activeMainStep,
  evaluateCondition,
  evaluateQuests,
  paidRewards,
  questStartFlag,
  SQ_FAITHFUL_HOLOGRAM,
  startQuest,
  startedByTalk,
} from "../src";

/**
 * Side quests (ADR-0108): taken in a conversation (ink `start_quest` raises `questStartFlag`), a
 * step that ends in any of several ways (`any`), a reward of items. A fixture, not game content.
 */
const SIDE: QuestDefinition = {
  id: "sq_fixture",
  title: "quest.sq_fixture.title",
  main: false,
  steps: [
    { id: "ask", objective: "quest.sq_fixture.ask", target: { actor: "ume" }, completeWhen: { type: "flag", flag: "sq_asked" }, rewards: [] },
    {
      id: "settle",
      objective: "quest.sq_fixture.settle",
      completeWhen: { type: "any", of: [{ type: "flag", flag: "sq_paid" }, { type: "all", of: [{ type: "flag", flag: "sq_fought" }, { type: "flag", flag: "sq_won" }] }] },
      rewards: [{ type: "items", items: [{ item: "bandage", qty: 2 }] }],
      xp: 50,
    },
  ],
};
const DEFS = [...QUEST_DEFINITIONS, SIDE];

describe("side quests (ADR-0108)", () => {
  it("are taken in a conversation: not main, nobody's follow-up", () => {
    expect(startedByTalk(SIDE)).toBe(true);
    expect(startedByTalk(QUEST_FIRST_CONTRACT)).toBe(false);
    expect(startedByTalk({ ...SIDE, startsAfter: QUEST_FIRST_CONTRACT.id })).toBe(false);
    // The game's side jobs, after the main thread, which starts by itself.
    expect(QUEST_DEFINITIONS.filter(startedByTalk).map((q) => q.id)).toEqual([SQ_FAITHFUL_HOLOGRAM]);
    expect(QUEST_DEFINITIONS.filter((q) => q.main).every((q) => !startedByTalk(q))).toBe(true);
  });

  it("start once the conversation raises the start flag, and only then", () => {
    expect(evaluateQuests({}, DEFS, ["sq_asked"]).transitions).toEqual([]);
    const r = evaluateQuests({}, DEFS, [questStartFlag(SIDE.id)]);
    expect(r.log[SIDE.id]).toEqual({ status: "active", stepIndex: 0 });
    expect(r.transitions).toEqual([{ type: "started", questId: SIDE.id, step: SIDE.steps[0], rewards: [], xp: 0 }]);
    // Started once: the flag stays up, the quest goes on from where it is.
    expect(evaluateQuests(r.log, DEFS, [questStartFlag(SIDE.id)]).transitions).toEqual([]);
  });

  it("never start a main quest by the flag", () => {
    const r = evaluateQuests({}, DEFS, [questStartFlag(QUEST_FIRST_CONTRACT.id)]);
    expect(r.log[QUEST_FIRST_CONTRACT.id]).toBeUndefined();
  });

  it("move on in the same evaluation when the first step is already done", () => {
    const r = evaluateQuests({}, DEFS, [questStartFlag(SIDE.id), "sq_asked"]);
    expect(r.transitions.map((t) => t.type)).toEqual(["started", "advanced"]);
    expect(r.log[SIDE.id]).toEqual({ status: "active", stepIndex: 1 });
  });

  it("end a step by any one of its ways, with the step's reward of items", () => {
    const log = { [SIDE.id]: { status: "active", stepIndex: 1 } } as const;
    for (const way of [["sq_paid"], ["sq_fought", "sq_won"]]) {
      const r = evaluateQuests(log, DEFS, way);
      expect(r.log[SIDE.id], way.join("+")).toEqual({ status: "completed" });
      expect(r.transitions).toEqual([{ type: "completed", questId: SIDE.id, title: SIDE.title, rewards: [{ type: "items", items: [{ item: "bandage", qty: 2 }] }], xp: 50 }]);
    }
    expect(evaluateQuests(log, DEFS, ["sq_fought"]).transitions).toEqual([]);
  });

  it("pay each way of a step its own rewards: the unconditional ones always, the others by their when", () => {
    const step = {
      id: "settle",
      objective: "quest.sq_fixture.settle",
      completeWhen: { type: "any", of: [{ type: "flag", flag: "sq_paid" }, { type: "flag", flag: "sq_fought" }] },
      rewards: [
        { type: "eddies", amount: 100 },
        { type: "reputation", faction: "civilians", delta: 5, when: { type: "flag", flag: "sq_paid" } },
        { type: "reputation", faction: "hebi", delta: -5, when: { type: "flag", flag: "sq_fought" } },
      ],
    } as const satisfies QuestDefinition["steps"][number];
    const quest: QuestDefinition = { ...SIDE, id: "sq_ways", steps: [step] };
    const log = { [quest.id]: { status: "active", stepIndex: 0 } } as const;
    const paid = (flags: string[]) => evaluateQuests(log, [quest], flags).transitions.flatMap((t) => t.rewards);
    expect(paid(["sq_paid"])).toEqual([step.rewards[0], step.rewards[1]]);
    expect(paid(["sq_fought"])).toEqual([step.rewards[0], step.rewards[2]]);
    expect(paidRewards(step, ["sq_paid", "sq_fought"])).toBe(step.rewards);
  });

  it("leave the main thread's step as it is", () => {
    const log = evaluateQuests(startQuest({}, QUEST_FIRST_CONTRACT), DEFS, [questStartFlag(SIDE.id)]).log;
    expect(activeMainStep(log, DEFS)?.quest.id).toBe(QUEST_FIRST_CONTRACT.id);
  });
});

describe("the any condition", () => {
  it("holds when one of its parts does, never when empty", () => {
    const any = { type: "any" as const, of: [{ type: "flag" as const, flag: "a" }, { type: "flag" as const, flag: "b" }] };
    expect(evaluateCondition(any, [])).toBe(false);
    expect(evaluateCondition(any, ["b"])).toBe(true);
    expect(evaluateCondition({ type: "any", of: [] }, ["a"])).toBe(false);
    expect(evaluateCondition({ type: "all", of: [any, { type: "flag", flag: "c" }] }, ["a", "c"])).toBe(true);
  });
});
