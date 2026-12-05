import { QUEST_DEFINITIONS, type QuestDefinition, type QuestReward, evaluateQuests, stepObjective } from "@seki/core";
import type { SimContext, System } from "../world/context";
import { adjustReputation, grantEddies, grantItems, grantMemory, grantQuestWeapon, payQuest } from "../world/domain-ops";
import { grantXp } from "../world/progression-ops";

const applyReward = (ctx: SimContext, quest: QuestDefinition | undefined, reward: QuestReward): void => {
  switch (reward.type) {
    case "eddies":
      if (reward.debrief || reward.deductions) payQuest(ctx, quest?.id ?? "", quest?.title ?? "", reward.amount, reward.deductions ?? []);
      else grantEddies(ctx, reward.amount);
      break;
    case "reputation":
      adjustReputation(ctx, reward.faction, reward.delta);
      break;
    case "memory":
      grantMemory(ctx, reward.memoryId);
      break;
    case "items":
      grantItems(ctx, reward.items);
      break;
    case "weapon":
      grantQuestWeapon(ctx, reward.weapon, reward.loaded, reward.ammo, reward.flag);
      break;
  }
};

/**
 * Re-evaluates the quest graph of `definitions` whenever flags changed during the step and pays
 * out step rewards. A side quest taken in a conversation starts here too (ADR-0108): its start
 * flag came in with the `set-flag` command, and its start is reported as a step reached.
 */
export const questSystemOf = (definitions: readonly QuestDefinition[]): System => ({
  name: "quest",
  run(ctx) {
    if (!ctx.state.flagsDirty) return;
    ctx.state.flagsDirty = false;
    const { log, transitions } = evaluateQuests(ctx.state.domain.quests, definitions, ctx.state.domain.flags);
    if (transitions.length === 0) return;
    ctx.state.domain = { ...ctx.state.domain, quests: log };
    for (const t of transitions) {
      const quest = definitions.find((q) => q.id === t.questId);
      for (const r of t.rewards) applyReward(ctx, quest, r);
      if (t.xp > 0) grantXp(ctx, t.xp, "quest");
      if (t.type !== "completed") ctx.bus.emit("QuestAdvanced", { questId: t.questId, stepId: t.step.id, objective: stepObjective(t.step, ctx.state.domain.flags) });
      else ctx.bus.emit("QuestCompleted", { questId: t.questId, title: t.title });
    }
  },
});

/** The game's quests. */
export const questSystem: System = questSystemOf(QUEST_DEFINITIONS);
