import { type CorpseCause, type EntityId, type HitZone, type StyleKind, type Vec3, applyDamage } from "@seki/core";
import type { Entity } from "./components";
import type { SimContext } from "./context";
import { lookAround } from "./look-around";
import { isEngaged, noteViolence } from "./street";

/**
 * What a hit does to the mind of the one hit, unless knocked out: "fight" turns it on her, as her
 * hits do; "search" has it look around where it stands, as another's do (G-1968: it did not see her,
 * so it is not told where she is) and a hit of hers it cannot see; "none" leaves it.
 */
export type Alarm = "fight" | "search" | "none";

export const stir = (target: Entity, alarm: Alarm): void => {
  if (alarm === "fight" && target.ai && !target.unconscious) target.ai.alerted = true;
  if (alarm === "search") lookAround(target);
};

/** One hit already worked out: its caller has drawn it and applied the guard, the armour and the difficulty. */
export interface DamageHit {
  /** Whole points that land; a hit of 0 is told too. */
  readonly amount: number;
  readonly critical: boolean;
  /** Whose doing it is, the event's source and `lastHitBy`: a car's id with nobody of hers at its wheel, the target's own for a fall and a blast nobody set off. */
  readonly by: EntityId;
  readonly cause: CorpseCause;
  /** What it counts to in her style (`lastHitStyle`): null (a car, a blast, a fall, anyone else's) clears it. */
  readonly style: StyleKind | null;
  readonly zone: HitZone;
  readonly at: Vec3;
  /**
   * Report it as her violence (`noteViolence`), judged before the hit provokes the target. False for a
   * hit of hers too when its caller reports it itself: a takedown does, after the hit, with the body's id.
   */
  readonly noteAssault: boolean;
  /** What the target's AI makes of it (`stir`). */
  readonly alert: Alarm;
  /** The way of a car's blow; the event of any other hit has no `dir`. */
  readonly dir?: Vec3;
}

/**
 * Deals `hit` to `target` (H3): the one way of a shot, a blow, a hack, a takedown, a fall, a blast and
 * a death by a car. The violence first, then what is written on the target, the event last. It draws
 * nothing, and does not pass over the dead: every pellet of a shot that kills is told, but the death
 * stays its own blow's (G-1964).
 */
export const dealDamage = (ctx: SimContext, target: Entity, hit: DamageHit): void => {
  if (!target.health) return;
  // Before the alert: one provoked by this very hit would count as fighting already, and the hit as no assault.
  if (hit.noteAssault) noteViolence(ctx, target, isEngaged(target), hit.at);
  const alive = target.health.current > 0;
  target.health = applyDamage(target.health, hit.amount);
  if (alive) {
    target.lastHitBy = hit.by;
    target.lastHitStyle = hit.style ?? undefined;
    target.lastHitCause = hit.cause;
  }
  stir(target, hit.alert);
  ctx.bus.emit("DamageDealt", { sourceId: hit.by, targetId: target.id, amount: hit.amount, critical: hit.critical, zone: hit.zone, at: hit.at, ...(hit.dir ? { dir: hit.dir } : {}) });
};
