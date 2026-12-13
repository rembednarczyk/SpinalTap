import { CORPSE_POOL } from "@seki/core";
import type { System } from "../world/context";
import { clearCorpses } from "../world/corpses";
import { inPlayerView } from "./crime-system";

/** Steps between looks at the corpses (a look may cast a ray per corpse weighed): a quarter of a second, and at each death. */
const LOOK_STEPS = 15;

/**
 * Clears corpses away (ADR-0119 §3, stage E2) by distance, round a fight and in the whole region,
 * never before her eyes but past a minute over a limit (`clearCorpses`). After the death system, so
 * a corpse of this step is weighed in it; the pool follows the performance setting (`corpsePool`).
 */
export const corpseSystem: System = {
  name: "corpses",
  run(ctx) {
    // A corpse of this step is weighed at once, so a fight never holds more than its limit out of sight.
    if (ctx.tick % LOOK_STEPS !== 0 && !ctx.world.with("downed").entities.some((e) => e.downed.death?.tick === ctx.tick)) return;
    const player = ctx.session.gameOver ? undefined : ctx.world.with("player").first;
    const sight = { player: player?.position ?? null, sees: (p: Parameters<typeof inPlayerView>[2]) => (player ? inPlayerView(ctx, player, p) : false) };
    clearCorpses(ctx, sight, ctx.corpsePool ?? CORPSE_POOL);
  },
};
