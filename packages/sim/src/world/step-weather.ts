import { type Sky, type Weather, skyAt } from "@seki/core";
import type { SimContext } from "./context";

const memo = new WeakMap<SimContext, { readonly tick: number; readonly sky: Sky }>();

/**
 * The sky over the city this step and what it leaves of the senses (`skyAt` of the run's seed and
 * the game clock, ADR-0112, the same the wait window's forecast reads ahead, ADR-0137), read once
 * a step for every rule that reads it: the sight in fog, the steps in the rain, the crowd that
 * goes under a roof.
 */
export const stepSky = (ctx: SimContext): Sky => {
  const known = memo.get(ctx);
  if (known && known.tick === ctx.tick) return known.sky;
  const sky = skyAt(ctx.seed, ctx.state.domain.clock);
  memo.set(ctx, { tick: ctx.tick, sky });
  return sky;
};

/** This step's weather. */
export const stepWeather = (ctx: SimContext): Weather => stepSky(ctx).weather;
