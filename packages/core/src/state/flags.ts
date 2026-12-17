/**
 * World facts as a sorted, duplicate-free list of strings. Sorted storage keeps
 * snapshots and state hashes stable regardless of the order flags were set in.
 */
export type Flags = readonly string[];

export const hasFlag = (flags: Flags, flag: string): boolean => flags.includes(flag);

export const setFlag = (flags: Flags, flag: string): Flags =>
  hasFlag(flags, flag) ? flags : [...flags, flag].sort();

export const killedFlag = (tag: string): string => `killed:${tag}`;

/**
 * A target taken down without a kill that counts as neutralized (decision of 13.12): a contract's
 * mark or M0's courier knocked out. Read with `dead:<key>` by whatever waits for the target; one
 * held so is woken by nobody.
 */
export const downFlag = (key: string): string => `down:${key}`;

/**
 * A body stowed for good (ADR-0119 §6, E4): the hiding place taken, never to be used again. A
 * hiding place of the content (a container, a dumpster, a locker, a freezer) is named by the spot
 * the body goes to, its floor's centre (`stowedSpotFlag`); a parked car's trunk by its place on the
 * map (`stowedTrunkFlag`, as `parked-taken:<place>`). The player's own cars keep theirs (`CarSnapshot.trunk`).
 */
export const stowedSpotFlag = (at: { readonly x: number; readonly y: number; readonly z: number }): string =>
  `stowed:${at.x.toFixed(2)},${at.y.toFixed(2)},${at.z.toFixed(2)}`;

/** A parked car's trunk taken (ADR-0119 E4): its place on the map (`parkedPlace` of the simulation). */
export const stowedTrunkFlag = (place: string): string => `stowed:trunk:${place}`;
