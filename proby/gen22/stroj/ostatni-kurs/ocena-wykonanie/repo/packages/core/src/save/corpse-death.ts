/**
 * How a character died (ADR-0119 §1): what dealt the blow that killed it. `shot` a bullet (a
 * deflected one too), `melee` a blow of a fist or a blade, `takedown` a lethal takedown, `struck`
 * a car (its front or a wheel), `fall` a fall from a height, `blast` a charge's explosion, `hack`
 * a quickhack; `stowed` shut in a hiding place knocked out (ADR-0119 E4: a freezer, a trunk);
 * `unknown` anything that did not say.
 */
export type CorpseCause = "shot" | "melee" | "takedown" | "struck" | "fall" | "blast" | "hack" | "stowed" | "unknown";

/** Every cause, in the order of the type: what a saved body's `death.cause` may be. */
export const CORPSE_CAUSES: readonly CorpseCause[] = ["shot", "melee", "takedown", "struck", "fall", "blast", "hack", "stowed", "unknown"];

/**
 * A corpse's death (ADR-0119 §1, v56), only on the dead: its cause, the step it died at (what puts
 * it in the queue of the interim cap, oldest out first) and whether the player dealt it (whether
 * its finding is a crime of hers, `body-watch`).
 */
export interface CorpseDeath {
  readonly cause: CorpseCause;
  readonly tick: number;
  readonly byPlayer: boolean;
}
