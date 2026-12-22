import type { EntityId } from "@seki/core";
import type { SessionState } from "./context";

/**
 * The only writers of what the player has in focus (`focusId`, `focusPrompt`) and of the open conversation
 * (`dialogueActive`, `talkingTo`) in the simulation (refactor H9, ADR-0031; the guard is
 * `tools/code-health/test/focus-writers.test.ts`). They change the session only: whoever calls them tells the HUD
 * (`InteractionFocusChanged`), as not every place does.
 *
 * `endTalk` is left free for ADR-0136 stage 3: a talk cut short by something, with its reason and
 * `DialogueInterrupted`, taken out of `threaten`. `closeTalk` is the quiet end, with no reason and no event.
 */

/** What the interact key would act on, and the prompt shown for it; a prompt may stand with no target. */
export const setFocus = (session: SessionState, id: EntityId | null, prompt: string | null): void => {
  session.focusId = id;
  session.focusPrompt = prompt;
};

/** Nothing in focus, and no stale prompt left to come back after a panel closes (G-1092: the app reads `focusPrompt`). */
export const clearFocus = (session: SessionState): void => setFocus(session, null, null);

/** A conversation (or a panel) opens and the focus goes. Without `partner` whoever `talkingTo` named before stays there. */
export const openTalk = (session: SessionState, partner?: EntityId): void => {
  session.dialogueActive = true;
  if (partner !== undefined) session.talkingTo = partner;
  clearFocus(session);
};

/** The conversation is over and nobody is its partner; the focus stays as it was. */
export const closeTalk = (session: SessionState): void => {
  session.dialogueActive = false;
  session.talkingTo = null;
};
