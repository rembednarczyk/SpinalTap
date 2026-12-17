import type { CrimeKind, FactionId, TerritoryId, Vec3 } from "@seki/core";
import type { Entity } from "../world/components";
import type { SimContext } from "../world/context";
import { inCreationOrder } from "../world/ordering";
import { type Ganger, giveLead, glimpses, tolerates } from "./ai/ganger-perception";
import { provoke } from "./territory-system";

/*
 * What a gang does with the player's crimes now that Tessen is the security of every district
 * (ADR-0116 `securityAt`): it calls no police and brings no heat, it keeps them among its own
 * (the user's decisions 1A and 2A of 16.12). Pattern: the gangs of GTA and Cyberpunk 2077, which
 * answer a crime on their ground themselves and never phone the police.
 */

/** A gang's camera (decision 1A): of a faction other than the security of the place it sees. */
export const gangCamera = (cam: Entity, security: FactionId): boolean => !!cam.device && cam.device.faction !== security;

/** The people of `faction` within `radius` of `from` go to look at `at` (a camera's lead, ADR-0029). */
export const tipOff = (ctx: SimContext, faction: FactionId, from: Vec3, radius: number, at: Vec3): void => {
  for (const g of inCreationOrder(ctx.world.with("ai"))) {
    if (g.faction === faction && Math.hypot(g.position.x - from.x, g.position.z - from.z) <= radius) giveLead(g, at);
  }
};

/** The crimes that cost a gang its tolerance when its members see them on its ground (decision 2A): a shot, an assault, a murder; from a car too (ADR-0116 stages 8c, 8c2). */
const AFFRONTS: ReadonlySet<CrimeKind> = new Set<CrimeKind>(["gunfire", "assault", "murder", "driveBy", "hitAndRun", "policeAssault"]);

type Member = Ganger & { ai: { territory: TerritoryId } };

/** A territory's member awake and standing (ADR-0091). */
const standingMember = (e: Entity): e is Member => !!e.ai?.territory && !!e.velocity && !e.unconscious && (e.health?.current ?? 1) > 0;

/**
 * A member of a gang's territory that sees the player commit an affront on its ground (decision
 * 2A of 16.12) stops its gang tolerating her in the district: the gang is provoked (ADR-0091), as
 * its heat made it hostile when the Hebi were the security. It phones nothing in. A gang that does
 * not tolerate her already is not provoked again.
 */
export const gangWitnesses = (ctx: SimContext, crime: CrimeKind, player: Entity): void => {
  if (!AFFRONTS.has(crime)) return;
  const heat = ctx.state.domain.heat;
  for (const g of inCreationOrder(ctx.world.with("ai"))) {
    if (!standingMember(g)) continue;
    const hunted = heat.level > 0 && heat.faction === g.faction;
    if (tolerates(ctx, g, hunted) && glimpses(ctx, g, player)) provoke(ctx, g.ai.territory, "alarm");
  }
};
