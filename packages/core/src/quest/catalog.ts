import { MAIN_QUESTS } from "./definitions";
import type { QuestDefinition } from "./quest-graph";
import { SIDE_QUESTS } from "./side-quests";

/** Every quest of the game: the main thread in order, then the side jobs (ADR-0108). */
export const QUEST_DEFINITIONS: readonly QuestDefinition[] = [...MAIN_QUESTS, ...SIDE_QUESTS];

export const findQuest = (id: string): QuestDefinition | undefined => QUEST_DEFINITIONS.find((q) => q.id === id);
