import { coverPointOf } from "../content/cover-points";
import type { Entity } from "../world/components";
import type { SimContext, System } from "../world/context";
import { incapacitated } from "../world/takedown";
import { worldTimeScale } from "./ability-system";
import { COVER_CROUCH_TIME } from "./ai/ganger-cover";

/*
 * Cover in the picture (ADR-0129 point 2): a gunner hiding behind its cover point (ADR-0089 stage
 * 7a, `tactic.cover` in `hide`) gets the `cover` component, its `t` eased up to 1 over
 * ENTER_COVER_TIME; standing up to fire over it (`peek`) or leaving it, `t` eases back to 0 over
 * EXIT_COVER_TIME and the component goes. Dead or out of the fight (knocked out, held in a grab,
 * thrown by a car) it goes at once: the death's, knockout's or grab's pose has the body (G-1480).
 * The renderer plays the cover's clips from it (`Transform.cover`). It decides nothing and draws
 * nothing from `ctx.rng`: the fight is stage 7a's (its crouch, the hits and the eye from
 * `posture`). Runs after the AI, before the movement.
 */

/** The way into cover (s). */
export const ENTER_COVER_TIME = 0.5;
/** The way out of it (s). */
export const EXIT_COVER_TIME = 0.4;

/** Dead or out of the fight (`incapacitated`, ADR-0065). */
const down = (ctx: SimContext, e: Entity): boolean => (e.health?.current ?? 0) <= 0 || !!e.downed || incapacitated(ctx, e);

/** The point it hides behind, while it does. */
const hidingAt = (e: Entity) => {
  const c = e.ai?.tactic?.cover;
  return c?.phase === "hide" && c.point ? coverPointOf(c.point) : undefined;
};

/**
 * The point and `t` a gunner with no component starts from, if any. Hiding, its crouch: none
 * coming from its walk, full when loaded behind the cover. Standing up for a burst it has one
 * only loaded on its way out (G-1481): its crouch and its cover went down together from full (its
 * hide outlasts ENTER_COVER_TIME on every difficulty), the cover the slower, so its crouch tells
 * how far out it is. Stood up, the cover is gone, or for the last 0.1 s of its way out nearly.
 */
const startAt = (e: Entity) => {
  const c = e.ai?.tactic?.cover;
  const point = c?.point ? coverPointOf(c.point) : undefined;
  if (!c || !point) return undefined;
  if (c.phase === "hide") return { point, t: c.crouch };
  if (c.phase === "peek" && c.crouch > 0) return { point, t: 1 - ((1 - c.crouch) * COVER_CROUCH_TIME) / EXIT_COVER_TIME };
  return undefined;
};

export const coverSystem: System = {
  name: "cover",
  run(ctx) {
    const dt = ctx.dt * worldTimeScale(ctx);
    for (const e of ctx.world.with("ai")) {
      if (down(ctx, e)) {
        if (e.cover) ctx.world.removeComponent(e, "cover");
        continue;
      }
      if (!e.cover) {
        const from = startAt(e);
        if (!from) continue;
        ctx.world.addComponent(e, "cover", { pointId: from.point.id, normal: from.point.facing, low: from.point.low, t: from.t });
      }
      const c = e.cover!;
      const hides = hidingAt(e)?.id === c.pointId;
      c.t = hides ? Math.min(1, c.t + dt / ENTER_COVER_TIME) : Math.max(0, c.t - dt / EXIT_COVER_TIME);
      if (!hides && c.t <= 0) ctx.world.removeComponent(e, "cover");
    }
  },
};
