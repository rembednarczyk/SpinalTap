import type { Entity } from "./components";
import type { InputFrame } from "@seki/core";
import type { SessionState, SimContext } from "./context";

/**
 * Out of the game for now (ADR-0065): knocked out, held in the takedown under way, thrown down by a car (ADR-0118) or getting
 * up after a knockout (ADR-0125 etap 3c). It sees and hears nothing, does not act and is nobody's target.
 */
export const incapacitated = (ctx: SimContext, e: Entity): boolean =>
  !!e.unconscious || !!e.struck || e.rising !== undefined || ctx.session.takedown?.target === e.id;

/** The player does not act for herself: a conversation or the shop, death, or a takedown under way. */
export const playerHeld = (ctx: Pick<SimContext, "session">): boolean => ctx.session.dialogueActive || ctx.session.gameOver || ctx.session.takedown !== null;

/**
 * The step's input with the attack button eaten while it is still held from a takedown's end
 * (ADR-0065), or since she was off her feet (`lockAttack`); letting it go frees it. Applied before every system, so no system fires on it.
 */
export const withAttackLock = (session: SessionState, input: InputFrame): InputFrame => {
  if (!session.attackLock) return input;
  if (!input.fire) {
    session.attackLock = false;
    return input;
  }
  return { ...input, fire: false };
};

/**
 * Eats the attack button held as she stands on her feet again (out of a car, G-1975): from this very step on,
 * the systems after this one included, until she lets it go. A lock already on stays on.
 */
export const lockAttack = (ctx: SimContext): void => {
  if (!ctx.input.fire) return;
  ctx.session.attackLock = true;
  ctx.input = withAttackLock(ctx.session, ctx.input);
};

/** The interaction prompt of a takedown (a key of the content catalogs, ADR-0056): the key grabs. */
export const TAKEDOWN_PROMPT = "prompt.takedown";
/** The prompt of a grab waiting for the choice (ADR-0075): the interact key knocks out, the attack button kills. */
export const GRAB_PROMPT = "prompt.grab";
