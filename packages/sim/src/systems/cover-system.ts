import { coverPointOf } from "../content/cover-points";
import type { Entity } from "../world/components";
import type { SimContext, System } from "../world/context";
import { incapacitated } from "../world/takedown";
import { worldTimeScale } from "./ability-system";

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
  return c?.phase === "hide" && c.point ? { point: coverPointOf(c.point), crouch: c.crouch } : undefined;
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
      const at = hidingAt(e);
      if (!e.cover) {
        // Its way in starts from its crouch (none coming from its walk, full when loaded behind the cover).
        if (!at?.point) continue;
        ctx.world.addComponent(e, "cover", { pointId: at.point.id, normal: at.point.facing, low: at.point.low, t: at.crouch });
      }
      const c = e.cover!;
      const hides = at?.point?.id === c.pointId;
      c.t = hides ? Math.min(1, c.t + dt / ENTER_COVER_TIME) : Math.max(0, c.t - dt / EXIT_COVER_TIME);
      if (!hides && c.t <= 0) ctx.world.removeComponent(e, "cover");
    }
  },
};
