import { debit } from "@seki/core";
import { type StageRole, STAGE_CHUNK, stageShow, stageTipKey } from "../content/ck-stage";
import type { Entity } from "./components";
import type { SimContext } from "./context";
import { adjustReputation } from "./domain-ops";
import { clearFocus } from "./focus";

/**
 * The small gestures before Centrum Kultury (ADR-0111 §4, stage 2b): at an artist playing for the
 * square the interact key tosses a few eddies into the case, for a little of the residents' good will,
 * once an act. Kept in the session, not the save: a loaded game may tip the act again (ADR: no save
 * changes past the wallet and the reputation, which already are).
 */

/** What a tip costs (eddies) and what it earns with the residents. */
export const TIP_EDDIES = 5;
export const TIP_REPUTATION = 1;

/** The acts an artist plays for tips: the busker's and the juggler's (the painter and the dancers work, they do not busk). */
const BUSKING: ReadonlySet<string> = new Set(["perform_music", "perform_circus"]);

/** How near the artist's place a passer-by is playing there, not still walking to it (m). */
const AT_PLACE = 0.6;

const tipped = (ctx: SimContext): Set<string> => (ctx.session.street2.tipped ??= new Set());

/**
 * Keeps the tip offered at passer-by `e` of the square while it busks at its place, the act is not
 * tipped yet and the player has the eddies for it (no prompt that does nothing, the verifier of #1261);
 * takes it away otherwise. `role` is its stop of the stage's programme, null off it.
 */
export const syncStageTip = (ctx: SimContext, e: Entity, role: StageRole | null): void => {
  const p = e.passerby;
  if (!p || p.chunk !== STAGE_CHUNK) return;
  const at = role ? Math.hypot(e.position.x - role.spot.at.x, e.position.z - role.spot.at.z) < AT_PLACE : false;
  const afford = ctx.state.domain.wallet.eddies >= TIP_EDDIES;
  const offer = role !== null && BUSKING.has(role.activity) && at && afford && !tipped(ctx).has(stageTipKey(ctx.seed, ctx.state.domain.clock, p.index));
  if (offer && !e.interactable) ctx.world.addComponent(e, "interactable", { kind: "tip", dialogueId: "", prompt: "prompt.tip", radius: 1.8 });
  else if (!offer && e.interactable?.kind === "tip") ctx.world.removeComponent(e, "interactable");
};

/** The interact key at a busking artist: the eddies into the case, the residents' nod; nothing without the eddies. */
export const tipArtist = (ctx: SimContext, e: Entity): void => {
  const p = e.passerby;
  if (!p || !stageShow(ctx.seed, ctx.state.domain.clock)) return;
  const domain = ctx.state.domain;
  const r = debit(domain.wallet, TIP_EDDIES);
  if (!r.ok) return;
  ctx.state.domain = { ...domain, wallet: r.wallet };
  ctx.bus.emit("EddiesChanged", { balance: r.wallet.eddies, delta: -TIP_EDDIES });
  adjustReputation(ctx, "civilians", TIP_REPUTATION);
  tipped(ctx).add(stageTipKey(ctx.seed, domain.clock, p.index));
  ctx.world.removeComponent(e, "interactable");
  clearFocus(ctx.session);
  ctx.bus.emit("InteractionFocusChanged", { targetId: null, prompt: null });
};
