/*
 * The way out over a ladder's top (ADR-0127): from the last rung she steps onto the roof's edge,
 * pulls herself up and over and stands. The path follows the hips of Mixamo's “Climbing To Top”
 * (1.9-3.4 s of the file), so the feet in the picture keep to the rung and the roof. No randomness.
 */

/** Seconds the way out lasts: the clip's 1.5 s, played a little faster (the pull-over was 0.6 s). */
export const LADDER_TOP_TIME = 1.2;
/**
 * Share of the rise done at each tenth of the way out: the clip's hips go 13% over the roof as she
 * pulls up and sink back as the second foot comes down onto it.
 */
const LADDER_TOP_UP = [0, 0.109, 0.494, 0.81, 1.035, 1.129, 0.925, 0.929, 0.98, 1.005, 1] as const;
/** Share of the way across from the ladder to the exit at each tenth. */
const LADDER_TOP_ACROSS = [0, 0.075, 0.203, 0.304, 0.471, 0.655, 0.768, 0.868, 0.948, 0.983, 1] as const;

const along = (path: readonly number[], u: number): number => {
  const i = Math.min(9, Math.floor(u));
  return path[i]! + (path[i + 1]! - path[i]!) * (u - i);
};

/** Shares of the rise (`up`) and of the way across (`across`) done `t` seconds into the way out. */
export const ladderTopAt = (t: number): { readonly up: number; readonly across: number } => {
  const u = (Math.min(Math.max(t, 0), LADDER_TOP_TIME) / LADDER_TOP_TIME) * 10;
  return { up: along(LADDER_TOP_UP, u), across: along(LADDER_TOP_ACROSS, u) };
};
