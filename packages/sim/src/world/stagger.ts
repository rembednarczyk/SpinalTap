import type { Entity } from "./components";
import type { SimContext } from "./context";

/** Knocks an entity off balance: a swing on its way, a guard or a reload is cut short. */
export const stagger = (ctx: SimContext, target: Entity, duration: number, cause: "hit" | "parry"): void => {
  const m = target.melee;
  if (!m || duration <= 0) return;
  m.stagger = Math.max(m.stagger, duration);
  // A parry's stun opens the fighter to a takedown from any side while it lasts (ADR-0065).
  // A plain hit's stagger replaces the stun: the window does not outlast it.
  m.stunned = cause === "parry";
  m.phase = "idle";
  m.timer = 0;
  m.queued = false;
  m.combo = 0;
  m.guard = false;
  m.parry = 0;
  delete m.move;
  if (target.combatant) target.combatant.reloading = 0;
  ctx.bus.emit("Staggered", { entityId: target.id, duration, cause });
};
