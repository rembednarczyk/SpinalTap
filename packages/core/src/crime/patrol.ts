import type { Vec3 } from "../math/vec3";
import { reputationTier } from "../reputation/reputation";
import type { HeatLevel } from "./heat";
import { type HeatState, heatAtLeast } from "./rules";

/*
 * Tessen's patrol cars on the street (ADR-0116 §5 point 2, stage 4): what a patrol does when it sees
 * the player, by how Tessen stands with her. The simulation decides who sees whom; these rules decide
 * what it costs. No crime and no new event: a sighting of the wanted is heat (`HeatChanged`).
 */

/** How a patrol takes her in sight: hostile (≤ −50) wants her, wary (−11..−49) keeps an eye on her, the rest let her be. */
export type PatrolReaction = "wanted" | "follow" | "none";

export const patrolReaction = (tessen: number): PatrolReaction => {
  const tier = reputationTier(tessen);
  return tier === "hostile" ? "wanted" : tier === "wary" ? "follow" : "none";
};

/** How far a patrol's crew sees a standing player (m): from a car, farther than a guard on foot (18 m). */
export const PATROL_SIGHT = 40;
/** Seconds a wary patrol slows down and keeps behind her, and after that before it does so again. */
export const PATROL_FOLLOW_SECONDS = 10;
export const PATROL_FOLLOW_REST = 60;
/** The heat a patrol seeing her brings while Tessen wants her, with no crime. */
export const WANTED_SIGHTING_HEAT: HeatLevel = 1;

/**
 * A patrol of Tessen sees her (`wantedSighting`): while Tessen is hostile, heat 1 with Tessen hunting
 * and contact where she is, as a report brings. With the heat already up nothing changes here: the
 * hunt's contact is the crime system's (the patrol counts as one of Tessen's eyes there).
 */
export const wantedSighting = (heat: HeatState, tessen: number, at: Vec3): HeatState =>
  patrolReaction(tessen) !== "wanted" || heat.level > 0 ? heat : { ...heatAtLeast(heat, WANTED_SIGHTING_HEAT), faction: "tessen", lastKnown: { ...at } };
