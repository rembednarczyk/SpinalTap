import { type CorpseCause, type EntityId, type HitZone, type StyleKind, type Vec3, applyDamage } from "@seki/core";
import type { Entity } from "./components";
import type { SimContext } from "./context";
import { isEngaged, noteViolence } from "./street";

/** One hit already worked out: its caller has drawn it and applied the guard, the armour and the difficulty. */
export interface DamageHit {
  /** Whole points that land; a hit of 0 is told too. */
  readonly amount: number;
  readonly critical: boolean;
  /** Whose doing it is, the event's source and `lastHitBy`: a car's id with nobody of hers at its wheel, the target's own for a fall. */
  readonly by: EntityId;
  readonly cause: CorpseCause;
  /** What it counts to in her style (`lastHitStyle`): null clears it, "keep" leaves the last one (a car, a blast). */
  readonly style: StyleKind | null | "keep";
  readonly zone: HitZone;
  readonly at: Vec3;
  /**
   * Report it as her violence (`noteViolence`), judged before the hit provokes the target. False for a
   * hit of hers too when its caller reports it itself: a takedown does, after the hit, with the body's id.
   */
  readonly noteAssault: boolean;
  /** Provoke the target's AI, unless it is knocked out. */
  readonly alert: boolean;
  /** The way of a car's blow; the event of any other hit has no `dir`. */
  readonly dir?: Vec3;
  /** Leave `lastHitBy` as it was, though the hit is `by` someone else: today's faults G-1172 (a blast) and G-1964 (a car). To go with their fix. */
  readonly keepKiller?: boolean;
}

/**
 * Deals `hit` to `target` (H3): the one way of a shot, a blow, a hack, a takedown, a fall, a blast and
 * a death by a car. The violence first, then what is written on the target, the event last. It draws
 * nothing, and does not pass over the dead: every pellet of a shot that kills is told.
 */
export const dealDamage = (ctx: SimContext, target: Entity, hit: DamageHit): void => {
  if (!target.health) return;
  // Before the alert: one provoked by this very hit would count as fighting already, and the hit as no assault.
  if (hit.noteAssault) noteViolence(ctx, target, isEngaged(target), hit.at);
  target.health = applyDamage(target.health, hit.amount);
  if (!hit.keepKiller) target.lastHitBy = hit.by;
  if (hit.style !== "keep") target.lastHitStyle = hit.style ?? undefined;
  target.lastHitCause = hit.cause;
  if (hit.alert && target.ai && !target.unconscious) target.ai.alerted = true;
  ctx.bus.emit("DamageDealt", { sourceId: hit.by, targetId: target.id, amount: hit.amount, critical: hit.critical, zone: hit.zone, at: hit.at, ...(hit.dir ? { dir: hit.dir } : {}) });
};
