import type { SimContext } from "../../world/context";
import { stepSky } from "../../world/step-weather";

/**
 * How far eyes reach in the weather (ADR-0112 stage 3, the user's choice of 2.12: fog cuts sight).
 * Fog and smog thin the air: a guard's or a ganger's range of sight (its faction's, `sightLine`)
 * is multiplied by `weatherSightShare` (`sightShareIn` in core, the same the forecast shows,
 * ADR-0137). The channels ease in and out (`weatherAt`), so the range shrinks and grows back
 * without a jump. Close by (`near`) sight is as ever: fog hides a figure across the square, not
 * one at arm's length.
 *
 * Pattern: visibility as a light-level/obscurance modifier on AI perception, as stealth games read
 * darkness and fog (Thief's light gem, Splinter Cell): one multiplier on the detection range, the
 * same for every eye, rather than per-ray fog density.
 */
export const weatherSightShare = (ctx: SimContext): number => stepSky(ctx).sight;
