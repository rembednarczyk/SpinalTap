import type { EntityId } from "@seki/core";
import type { Entity } from "../world/components";
import type { SimContext, System } from "../world/context";
import { coveredFrom } from "../world/disguise";
import { lowerFlag, raiseFlag } from "../world/domain-ops";
import { inCreationOrder } from "../world/ordering";
import { stopFlag, stopsOf } from "../world/police-chase";
import { weaponShown } from "../world/player-weapon";
import { type Ganger, lenientTo } from "./ai/ganger-perception";
import { patrolSees } from "./crime-system";
import { report } from "./crime-report";
import { stopHer } from "./police-call-system";
import { crewWitness } from "./police-sight";

/*
 * A weapon in her hand before Tessen's patrol (ADR-0116 stage 8d1). Pattern: the police of GTA and of Cyberpunk 2077 2.0,
 * who shout before they act, and the gangs' warning of ADR-0091 stage 3 (a time from the first look, put away it is over).
 * With no heat, she on foot with a weapon drawn (not her fists, `weaponShown`) in sight of a guard of Tessen (`patrolSees`:
 * his cone and range, one only watching her, `lenientTo`, not fighting, not down, not fooled by her disguise) or of a
 * patrol car's crew (`crewWitness`, blind to her disguise of Tessen while it holds):
 * a warning (`PoliceWarning` `weapon`). Put away within `WARN_SECONDS`: the warning is over, and the patrol that gave it checks her (`check`, the stop
 * of `police-stop.ts`: a patrol car's crew comes to her, a guard where he stands), which she runs from at the cost of
 * `evadingStop`. Not put away: whoever of Tessen sees her with it then reports `brandishing` (heat 1, the support of 6b);
 * nobody does, the warning is over. The patrol that gave it saw her with it: her disguise of Tessen, put on in the warning,
 * hides her from it no more than it did before (G-1464); it hides her only from those who meet her in it. Its state is a flag of the domain (`tessen-warn:<id>@<tick>`), so a save keeps it.
 */

/** Seconds she has to put the weapon away after the warning. */
export const WARN_SECONDS = 4;

export const WARN_PREFIX = "tessen-warn:";

const warnFlag = (id: EntityId, tick: number): string => `${WARN_PREFIX}${id}@${tick}`;

/** The warning under way, from the flags: who gave it, the step and its flag; null with none. */
export const warningOf = (flags: readonly string[]): { readonly id: EntityId; readonly since: number; readonly flag: string } | null => {
  const flag = flags.find((f) => f.startsWith(WARN_PREFIX));
  if (!flag) return null;
  const [id, since] = flag.slice(WARN_PREFIX.length).split("@").map(Number);
  return { id: id!, since: since!, flag };
};

/** She on foot with a weapon in hand (not her fists). */
const armed = (ctx: SimContext, player: Entity): boolean => {
  const c = player.combatant;
  return ctx.session.driving === null && !!c?.stats && c.weapon !== "fists" && weaponShown(c);
};

/**
 * A guard of Tessen who would warn or check her: on his feet, not fighting, and one who only watches her (`lenientTo`: Tessen
 * friendly, a crew out on a call). One who would go for her is alerted within seconds and fights: no warning. Nor one her
 * disguise of Tessen still covers (G-1442): he sees a colleague, and his meter, filling at the weapon (ADR-0033), decides when
 * he has found her out; a warning before that would give him away to her ahead of the stealth AI (a contract in Tessen's building).
 * The one who `warned` her saw her before her disguise, so it fools him no more (G-1464).
 */
const onDuty = (ctx: SimContext, g: Entity, warned = false): boolean =>
  g.faction === "tessen" &&
  !!g.ai &&
  !!g.velocity &&
  !g.ai.alerted &&
  !g.unconscious &&
  (g.health?.current ?? 1) > 0 &&
  (warned || !coveredFrom(ctx, g.faction)) &&
  lenientTo(ctx, g as Ganger);

/**
 * Who of Tessen sees her now: the first guard on foot, else the crew of the patrol car with the lowest id; null with none.
 * The crew has no meter of its own (ADR-0116, the guard's sight): her disguise of Tessen hides her from it, as from the
 * patrols' watch, till someone of Tessen sees through it (G-1455); but for the patrol that `warned` her (G-1464).
 */
const tessenEye = (ctx: SimContext, player: Entity, warned: EntityId | null = null): EntityId | null => {
  for (const g of inCreationOrder(ctx.world.with("ai"))) if (onDuty(ctx, g, g.id === warned) && patrolSees(ctx, g, player)) return g.id;
  if (!coveredFrom(ctx, "tessen")) return crewWitness(ctx, player);
  return warned !== null && crewWitness(ctx, player, warned) !== null ? warned : null;
};

/** She put it away: the patrol that warned her checks her, a patrol car on its beat coming to her, a guard where he stands. */
const check = (ctx: SimContext, by: EntityId, player: Entity): void => {
  if (stopsOf(ctx.state.domain.flags).length > 0) return;
  const patrol = ctx.world.with("vehicle").entities.find((v) => v.id === by && v.vehicle.patrol);
  if (patrol) {
    stopHer(ctx, patrol, player, "check");
    return;
  }
  const g = ctx.world.with("ai").entities.find((e) => e.id === by);
  if (!g || !onDuty(ctx, g, true)) return;
  raiseFlag(ctx, stopFlag(g.id, ctx.tick, "check"));
  ctx.bus.emit("PoliceWarning", { by: g.id, warning: "stop", at: { ...g.position } });
};

/** The warning under way: heeded (a check), run out (reported, or over with nobody of Tessen seeing her), or the hunt on. */
const settle = (ctx: SimContext, w: NonNullable<ReturnType<typeof warningOf>>, player: Entity | null): void => {
  if (!player || ctx.state.domain.heat.level > 0) {
    lowerFlag(ctx, w.flag);
    return;
  }
  if (!armed(ctx, player)) {
    lowerFlag(ctx, w.flag);
    check(ctx, w.id, player);
    return;
  }
  if (ctx.tick - w.since < Math.round(WARN_SECONDS / ctx.dt)) return;
  lowerFlag(ctx, w.flag);
  const eye = tessenEye(ctx, player, w.id);
  if (eye !== null) report(ctx, "brandishing", "patrol", eye, player.id, player.position);
};

/** After the patrols' watch, before the crime system: who of Tessen sees a weapon in her hand. No randomness. */
export const policeArmedSystem: System = {
  name: "police-armed",
  run(ctx) {
    const player = ctx.session.gameOver ? null : (ctx.world.with("player").first ?? null);
    const w = warningOf(ctx.state.domain.flags);
    if (w) {
      settle(ctx, w, player);
      return;
    }
    // One warning or stop at a time, and none while a hunt is on.
    if (!player || ctx.state.domain.heat.level > 0 || !armed(ctx, player) || stopsOf(ctx.state.domain.flags).length > 0) return;
    const eye = tessenEye(ctx, player);
    if (eye === null) return;
    raiseFlag(ctx, warnFlag(eye, ctx.tick));
    const by = ctx.world.entities.find((e) => e.id === eye);
    ctx.bus.emit("PoliceWarning", { by: eye, warning: "weapon", at: { ...(by?.position ?? player.position) } });
  },
};
