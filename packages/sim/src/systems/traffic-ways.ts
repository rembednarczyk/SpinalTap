/**
 * Points of vehicles' ways ahead read against each other (`traffic-yield`'s `onItsWay` and
 * crossing rule, `traffic-spawn`'s `crowded`): plain loops, no arrays nor closures made on the hot path (ADR-0133 P2b2).
 */
type Pt = { x: number; z: number };

/** How far apart two places are on the map (m). */
export const flat = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * `Math.hypot` of the two legs `>= d`, read from one axis first: `Math.hypot` is never under the larger of its two
 * legs, so a leg as long as `d` decides it without the root (the same answer, a cheaper question).
 */
export const apart = (a: Pt, b: Pt, d: number): boolean =>
  Math.abs(a.x - b.x) >= d || Math.abs(a.z - b.z) >= d || Math.hypot(a.x - b.x, a.z - b.z) >= d;

/**
 * Do two vehicles' ways ahead come within `gap` of each other? The crossing rule reads both ways
 * as straight lines; on a junction's arc (ADR-0055) a stopped vehicle on the lane beside the one
 * being turned into lies across that line, but not across the way.
 */
export const waysMeet = (a: readonly Pt[], b: readonly Pt[], gap: number): boolean => {
  for (const p of a) if (!clearOfAll(p, b, gap)) return true;
  return false;
};

/** Is `p` apart from every point of `pts` by `d` (`apart`), read in a plain loop on the hot path? */
export const clearOfAll = (p: Pt, pts: readonly Pt[], d: number): boolean => {
  for (const q of pts) if (!apart(p, q, d)) return false;
  return true;
};
