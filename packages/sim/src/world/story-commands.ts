import {
  ACT_ONE_ENDING_FLAG,
  ACT_THREE_ENDINGS,
  ACT_THREE_ENDING_FLAG,
  ACT_TWO_ENDINGS,
  ACT_TWO_ENDING_FLAG,
  ENDINGS,
  type GameCommand,
  SECONDS_PER_MINUTE,
  advanceClock,
  endingFlag,
  recordChoice,
  resolveActThreeEnding,
  resolveActTwoEnding,
  resolveEnding,
  setActThreeEnding,
  setActTwoEnding,
  setAlias,
  setEnding,
} from "@seki/core";
import type { SimContext } from "./context";
import { adjustReputation, grantMemory, raiseFlag } from "./domain-ops";
import { closeTalk } from "./focus";
import { returnMembersAfterWait } from "./gang-return";
import { inCreationOrder } from "./ordering";
import { placeOnSchedule, planFor } from "./schedule";
import { endEncounter } from "./street-scenes";

type Command<K extends GameCommand["type"]> = Extract<GameCommand, { type: K }>;

/** Dialogue and narrative effects: flags, reputation, memories, the alias, closing a dialogue. */
export const setFlag = (ctx: SimContext, cmd: Command<"set-flag">): void => raiseFlag(ctx, cmd.flag);

export const changeReputation = (ctx: SimContext, cmd: Command<"change-reputation">): void => adjustReputation(ctx, cmd.faction, cmd.delta);

export const unlockMemory = (ctx: SimContext, cmd: Command<"unlock-memory">): void => grantMemory(ctx, cmd.memoryId);

export const applyAlias = (ctx: SimContext, cmd: Command<"set-alias">): void => {
  ctx.state.domain = { ...ctx.state.domain, character: setAlias(ctx.state.domain.character, cmd.alias) };
};

export const endDialogue = (ctx: SimContext): void => {
  // The focus stays as it is: the interaction system finds what is in reach in this same step.
  closeTalk(ctx.session);
  // A street encounter's scene is over (ADR-0034).
  endEncounter(ctx);
};

/** A main-thread choice; the first answer sticks, a repeat changes nothing. */
export const storyChoice = (ctx: SimContext, cmd: Command<"story-choice">): void => {
  const story = recordChoice(ctx.state.domain.story, cmd.choice, cmd.option);
  if (story === ctx.state.domain.story) return;
  ctx.state.domain = { ...ctx.state.domain, story };
  ctx.bus.emit("StoryChoiceMade", { choice: cmd.choice, option: cmd.option });
};

/** Lets game time pass in one jump (ADR-0017). */
export const waitMinutes = (ctx: SimContext, cmd: Command<"wait">): void => {
  const minutes = Math.floor(cmd.minutes);
  if (!(minutes >= 1)) return;
  const from = ctx.state.domain.clock;
  const clock = advanceClock(from, minutes * SECONDS_PER_MINUTE);
  ctx.state.domain = { ...ctx.state.domain, clock };
  // The gangs' killed come back after an hour or a dawn (ADR-0119 E6), out of her sight with the cut.
  returnMembersAfterWait(ctx, from, clock);
  // A cut, not a fast-forward: everyone on a daily plan is where it says at the new time, and a
  // plan the flags changed takes over now, the time passing out of the player's sight (ADR-0108, stage 1).
  for (const e of inCreationOrder(ctx.world.with("schedule"))) {
    if (e.ai?.alerted) continue;
    e.schedule.plan = planFor(e.schedule.def, ctx.state.domain.flags);
    placeOnSchedule(e, e.schedule.plan, clock);
  }
  ctx.bus.emit("TimeSkipped", { minutes, clock });
};

/**
 * Closes act II (ADR-0023): only after act I and the archive choice, once. The ending moves the
 * factions it names and may bring a memory, whose flashback then plays like any other.
 */
const resolveActTwo = (ctx: SimContext): void => {
  const domain = ctx.state.domain;
  const ending = resolveActTwoEnding(domain.story.choices);
  if (!domain.story.ending || domain.story.act2Ending || !ending) return;
  ctx.state.domain = { ...domain, story: setActTwoEnding(domain.story, ending) };
  const def = ACT_TWO_ENDINGS[ending];
  for (const { faction, delta } of def.reputation) adjustReputation(ctx, faction, delta);
  if ("memory" in def) grantMemory(ctx, def.memory);
  raiseFlag(ctx, ACT_TWO_ENDING_FLAG);
  raiseFlag(ctx, endingFlag(ending));
  ctx.bus.emit("EndingReached", { act: 2, endingId: ending, title: def.title });
};

/**
 * Closes act III (ADR-0095): only after act II and the core's choice, once. The ending moves the
 * factions it names; its epilogue then plays on its own (`pendingScene`).
 */
const resolveActThree = (ctx: SimContext): void => {
  const domain = ctx.state.domain;
  const ending = resolveActThreeEnding(domain.story.choices);
  if (!domain.story.act2Ending || domain.story.act3Ending || !ending) return;
  ctx.state.domain = { ...domain, story: setActThreeEnding(domain.story, ending) };
  const def = ACT_THREE_ENDINGS[ending];
  for (const { faction, delta } of def.reputation) adjustReputation(ctx, faction, delta);
  raiseFlag(ctx, ACT_THREE_ENDING_FLAG);
  raiseFlag(ctx, endingFlag(ending));
  ctx.bus.emit("EndingReached", { act: 3, endingId: ending, title: def.title });
};

/** Closes act I once, or act II with `act: 2`, or act III with `act: 3`. */
export const applyResolveEnding = (ctx: SimContext, cmd: Command<"resolve-ending">): void => {
  if (cmd.act === 2) {
    resolveActTwo(ctx);
    return;
  }
  if (cmd.act === 3) {
    resolveActThree(ctx);
    return;
  }
  const domain = ctx.state.domain;
  if (domain.story.ending) return;
  const ending = resolveEnding(domain.story.choices);
  ctx.state.domain = { ...domain, story: setEnding(domain.story, ending) };
  raiseFlag(ctx, ACT_ONE_ENDING_FLAG);
  raiseFlag(ctx, endingFlag(ending));
  ctx.bus.emit("EndingReached", { act: 1, endingId: ending, title: ENDINGS[ending].title });
};

/** The journal entry the HUD follows; null (or an empty id) hands the choice back to the game. */
export const trackQuest = (ctx: SimContext, cmd: Command<"track-quest">): void => {
  const { trackedQuest: _old, ...rest } = ctx.state.domain.preferences;
  const preferences = cmd.questId ? { ...rest, trackedQuest: cmd.questId } : rest;
  // One target on the HUD (ADR-0091 stage 6): a pinned entry lets go of a followed crime.
  const crimes = ctx.state.domain.streetCrimes;
  const streetCrimes = cmd.questId && crimes.tracked !== null ? { ...crimes, tracked: null } : crimes;
  ctx.state.domain = { ...ctx.state.domain, preferences, streetCrimes };
};
