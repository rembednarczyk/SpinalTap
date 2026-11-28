import {
  type Contract,
  type ContractKind,
  type DomainState,
  type Locale,
  QUEST_DEFINITIONS,
  type QuestDefinition,
  type QuestStep,
  activeMainStep,
  contractGiver,
  contractKind,
  contractObjective,
  contractSecondsLeft,
  currentStep,
  hasFlag,
  stepObjective,
  textRef,
} from "@seki/core";
import { SIM_HZ } from "@seki/sim";
import { translate, translateText } from "@seki/ui";

/** Main steps that are about fixer work: while a contract runs, the HUD shows the contract itself. */
const CONTRACT_STEPS: ReadonlySet<string> = new Set(["echo_contract"]);
/**
 * Jobs the HUD shows over any main step (G-905): W-3's route, charges, fuse and 06:00 deadline are
 * what the player plays by, and the bonus line under the objective is the job's.
 */
const LEADING_KINDS: ReadonlySet<ContractKind> = new Set(["sabotage"]);

/** The running contract takes the main thread's place on the HUD while it is on `stepId`. */
const contractLeads = (contract: Contract, stepId: string): boolean => CONTRACT_STEPS.has(stepId) || LEADING_KINDS.has(contractKind(contract));

/** "Contract 3 · Hana": the number and who gave it, in `locale`. */
export const contractTitle = (c: Contract, locale: Locale): string => translate(locale, "contract.title", { n: c.id.slice(1), giver: contractGiver(c).name });

/** Journal id of the running contract, as the journal lists it. */
export const contractEntryId = (c: Contract): string => `contract-${c.id}`;

type ObjectiveView = { title: string | null; objective: string | null };

/** The entry the player pinned in the journal, while it is still running; null otherwise. */
const pinnedView = (domain: DomainState, locale: Locale, contractView: ObjectiveView | null): { id: string; view: ObjectiveView } | null => {
  const id = domain.preferences.trackedQuest;
  if (!id) return null;
  const contract = domain.contracts.active;
  if (contract && id === contractEntryId(contract) && contractView) return { id, view: contractView };
  const quest = QUEST_DEFINITIONS.find((q) => q.id === id);
  const progress = domain.quests[id];
  const step = quest && progress?.status === "active" ? quest.steps[progress.stepIndex] : undefined;
  return quest && step ? { id, view: { title: translateText(locale, quest.title), objective: translateText(locale, stepObjective(step, domain.flags)) } } : null;
};

/**
 * The first side quest that runs (ADR-0108). The HUD falls back on it only with no main step and
 * no contract: a side quest takes the main thread's place only when the player pins it.
 */
const activeSideStep = (domain: DomainState): { readonly quest: QuestDefinition; readonly step: QuestStep } | null => {
  for (const quest of QUEST_DEFINITIONS) {
    const step = quest.main ? null : currentStep(domain.quests, quest);
    if (step) return { quest, step };
  }
  return null;
};

/**
 * Journal id of the entry the HUD shows: the one the player pinned while it runs, else the main
 * thread's quest (unless the running contract leads), else the running contract, else a side
 * quest that runs. Null before the story starts.
 */
export const shownEntryId = (domain: DomainState): string | null => {
  const contract = domain.contracts.active;
  const pinned = pinnedView(domain, "en", contract ? { title: null, objective: null } : null);
  if (pinned) return pinned.id;
  const main = activeMainStep(domain.quests, QUEST_DEFINITIONS);
  if (main && !(contract && contractLeads(contract, main.step.id))) return main.quest.id;
  return contract ? contractEntryId(contract) : (activeSideStep(domain)?.quest.id ?? null);
};

/** Who else has work once the main thread is quiet: Hana and Genzō, once met. */
const freeHand = (domain: DomainState) => {
  const hana = hasFlag(domain.flags, "met_hana") ? textRef("objective.free.hana") : null;
  const genzo = hasFlag(domain.flags, "met_genzo") ? textRef("objective.free.genzo") : null;
  const givers = hana && genzo ? textRef("objective.free.both", { a: hana, b: genzo }) : (hana ?? genzo);
  return givers ? textRef("objective.free.more", { givers }) : textRef("objective.free.kaito");
};

/**
 * Title and objective for the HUD in `locale`: the journal entry the player pinned, else the main
 * thread (or the contract it is about, or W-3), else the running contract, else a side quest. With `tick` a running delivery
 * shows its clock; the save label leaves it out.
 */
export const describeObjective = (domain: DomainState, locale: Locale, tick: number | null = null): ObjectiveView => {
  const contract = domain.contracts.active;
  const left = contract && tick !== null ? contractSecondsLeft(contract, tick, SIM_HZ) : null;
  const contractView = contract ? { title: contractTitle(contract, locale), objective: translateText(locale, contractObjective(contract, left)) } : null;
  const pinned = pinnedView(domain, locale, contractView);
  if (pinned) return pinned.view;
  const main = activeMainStep(domain.quests, QUEST_DEFINITIONS);
  if (main) {
    if (contract && contractView && contractLeads(contract, main.step.id)) return contractView;
    return { title: translateText(locale, main.quest.title), objective: translateText(locale, stepObjective(main.step, domain.flags)) };
  }
  const side = contractView ? null : activeSideStep(domain);
  if (side) return { title: translateText(locale, side.quest.title), objective: translateText(locale, stepObjective(side.step, domain.flags)) };
  const started = QUEST_DEFINITIONS.some((q) => q.main && domain.quests[q.id]);
  if (!started) return { title: null, objective: null };
  return contractView ?? { title: translate(locale, "objective.free.title"), objective: translateText(locale, freeHand(domain)) };
};

export const saveLabel = (date: Date): string =>
  date.toLocaleString("pl-PL", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
