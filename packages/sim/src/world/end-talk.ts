import type { DialogueInterruptReason } from "@seki/core";
import type { SimContext } from "./context";
import { endEncounter } from "./street-scenes";

/**
 * A conversation or a panel cut short by something (`reason`, from `sourceId`): the player has the control back and the
 * app is told (`DialogueInterrupted`). Whoever `talkingTo` names stays there; the quiet end is `closeTalk` (`focus.ts`).
 * A street scene ends with its talk (G-1979): what she had done in it is paid, and it does not come back (ADR-0034).
 * Nothing when no talk is open or the game is over. No threat of its own: a fight's is `threaten` (ADR-0136 §5).
 */
export const endTalk = (ctx: SimContext, reason: DialogueInterruptReason, sourceId: number): void => {
  if (!ctx.session.dialogueActive || ctx.session.gameOver) return;
  ctx.session.dialogueActive = false;
  endEncounter(ctx);
  ctx.bus.emit("DialogueInterrupted", { reason, sourceId });
};
