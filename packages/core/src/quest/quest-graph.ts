import type { FactionId } from "../reputation/reputation";
import type { MemoryId } from "../character/memories";
import type { StackableId, WeaponId } from "../items/types";
import { contractPayout } from "../economy/wallet";
import { type Flags, hasFlag } from "../state/flags";

/**
 * A step's condition over the flags (ADR-0108: a Specification and its Composite): a flag, every
 * one of `of` (`all`), or any one of them (`any`), so that a step can end in several ways.
 */
export type QuestCondition =
  | { readonly type: "flag"; readonly flag: string }
  | { readonly type: "all"; readonly of: readonly QuestCondition[] }
  | { readonly type: "any"; readonly of: readonly QuestCondition[] };

/** Stackable items a reward puts in the bag, as far as they fit (as a street scene's reward, ADR-0034). */
export interface RewardItem {
  readonly item: StackableId;
  readonly qty: number;
}

/**
 * What the giver keeps back from a step's pay (ADR-0108, the first pistol): a catalog key of the
 * line on the card and the amount, kept only while `when` holds as the step ends.
 */
export interface PayDeduction {
  readonly label: string;
  readonly amount: number;
  readonly when?: QuestCondition;
}

/**
 * A step's reward. With `when` it is paid only if that condition holds as the step ends: a step
 * that ends in several ways (`any`) pays each way its own (ADR-0108, "Wierni hologramu").
 * - `eddies`: the rate (scaled by the fixers' standing, as a contract's), less its `deductions`;
 *   `debrief` shows the pay on the summary card, as a contract's.
 * - `weapon`: a piece handed over with `loaded` rounds in and `ammo` rounds for the pouch, into
 *   its empty slot (`grantWeapon`); `flag` goes up when the piece is handed over, not when the
 *   player owned one of the model already.
 */
export type QuestReward = (
  | { readonly type: "eddies"; readonly amount: number; readonly deductions?: readonly PayDeduction[]; readonly debrief?: true }
  | { readonly type: "weapon"; readonly weapon: WeaponId; readonly loaded: number; readonly ammo: number; readonly flag?: string }
  | { readonly type: "reputation"; readonly faction: FactionId; readonly delta: number }
  | { readonly type: "memory"; readonly memoryId: MemoryId }
  | { readonly type: "items"; readonly items: readonly RewardItem[] }
) & { readonly when?: QuestCondition };

/**
 * Who the step sends the player to, by the character's key in the content (`fixer`, `ume`).
 * The map marks that character, or where it should be at the hour when it is not in the world.
 */
export interface QuestTarget {
  readonly actor: string;
}

/** Another wording of a step's objective while `when` holds (the first match wins). */
export interface ObjectiveVariant {
  readonly when: QuestCondition;
  readonly objective: string;
  /** Someone else to find in that situation; the step's own target otherwise. */
  readonly target?: QuestTarget;
}

export interface QuestStep {
  readonly id: string;
  /** Catalog key of the objective (`quest.<quest>.<step>`, ADR-0056), as are the variants'. */
  readonly objective: string;
  /** How the objective reads in another situation, e.g. after a different ending of the act before. */
  readonly variants?: readonly ObjectiveVariant[];
  /** Whom to find; absent when the step marks its targets itself (a tagged ganger, a contract). */
  readonly target?: QuestTarget;
  readonly completeWhen: QuestCondition;
  readonly rewards: readonly QuestReward[];
  /** Experience for completing the step (ADR-0059); none when absent. */
  readonly xp?: number;
}

export interface QuestDefinition {
  readonly id: string;
  /** Catalog key of the title (`quest.<quest>.title`, ADR-0056). */
  readonly title: string;
  /**
   * Of the main thread (one quest after another), or a side quest (ADR-0108): a side quest without
   * `startsAfter` starts once a conversation raises its `questStartFlag` (ink `start_quest`).
   */
  readonly main: boolean;
  /** Id of the quest whose completion starts this one. Without it the quest is started explicitly. */
  readonly startsAfter?: string;
  readonly steps: readonly QuestStep[];
  /** Experience for finishing the whole quest, on top of its last step's (ADR-0059). */
  readonly xp?: number;
}

export type QuestProgress =
  | { readonly status: "active"; readonly stepIndex: number }
  | { readonly status: "completed" };

export type QuestLog = Readonly<Record<string, QuestProgress>>;

/** `xp`: experience the transition earned (the step done and, on completion, the quest). */
export type QuestTransition =
  | { readonly type: "started" | "advanced"; readonly questId: string; readonly step: QuestStep; readonly rewards: readonly QuestReward[]; readonly xp: number }
  | { readonly type: "completed"; readonly questId: string; readonly title: string; readonly rewards: readonly QuestReward[]; readonly xp: number };

/**
 * Domain facts that only count for the quest step active when they happen ("buy an implant
 * now", not "have bought one at some point"). The sim raises one flag per active step.
 */
export type ProgressEvent = "contract_completed" | "cyberware_installed";

export const progressFlag = (event: ProgressEvent, stepId: string): string => `${event}@${stepId}`;

export const evaluateCondition = (cond: QuestCondition, flags: Flags): boolean => {
  switch (cond.type) {
    case "flag":
      return hasFlag(flags, cond.flag);
    case "all":
      return cond.of.every((c) => evaluateCondition(c, flags));
    case "any":
      return cond.of.some((c) => evaluateCondition(c, flags));
  }
};

/** The flag a conversation raises to start the side quest `questId` (ink `start_quest`, ADR-0108). */
export const questStartFlag = (questId: string): string => `quest_start:${questId}`;

/** A side quest the player takes in a conversation: not of the main thread, nobody's follow-up. */
export const startedByTalk = (quest: QuestDefinition): boolean => !quest.main && quest.startsAfter === undefined;

/** The objective of `step` as the player should read it now: its catalog key. */
export const stepObjective = (step: QuestStep, flags: Flags): string =>
  step.variants?.find((v) => evaluateCondition(v.when, flags))?.objective ?? step.objective;

/** Whom `step` sends the player to now, by the same variant as its objective. */
export const stepTarget = (step: QuestStep, flags: Flags): QuestTarget | undefined =>
  step.variants?.find((v) => evaluateCondition(v.when, flags))?.target ?? step.target;

/** The rewards of `step` the way it ended pays: those without a condition and those whose `when` holds. */
export const paidRewards = (step: QuestStep, flags: Flags): readonly QuestReward[] => {
  const paid = step.rewards.filter((r) => !r.when || evaluateCondition(r.when, flags));
  return paid.length === step.rewards.length ? step.rewards : paid;
};

export const startQuest = (log: QuestLog, quest: QuestDefinition): QuestLog =>
  log[quest.id] ? log : { ...log, [quest.id]: { status: "active", stepIndex: 0 } };

/**
 * Advances every active quest as far as the current flags allow. A single call can
 * complete several steps in order; steps are never skipped and "completed" is terminal.
 * Completing a quest starts its follow-ups (`startsAfter`); a follow-up listed later in
 * `definitions` is evaluated in the same call. A side quest taken in a conversation
 * (`startedByTalk`) starts once its `questStartFlag` is up; its first step may complete at once.
 */
export const evaluateQuests = (
  log: QuestLog,
  definitions: readonly QuestDefinition[],
  flags: Flags,
): { log: QuestLog; transitions: QuestTransition[] } => {
  const transitions: QuestTransition[] = [];
  const next: Record<string, QuestProgress> = { ...log };
  for (const quest of definitions) {
    const opening = quest.steps[0];
    if (!next[quest.id] && opening && startedByTalk(quest) && hasFlag(flags, questStartFlag(quest.id))) {
      next[quest.id] = { status: "active", stepIndex: 0 };
      transitions.push({ type: "started", questId: quest.id, step: opening, rewards: [], xp: 0 });
    }
    let progress = next[quest.id];
    while (progress?.status === "active") {
      const step = quest.steps[progress.stepIndex];
      if (!step || !evaluateCondition(step.completeWhen, flags)) break;
      const nextIndex = progress.stepIndex + 1;
      const nextStep = quest.steps[nextIndex];
      if (nextStep) {
        progress = { status: "active", stepIndex: nextIndex };
        transitions.push({ type: "advanced", questId: quest.id, step: nextStep, rewards: paidRewards(step, flags), xp: step.xp ?? 0 });
      } else {
        progress = { status: "completed" };
        transitions.push({ type: "completed", questId: quest.id, title: quest.title, rewards: paidRewards(step, flags), xp: (step.xp ?? 0) + (quest.xp ?? 0) });
        for (const follow of definitions) {
          const first = follow.steps[0];
          if (follow.startsAfter !== quest.id || next[follow.id] || !first) continue;
          next[follow.id] = { status: "active", stepIndex: 0 };
          transitions.push({ type: "started", questId: follow.id, step: first, rewards: [], xp: 0 });
        }
      }
      next[quest.id] = progress;
    }
  }
  return { log: next, transitions };
};

/** Experience a quest log has earned so far: every step done and every quest finished. */
export const questLogXp = (log: QuestLog, definitions: readonly QuestDefinition[]): number => {
  let xp = 0;
  for (const quest of definitions) {
    const progress = log[quest.id];
    if (!progress) continue;
    const done = progress.status === "completed" ? quest.steps.length : progress.stepIndex;
    for (const step of quest.steps.slice(0, done)) xp += step.xp ?? 0;
    if (progress.status === "completed") xp += quest.xp ?? 0;
  }
  return xp;
};

export const currentStep = (log: QuestLog, quest: QuestDefinition): QuestStep | null => {
  const progress = log[quest.id];
  return progress?.status === "active" ? (quest.steps[progress.stepIndex] ?? null) : null;
};

/** The current step of the active main quest, if any. Main quests run one after another. */
export const activeMainStep = (
  log: QuestLog,
  definitions: readonly QuestDefinition[],
): { readonly quest: QuestDefinition; readonly step: QuestStep } | null => {
  for (const quest of definitions) {
    const step = quest.main ? currentStep(log, quest) : null;
    if (step) return { quest, step };
  }
  return null;
};

/** A step's pay as the card shows it: the rate after the fixers' standing, the lines kept back and what is paid. */
export interface QuestPay {
  readonly rate: number;
  readonly deductions: readonly { readonly label: string; readonly amount: number }[];
  readonly paid: number;
}

/** The pay of an `eddies` reward: the rate scaled by the fixers' standing, less the deductions whose `when` holds (never below 0). */
export const questPay = (amount: number, deductions: readonly PayDeduction[], fixerReputation: number, flags: Flags): QuestPay => {
  const rate = contractPayout(amount, fixerReputation);
  const kept = deductions.filter((d) => !d.when || evaluateCondition(d.when, flags)).map((d) => ({ label: d.label, amount: d.amount }));
  return { rate, deductions: kept, paid: Math.max(0, rate - kept.reduce((sum, d) => sum + d.amount, 0)) };
};
