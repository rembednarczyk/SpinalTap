import type { SimContext } from "../../world/context";
import { stepSky } from "../../world/step-weather";

/**
 * How far the player's steps carry in the rain (ADR-0112 stage 3, the user's choice of 3.12: the
 * downpour drowns the steps). The hiss of the rain masks her footfalls and landings: the radius
 * an enemy hears them in (`hearNoise`, the same one Soft Steps shrinks) is multiplied by
 * `weatherHearingShare` (`hearingShareIn` in core, the same the forecast shows, ADR-0137). The
 * channel eases in and out (`weatherAt`), so the radius shrinks and grows back without a jump. The
 * weapons' noise (`alertNearbyGangers`) is not touched: a shot cuts through any rain.
 *
 * Pattern: ambient noise masking the player's sound in stealth AI (Thief's surfaces and sound
 * propagation, Splinter Cell's ambient noise level next to the player's own): here one multiplier
 * on the radius of hearing, the same for every ear, with no sound propagation and no level of the
 * player's noise against the ambient one.
 */
export const weatherHearingShare = (ctx: SimContext): number => stepSky(ctx).hearing;
