import type { Entity } from "./components";

/** Seconds an AI looks around for whoever it lost or was hurt by before it goes back to its post (ADR-0029). */
export const SEARCH_SECONDS = 6;

/**
 * Hurt by something it cannot see, or by someone who is not Seki (G-1968), or in earshot of another
 * side's shot (G-2024): it looks around where it stands, knowing nothing of where she is (seeing her
 * alerts it). One fighting already fights on, one knocked out is told nothing (ADR-0065).
 */
export const lookAround = (e: Entity): void => {
  if (!e.ai || e.ai.alerted || e.unconscious) return;
  e.ai.lastKnown = { ...e.position };
  e.ai.search = SEARCH_SECONDS;
};
