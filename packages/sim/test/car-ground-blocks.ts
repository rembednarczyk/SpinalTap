import type { CarGround } from "../src/world/vehicle/car-ground";

/** A block standing on level ground: its footprint (open, its edges the level ground's) and its height. */
export interface Block {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  readonly h: number;
}

/**
 * Level ground at 0 with `blocks` on it, and its highest ground in a box (`CarGround.highestIn`): the tallest
 * block whose footprint meets the box, exact, as a test floor's bound (ADR-0120 D1).
 */
export const blocksGround = (blocks: readonly Block[]): CarGround => ({
  heightAt: (x, z) => blocks.reduce((h, b) => (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 ? Math.max(h, b.h) : h), 0),
  highestIn: (x0, z0, x1, z1) => blocks.reduce((h, b) => (b.x0 < x1 && b.x1 > x0 && b.z0 < z1 && b.z1 > z0 ? Math.max(h, b.h) : h), 0),
});
