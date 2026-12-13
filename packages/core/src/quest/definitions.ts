import type { CharacterState } from "../character/character";
import { type Flags, downFlag, hasFlag, killedFlag } from "../state/flags";
import {
  ACT_ONE_ENDING_FLAG,
  ACT_THREE_ENDING_FLAG,
  ACT_THREE_EPILOGUE,
  ACT_THREE_OPENING,
  ACT_TWO_ENDING_FLAG,
  ACT_TWO_OPENING,
  endingFlag,
  pendingRecall,
  recallDialogueId,
  recalledFlag,
  seenFlag,
} from "../story/story";
import { type QuestCondition, type QuestDefinition, type QuestLog, progressFlag } from "./quest-graph";

export const M0_TARGET_TAG = "hebi_courier";
/** The courier's key: knocked out (`down:courier`) he is as neutralized as killed (decision of 13.12). */
export const M0_TARGET_KEY = "courier";

/** Raised when Kaito hands over the Unity-9 with the first job (not for a save that had it from the old start). */
export const KAITO_PISTOL_FLAG = "kaito_pistol";

/** What Kaito keeps back from the first job's pay for the pistol ("It goes on your tab"): his price, under the catalog's 400. */
export const KAITO_PISTOL_PRICE = 300;

export const QUEST_FIRST_CONTRACT: QuestDefinition = {
  id: "m0_first_contract",
  xp: 600,
  title: "quest.m0_first_contract.title",
  main: true,
  steps: [
    {
      id: "find_fixer",
      xp: 100,
      objective: "quest.m0_first_contract.find_fixer",
      target: { actor: "fixer" },
      completeWhen: { type: "flag", flag: "met_fixer" },
      // The first weapon comes with the first job (decision of 5.12), loaded, with a box of rounds.
      rewards: [{ type: "weapon", weapon: "unity9", loaded: 12, ammo: 48, flag: KAITO_PISTOL_FLAG }],
    },
    {
      id: "eliminate_courier",
      xp: 300,
      objective: "quest.m0_first_contract.eliminate_courier",
      // Killed or knocked out (decision of 13.12): either takes him out of the job.
      completeWhen: { type: "any", of: [{ type: "flag", flag: killedFlag(M0_TARGET_TAG) }, { type: "flag", flag: downFlag(M0_TARGET_KEY) }] },
      rewards: [{ type: "memory", memoryId: "combat_reflex" }],
    },
    {
      id: "report_back",
      xp: 250,
      objective: "quest.m0_first_contract.report_back",
      target: { actor: "fixer" },
      completeWhen: { type: "flag", flag: "reported_back" },
      rewards: [
        {
          type: "eddies",
          amount: 500,
          debrief: true,
          deductions: [{ label: "item.unity9.name", amount: KAITO_PISTOL_PRICE, when: { type: "flag", flag: KAITO_PISTOL_FLAG } }],
        },
        { type: "reputation", faction: "fixers", delta: 10 },
      ],
    },
  ],
};

/** Flag raised by the Mori conversation about the module (ink `mori.module`). */
export const MORI_MODULE_FLAG = "mori_module";

/**
 * Main thread, act I. Each step recovers one memory fragment; the flashback scene (ink
 * `recall_<memory>`) must be played before the next step can complete. Its XP (1350, 4600 before
 * the balance test of ADR-0059 stage 8) is about three fifths of a level at levels 5 to 9, as act
 * II's 7100 is at 16 to 23; the old amount was two levels there.
 */
export const QUEST_ECHO: QuestDefinition = {
  id: "m3_echo",
  xp: 700,
  title: "quest.m3_echo.title",
  main: true,
  startsAfter: QUEST_FIRST_CONTRACT.id,
  steps: [
    {
      id: "echo_contract",
      xp: 150,
      objective: "quest.m3_echo.echo_contract",
      target: { actor: "fixer" },
      completeWhen: { type: "flag", flag: progressFlag("contract_completed", "echo_contract") },
      rewards: [{ type: "memory", memoryId: "courier_case" }],
    },
    {
      id: "ask_mori",
      xp: 100,
      objective: "quest.m3_echo.ask_mori",
      target: { actor: "mori" },
      completeWhen: { type: "all", of: [{ type: "flag", flag: recalledFlag("courier_case") }, { type: "flag", flag: MORI_MODULE_FLAG }] },
      rewards: [{ type: "memory", memoryId: "operating_table" }],
    },
    {
      id: "new_implant",
      xp: 150,
      objective: "quest.m3_echo.new_implant",
      target: { actor: "mori" },
      completeWhen: {
        type: "all",
        of: [{ type: "flag", flag: recalledFlag("operating_table") }, { type: "flag", flag: progressFlag("cyberware_installed", "new_implant") }],
      },
      rewards: [{ type: "memory", memoryId: "crash_night" }],
    },
    {
      id: "decide",
      xp: 250,
      objective: "quest.m3_echo.decide",
      target: { actor: "mori" },
      completeWhen: { type: "all", of: [{ type: "flag", flag: recalledFlag("crash_night") }, { type: "flag", flag: ACT_ONE_ENDING_FLAG }] },
      rewards: [{ type: "reputation", faction: "civilians", delta: 5 }],
    },
  ],
};

/** Raised by Ume (or Mori, after the "seki" ending) when they say where Ren sleeps. */
export const REN_TRAIL_FLAG = "ren_trail";
/** Raised by Ren when he hands over the chip from the case. */
export const MET_REN_FLAG = "met_ren";
/** Raised by Kaito when he tells who pays for the job on Ren. */
export const KAGAMI_JOB_FLAG = "kagami_job";
/** Raised by Kurosawa's talk when Seki turns his offer down: the cleaners come out. */
export const KAGAMI_AMBUSH_FLAG = "kagami_ambush";
/** Kagami's cleaners in the passage under Alchemia's front (keyed actors of the market, ADR-0023; the step keeps its id `overpass`). */
export const KAGAMI_CLEANER_KEYS = ["kagami-cleaner-1", "kagami-cleaner-2", "kagami-cleaner-3"] as const;

/** Every cleaner is dead (the sim's `dead:<key>` flags). */
export const CLEANERS_DOWN: QuestCondition = { type: "all", of: KAGAMI_CLEANER_KEYS.map((k) => ({ type: "flag", flag: `dead:${k}` })) };

/**
 * Main thread, act II (ADR-0023). Starts after "Echo"; its first step reads differently after
 * the "seki" ending, where Mori sold the module. Ren's chip and Kaito's job each recover a memory
 * whose flashback must be played before the next step can complete. The last step ends when
 * the act-II ending is resolved: by Kurosawa (no fight) or by Ren once the cleaners are down.
 */
export const QUEST_MIRROR: QuestDefinition = {
  id: "m3_lustro",
  xp: 3000,
  title: "quest.m3_lustro.title",
  main: true,
  startsAfter: QUEST_ECHO.id,
  steps: [
    {
      id: "ren_trail",
      xp: 600,
      objective: "quest.m3_lustro.ren_trail",
      target: { actor: "ume" },
      variants: [
        {
          when: { type: "flag", flag: endingFlag("seki") },
          objective: "quest.m3_lustro.ren_trail.sold",
          target: { actor: "mori" },
        },
      ],
      completeWhen: { type: "flag", flag: REN_TRAIL_FLAG },
      rewards: [],
    },
    {
      id: "meet_ren",
      xp: 1000,
      objective: "quest.m3_lustro.meet_ren",
      target: { actor: "ren" },
      completeWhen: { type: "flag", flag: MET_REN_FLAG },
      rewards: [{ type: "memory", memoryId: "rooftop" }],
    },
    {
      id: "kaito_job",
      xp: 1000,
      objective: "quest.m3_lustro.kaito_job",
      target: { actor: "fixer" },
      completeWhen: { type: "all", of: [{ type: "flag", flag: recalledFlag("rooftop") }, { type: "flag", flag: KAGAMI_JOB_FLAG }] },
      rewards: [{ type: "memory", memoryId: "last_call" }],
    },
    {
      id: "overpass",
      xp: 1500,
      objective: "quest.m3_lustro.overpass",
      // During the ambush Kurosawa is gone: his spot in the passage still marks where the cleaners are.
      target: { actor: "kurosawa" },
      variants: [
        { when: CLEANERS_DOWN, objective: "quest.m3_lustro.overpass.cleared", target: { actor: "ren" } },
        { when: { type: "flag", flag: KAGAMI_AMBUSH_FLAG }, objective: "quest.m3_lustro.overpass.ambush" },
      ],
      completeWhen: { type: "all", of: [{ type: "flag", flag: recalledFlag("last_call") }, { type: "flag", flag: ACT_TWO_ENDING_FLAG }] },
      rewards: [],
    },
  ],
};

/** Raised by Ume, Ren or Kurosawa (by the act-II ending) when the trail leads to the Castle (ADR-0095). */
export const CASTLE_LEAD_FLAG = "castle_lead";
/** Raised by the archive's core at the Trinity Chapel's door the first time she plugs in. */
export const CORE_REACHED_FLAG = "core_reached";
/** Kagami's guards on the Castle's courtyard (keyed actors, ADR-0095). */
export const KAGAMI_GUARD_KEYS = ["kagami-guard-1", "kagami-guard-2", "kagami-guard-3", "kagami-guard-4"] as const;

/**
 * Main thread, act III (ADR-0095). Starts after "Lustro"; the trail to the Castle comes from Ume,
 * Ren or Kurosawa, by the act-II ending (branch and bottleneck: the three meet at the Trinity
 * Chapel). The core gives back the one memory Kagami never recorded; after its flashback she
 * decides the archive's fate there, and the act ends with that ending.
 */
export const QUEST_SOURCE: QuestDefinition = {
  id: "m3_zrodlo",
  xp: 4000,
  title: "quest.m3_zrodlo.title",
  main: true,
  startsAfter: QUEST_MIRROR.id,
  steps: [
    {
      id: "source_lead",
      xp: 800,
      objective: "quest.m3_zrodlo.source_lead",
      target: { actor: "ume" },
      variants: [
        { when: { type: "flag", flag: endingFlag("hebi") }, objective: "quest.m3_zrodlo.source_lead.ren", target: { actor: "ren" } },
        { when: { type: "flag", flag: endingFlag("kagami") }, objective: "quest.m3_zrodlo.source_lead.kurosawa", target: { actor: "kurosawa-castle" } },
      ],
      completeWhen: { type: "flag", flag: CASTLE_LEAD_FLAG },
      rewards: [],
    },
    {
      id: "chapel",
      xp: 1500,
      objective: "quest.m3_zrodlo.chapel",
      target: { actor: "archivist" },
      completeWhen: { type: "flag", flag: CORE_REACHED_FLAG },
      rewards: [{ type: "memory", memoryId: "chapel" }],
    },
    {
      id: "core_choice",
      xp: 2000,
      objective: "quest.m3_zrodlo.core_choice",
      target: { actor: "archivist" },
      completeWhen: { type: "all", of: [{ type: "flag", flag: recalledFlag("chapel") }, { type: "flag", flag: ACT_THREE_ENDING_FLAG }] },
      rewards: [],
    },
  ],
};

/** The main thread in order (the game's whole list with the side jobs is `QUEST_DEFINITIONS`, `catalog.ts`). */
export const MAIN_QUESTS: readonly QuestDefinition[] = [QUEST_FIRST_CONTRACT, QUEST_ECHO, QUEST_MIRROR, QUEST_SOURCE];

/**
 * The scene that should play on its own as soon as the player is free: an unplayed memory
 * flashback first, then the act-II opening once that act has started, then act III's opening and
 * epilogue (ADR-0095). Driven by domain state,
 * so it survives a save. Returns the ink knot, or null.
 */
export const pendingScene = (domain: { readonly character: CharacterState; readonly flags: Flags; readonly quests: QuestLog }): string | null => {
  const memory = pendingRecall(domain);
  if (memory) return recallDialogueId(memory);
  if (domain.quests[QUEST_MIRROR.id] && !hasFlag(domain.flags, seenFlag(ACT_TWO_OPENING))) return ACT_TWO_OPENING;
  // Act III (ADR-0095): its opening once it started, its epilogue once its ending is reached.
  if (domain.quests[QUEST_SOURCE.id] && !hasFlag(domain.flags, seenFlag(ACT_THREE_OPENING))) return ACT_THREE_OPENING;
  if (hasFlag(domain.flags, ACT_THREE_ENDING_FLAG) && !hasFlag(domain.flags, seenFlag(ACT_THREE_EPILOGUE))) return ACT_THREE_EPILOGUE;
  return null;
};

