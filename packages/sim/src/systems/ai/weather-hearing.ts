import { weatherAt } from "@seki/core";
import type { SimContext } from "../../world/context";

/**
 * How far the player's steps carry in the rain (ADR-0112 stage 3, the user's choice of 3.12: the
 * downpour drowns the steps). The hiss of the rain masks her footfalls and landings: the radius
 * an enemy hears them in (`hearNoise`, the same one Soft Steps shrinks) is multiplied by
 * `weatherHearingShare`, 1 − `RAIN_HUSH` · √rain of the weather's precipitation channel: some
 * ×0.85 in a drizzle (0.1), ×0.66 in the rain (0.45), ×0.54 in a storm's downpour (0.85), ×0.5 in
 * the hardest. The square root lets the first drops count most, as the hiss is loud long before
 * the rain is heavy (loudness grows slower than the rain's rate, Stevens' power law). The channel
 * eases in and out (`weatherAt`), so the radius shrinks and grows back without a jump. The
 * weapons' noise (`alertNearbyGangers`) is not touched: a shot cuts through any rain.
 *
 * Pattern: ambient noise masking the player's sound in stealth AI (Thief's surfaces and sound
 * propagation, Splinter Cell's ambient noise level next to the player's own): here one multiplier
 * on the radius of hearing, the same for every ear, with no sound propagation and no level of the
 * player's noise against the ambient one.
 */
export const RAIN_HUSH = 0.5;

/** The share of the dry radius of hearing in rain `rain` (0–1, `Weather.rain`). */
export const hearingShareIn = (rain: number): number => 1 - RAIN_HUSH * Math.sqrt(Math.min(1, Math.max(0, rain)));

const memo = new WeakMap<SimContext, { readonly tick: number; readonly share: number }>();

/** The share of the radius of hearing this step's rain leaves (`hearingShareIn`), read once a step. */
export const weatherHearingShare = (ctx: SimContext): number => {
  const known = memo.get(ctx);
  if (known && known.tick === ctx.tick) return known.share;
  const share = hearingShareIn(weatherAt(ctx.seed, ctx.state.domain.clock).rain);
  memo.set(ctx, { tick: ctx.tick, share });
  return share;
};
