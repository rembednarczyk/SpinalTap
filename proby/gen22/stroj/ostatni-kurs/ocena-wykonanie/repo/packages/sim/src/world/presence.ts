/**
 * When a keyed actor is in the world (ADR-0023): every flag of `all` is set, at least one of `any`
 * (when given) and none of `none`. Without it the actor is always there. Streaming adds and
 * removes actors as the flags change. A daily plan's variant holds by the same rule (ADR-0108).
 */
export interface Presence {
  readonly all?: readonly string[];
  readonly any?: readonly string[];
  readonly none?: readonly string[];
}

export const isPresent = (presence: Presence | undefined, flags: readonly string[]): boolean =>
  !presence ||
  ((presence.all ?? []).every((f) => flags.includes(f)) &&
    (!presence.any || presence.any.some((f) => flags.includes(f))) &&
    !(presence.none ?? []).some((f) => flags.includes(f)));
