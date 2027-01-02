import type { NeonSource } from "./neon-field";

/**
 * Where lanterns and curtains hang over the ground (ADR-0143, G-2152): a byte to a cell of the neons' grid, written block by block with it (`neon-field.ts`). The wet street has the strokes of their light only there
 * (`wet-beyond.ts`): the grid's own light is a shop front's, a lamp's and a sign's as well, and laid the lanterns' colours on squares without a lantern.
 */

/** So near under one of them, over the ground, a place is wholly under what hangs, and from the second on not at all (m): between two fans it is 6.5 m to the nearest lantern. */
export const NEON_HUNG = [7, 9.5] as const;

/** Adds what hangs at a source to a block of `side` cells of `step` metres from (x0, z0) on. */
export const hangOver = (hung: Float32Array, side: number, step: number, x0: number, z0: number, { x, z }: Pick<NeonSource, "x" | "z">): void => {
  const [whole, none] = NEON_HUNG;
  for (let k = 0; k < side; k++) for (let i = 0; i < side; i++) {
    const off = Math.hypot(x0 + (i + 0.5) * step - x, z0 + (k + 0.5) * step - z);
    const t = Math.min(1, Math.max(0, (none - off) / (none - whole)));
    hung[k * side + i] = Math.max(hung[k * side + i]!, t * t * (3 - 2 * t));
  }
};
