import type { Contract, Vec3 } from "@seki/core";
import { CONTRACT_SITE_SPAWNS } from "../content/district-m0";
import type { CrewOnWay } from "../content/contract-plans";
import type { SimContext } from "./context";
import { crewLimitTick, crewOnWay, targetSpot } from "./contract-plan";
import { clearSight, eyeOf } from "./hitscan";
import { LEVEL_GAP } from "./nav";

/**
 * When a crew on its way turns up (ADR-0110 §2, a raid on Oyaji). Pattern: the AI Director of
 * Left 4 Dead (Valve, M. Booth, "The AI Systems of Left 4 Dead", 2009): a wave starts when the
 * players walk into a trigger volume, with a lull before the fight, and its members are put where
 * no player sees them. Ours differs in that the points are fixed in the content (the city's places
 * stay what they are, ADR-0042) instead of picked during the run: the content puts them far enough
 * off for the lull (some 17 s of their walk), and the director only picks the moment. A limit
 * after the acceptance stands in for the director's pacing: the job does not wait for her forever.
 */

/** Where a body is looked at from her eye: its chest (`crewPoints` of the glitch scan looks the same). */
const CHEST = 1.25;
/**
 * A spawn point farther than this from her is not in her sight: the chunks between may be streamed
 * out, and a line through a chunk not loaded meets nothing (`contract-world.ts` of the scan).
 */
const SEEN_WITHIN = 100;

/** She stands within the trigger volume: near its point across the plan, and on its floor. */
const inVolume = (p: Vec3, way: CrewOnWay): boolean =>
  Math.hypot(p.x - way.near.x, p.z - way.near.z) <= way.radius && Math.abs(p.y - way.near.y) < LEVEL_GAP;

/** Does she see any of the crew's spawn points from where she stands (ADR-0110 §1)? */
const seesSpawns = (ctx: SimContext, c: Contract, eye: Vec3): boolean => {
  const points = CONTRACT_SITE_SPAWNS[c.siteId];
  for (let i = 0; i < c.targets; i++) {
    const at = targetSpot(c, i, points);
    if (!at || Math.hypot(at.x - eye.x, at.z - eye.z) > SEEN_WITHIN) continue;
    if (clearSight(ctx.world, eye, { x: at.x, y: at.y + CHEST, z: at.z })) return true;
  }
  return false;
};

/**
 * Does the job's crew on its way turn up this step: she has come near the one it comes for or the
 * limit is up, and she sees none of its points (it waits while she does). Without a crew on its way, false.
 */
export const crewArrives = (ctx: SimContext, c: Contract, startTick: number): boolean => {
  const way = crewOnWay(c);
  const limit = crewLimitTick(c, startTick);
  if (!way || limit === undefined) return false;
  const player = ctx.world.with("player").first;
  if (!player) return ctx.tick >= limit;
  if (ctx.tick < limit && !inVolume(player.position, way)) return false;
  return !seesSpawns(ctx, c, eyeOf(player));
};
