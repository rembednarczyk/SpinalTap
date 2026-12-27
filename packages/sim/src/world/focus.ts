import type { EntityId } from "@seki/core";
import type { SessionState } from "./context";

/**
 * The only writers of what the player has in focus (`focusId`, `focusPrompt`) and of the open conversation
 * (`dialogueActive`, `talkingTo`) in the simulation (refactor H9, ADR-0031; the guard is
 * `tools/code-health/test/focus-writers.test.ts`). They change the session only: whoever calls them tells the HUD
 * (`InteractionFocusChanged`), as not every place does.
 *
 * `closeTalk` is only the fields' part of an end. A conversation ends by `finishTalk`, and one cut short by something
 * (violence, a car) by `endTalk`, which tells the app why (`end-talk.ts`, ADR-0136 stage 3).
 */

/** What the interact key would act on, and the prompt shown for it; a prompt may stand with no target. */
export const setFocus = (session: SessionState, id: EntityId | null, prompt: string | null): void => {
  session.focusId = id;
  session.focusPrompt = prompt;
};

/** Nothing in focus, and no stale prompt left to come back after a panel closes (G-1092: the app reads `focusPrompt`). */
export const clearFocus = (session: SessionState): void => setFocus(session, null, null);

/** A conversation (or a panel) opens and the focus goes. Without `partner` nobody is: every end of a talk forgets its own. */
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
