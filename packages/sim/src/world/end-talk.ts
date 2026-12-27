import type { DialogueInterruptReason } from "@seki/core";
import type { SimContext } from "./context";
import { closeTalk } from "./focus";
import { endEncounter } from "./street-scenes";

/**
 * The one end of a conversation, closed by its dialogue (`end-dialogue`) or cut short (`endTalk`): nobody is the partner
 * any more (G-1980), and a street scene is over with its talk (ADR-0034, G-1979): what she had done in it is paid, and
 * it does not come back. The focus stays as it is: the interaction system finds what is in reach.
 */
export const finishTalk = (ctx: SimContext): void => {
  closeTalk(ctx.session);
  endEncounter(ctx);
};

/**
 * A conversation or a panel cut short by something (`reason`, from `sourceId`): the player has the control back and the
 * app is told (`DialogueInterrupted`); it sends no `end-dialogue` for it (ADR-0016), so all of the end is here.
 * Nothing when no talk is open or the game is over. No threat of its own: a fight's is `threaten` (ADR-0136 §5).
 */
export const endTalk = (ctx: SimContext, reason: DialogueInterruptReason, sourceId: number): void => {
  if (!ctx.session.dialogueActive || ctx.session.gameOver) return;
  finishTalk(ctx);
  ctx.bus.emit("DialogueInterrupted", { reason, sourceId });
};
