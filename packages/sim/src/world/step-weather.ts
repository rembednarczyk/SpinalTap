import { type Weather, weatherAt } from "@seki/core";
import type { SimContext } from "./context";

const memo = new WeakMap<SimContext, { readonly tick: number; readonly weather: Weather }>();

/**
 * The sky over the city this step (`weatherAt` of the run's seed and the game clock, ADR-0112),
 * read once a step for every rule that reads it: the sight in fog, the steps in the rain, the
 * crowd that goes under a roof.
 */
export const stepWeather = (ctx: SimContext): Weather => {
  const known = memo.get(ctx);
  if (known && known.tick === ctx.tick) return known.weather;
  const weather = weatherAt(ctx.seed, ctx.state.domain.clock);
  memo.set(ctx, { tick: ctx.tick, weather });
  return weather;
};
