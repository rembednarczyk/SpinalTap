/**
 * The rules that clear corpses away (ADR-0119 §3, stage E2), as the user's rule of 6.12 sets
 * them: the simulation drops a body once the player is this far from it and it is out of sight,
 * keeps at most so many round a fight and in the whole region, and never makes one vanish before
 * her eyes but past a minute over the limit, when it sinks into the ground.
 */

/** Metres (on the ground) past which a corpse out of sight goes. */
export const CORPSE_FAR = 45;

/** Metres past which a corpse goes, in sight or not: the reach characters are drawn to. */
export const CORPSE_SEEN_MAX = 60;

/** Most corpses round one of them (`CORPSE_LOCAL_RADIUS`): a fight in the street. */
export const CORPSE_LOCAL = 10;

/** Metres round a corpse that the local limit counts. */
export const CORPSE_LOCAL_RADIUS = 25;

/** Most corpses in the world on a computer. */
export const CORPSE_POOL = 32;

/** Most corpses in the world on the "low" performance setting (a phone). */
export const CORPSE_POOL_LOW = 24;

/** Seconds a limit may be over with every corpse in sight before the oldest sinks in sight. */
export const CORPSE_IN_VIEW_SECONDS = 60;
