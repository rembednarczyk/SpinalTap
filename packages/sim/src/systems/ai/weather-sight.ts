import { weatherAt } from "@seki/core";
import type { SimContext } from "../../world/context";

/**
 * How far eyes reach in the weather (ADR-0112 stage 3, the user's choice of 2.12: fog cuts sight).
 * Fog and smog thin the air: a guard's or a ganger's range of sight (its faction's, `sightLine`)
 * is multiplied by `weatherSightShare`, down to `FOG_SIGHT_LOSS` less in full fog and
 * `SMOG_SIGHT_LOSS` less in full smog, never under `LEAST_SIGHT_SHARE`. The channels ease in and
 * out (`weatherAt`), so the range shrinks and grows back without a jump. Close by (`near`) sight is
 * as ever: fog hides a figure across the square, not one at arm's length.
 *
 * Pattern: visibility as a light-level/obscurance modifier on AI perception, as stealth games read
 * darkness and fog (Thief's light gem, Splinter Cell): one multiplier on the detection range, the
 * same for every eye, rather than per-ray fog density.
 */
export const FOG_SIGHT_LOSS = 0.5;
export const SMOG_SIGHT_LOSS = 0.3;
export const LEAST_SIGHT_SHARE = 0.4;

/** The share of the clear-air range of sight in fog `fog` and smog `smog` (both 0–1). */
export const sightShareIn = (fog: number, smog: number): number => Math.max(LEAST_SIGHT_SHARE, 1 - FOG_SIGHT_LOSS * fog - SMOG_SIGHT_LOSS * smog);

const memo = new WeakMap<SimContext, { readonly tick: number; readonly share: number }>();

/** The share of the range of sight this step's weather leaves (`sightShareIn`), read once a step. */
export const weatherSightShare = (ctx: SimContext): number => {
  const known = memo.get(ctx);
  if (known && known.tick === ctx.tick) return known.share;
  const w = weatherAt(ctx.seed, ctx.state.domain.clock);
  const share = sightShareIn(w.fog, w.smog);
  memo.set(ctx, { tick: ctx.tick, share });
  return share;
};
