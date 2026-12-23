/**
 * Which version of a person is drawn (the crowd trial T0): by its height on the screen, so a
 * weapon's zoom never shows a light one close. The height is counted on a screen of 1080 lines, so every device draws
 * the same versions in the same place and their costs compare. Pure.
 */

export type Level = 0 | 1 | 2 | 3;
export const LEVELS = [0, 1, 2, 3] as const;

/** The least height of L0, L1 and L2 (px of 1080): a person of 1.7 m at 8, 20 and 45 m in the game's 80 degrees. */
export const LEVEL_PIXELS = [243, 97, 43] as const;
/** A level changes only this share past its limit, each way, so nobody flickers between two. */
export const LEVEL_MARGIN = 0.15 / 2;
/** Bodies of L0 at once. */
export const NEAR_SLOTS = 8;

/** Height in pixels of 1080 of `height` m at `distance` m, for a camera with this vertical field of view (radians). */
export const pixelHeight = (height: number, distance: number, fov: number): number => (height * 540) / (Math.tan(fov / 2) * Math.max(distance, 0.1));

/** The level for a height on the screen, from the level drawn now (null: none yet). */
export const levelFor = (pixels: number, now: Level | null): Level => {
  for (const level of [0, 1, 2] as const) {
    const limit = LEVEL_PIXELS[level];
    const held = now === null ? limit : now <= level ? limit * (1 - LEVEL_MARGIN) : limit * (1 + LEVEL_MARGIN);
    if (pixels >= held) return level;
  }
  return 3;
};

/** Everyone's level: L0 for the `NEAR_SLOTS` nearest that want it, L1 for the rest of them. `out` holds the levels drawn now. */
export const chooseLevels = (pixels: readonly number[], out: (Level | null)[]): void => {
  const near: number[] = [];
  pixels.forEach((p, i) => {
    const level = levelFor(p, out[i] ?? null);
    if (level === 0) near.push(i);
    out[i] = level;
  });
  if (near.length <= NEAR_SLOTS) return;
  near.sort((a, b) => (pixels[b] as number) - (pixels[a] as number) || a - b);
  for (const i of near.slice(NEAR_SLOTS)) out[i] = 1;
};
