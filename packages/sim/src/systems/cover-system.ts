import type { Entity } from "../world/components";
import type { SimContext, System } from "../world/context";
import { incapacitated } from "../world/takedown";
import { worldTimeScale } from "./ability-system";
import { COVER_CROUCH_TIME, offBalance } from "./ai/ganger-cover";

/*
 * Cover in the picture (ADR-0129 point 2): a gunner hiding behind its cover point (ADR-0089 stage
 * 7a, `tactic.cover` in `hide`) gets the `cover` component, its `t` eased up to 1 over
 * ENTER_COVER_TIME; standing up to fire over it (`peek`) or leaving it, `t` eases back to 0 over
 * EXIT_COVER_TIME and the component goes. Staggered or mid-swing, `t` stands as its crouch does
 * (`offBalance`, G-1498): the picture stays as far in or out as the body. Dead or out of the fight
 * (knocked out, held in a grab, thrown by a car) it goes at once: the death's, knockout's or
 * grab's pose has the body (G-1480).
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
const hidingAt = (ctx: SimContext, e: Entity) => {
  const c = e.ai?.tactic?.cover;
  return c?.phase === "hide" && c.point ? ctx.streamer.cover.of(c.point) : undefined;
};

/**
 * The point and `t` a gunner with no component starts from, if any. Hiding, as far in as its
 * crouch tells: none coming from its walk, full when crouched (loaded behind the cover; in the
 * cover's last 0.2 s in its crouch no longer tells). Standing up for a burst it has one
 * only when `loaded` (the system's first look at it) on its way out (G-1481): its crouch and its
 * cover went down together from full (its hide outlasts ENTER_COVER_TIME on every difficulty), the
 * cover the slower, so its crouch tells how far out it is, also staggered or mid-swing, when both
 * stand (G-1498). Stood up, the cover is gone, or for the last 0.1 s of its way out nearly. Its
 * crouch no longer tells once a fall stopped it (it stays where it was while its cover went at
 * once): later in its peek it has none (G-1481).
 */
const startAt = (ctx: SimContext, e: Entity, loaded: boolean, dt: number) => {
  const c = e.ai?.tactic?.cover;
  const point = c?.point ? ctx.streamer.cover.of(c.point) : undefined;
  if (!c || !point) return undefined;
  if (c.phase === "hide") {
    if (c.crouch >= 1) return { point, t: 1 };
    // On its way in (G-1497): its cover goes in from none with its crouch, the slower, so it is as far
    // in as this step's crouch tells, or off balance (its crouch standing) a step further. Back up
    // from a fall it starts there too, so that one loaded then goes on as it does.
    const t = (c.crouch * COVER_CROUCH_TIME) / ENTER_COVER_TIME;
    return { point, t: offBalance(e.melee) ? t + dt / ENTER_COVER_TIME : t };
  }
  if (!loaded || c.phase !== "peek" || c.crouch <= 0) return undefined;
  // Its cover is a step further out than its crouch tells (its way out starts the step its peek
  // does, the crouch's the next): this step's way out makes that up, but off balance it takes none.
  const t = 1 - ((1 - c.crouch) * COVER_CROUCH_TIME) / EXIT_COVER_TIME;
  return { point, t: offBalance(e.melee) ? t - dt / EXIT_COVER_TIME : t };
};

export const createCoverSystem = (): System => {
  // Every gunner this system has looked at, down or not: one it meets the first time is one loaded
  // or just come (a simulation, and so this system, is made anew on a load).
  const known = new WeakSet<Entity>();
  return {
    name: "cover",
    run(ctx) {
      const dt = ctx.dt * worldTimeScale(ctx);
      for (const e of ctx.world.with("ai")) {
        const loaded = !known.has(e);
        known.add(e);
        if (down(ctx, e)) {
          if (e.cover) ctx.world.removeComponent(e, "cover");
          continue;
        }
        if (!e.cover) {
          const from = startAt(ctx, e, loaded, dt);
          if (!from) continue;
          ctx.world.addComponent(e, "cover", { pointId: from.point.id, normal: from.point.facing, low: from.point.low, t: from.t });
        }
        const c = e.cover!;
        if (offBalance(e.melee)) continue;
        const hides = hidingAt(ctx, e)?.id === c.pointId;
        c.t = hides ? Math.min(1, c.t + dt / ENTER_COVER_TIME) : Math.max(0, c.t - dt / EXIT_COVER_TIME);
        if (!hides && c.t <= 0) ctx.world.removeComponent(e, "cover");
      }
    },
  };
};
