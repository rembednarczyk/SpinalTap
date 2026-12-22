import type { GroundPlan } from "../../world/ground-plan";
import { GROUND_PLAN_TABLE } from "./ground-plan.generated";

/**
 * What the simulation's ground knows of all the city's chunks without reading them (ADR-0115 B3c6d1), baked by
 * `pnpm map:bake` (`baked-terrain.test.ts`) from the chunks' terrain and decks: whether any has terrain, its highest
 * point and finest cell, and each deck's chunk, box and kind in the chunks' order. The ground then reads a chunk's
 * terrain and decks when a lookup first comes to it, so the world is set up over the tiles round the player alone.
 */
export interface GroundPlanTable {
  readonly hasTerrain: boolean;
  readonly maxHeight: number;
  readonly rayStep: number;
  /** Each deck once: its chunk's id, its box (minX, maxX, minZ, maxZ) and 1 for a flight hung off a bridge. */
  readonly decks: readonly (readonly [string, number, number, number, number, 0 | 1])[];
}

/** The plan of `table` over the chunks given in the city's order (a deck's chunk by its index among them). */
export const groundPlanOf = (table: GroundPlanTable, chunks: readonly { readonly id: string }[]): GroundPlan => {
  const at = new Map(chunks.map((c, i) => [c.id, i]));
  return {
    hasTerrain: table.hasTerrain,
    maxHeight: table.maxHeight,
    rayStep: table.rayStep,
    decks: table.decks.map(([id, minX, maxX, minZ, maxZ, flight]) => {
      const chunk = at.get(id);
      if (chunk === undefined) throw new Error(`the ground's plan: no chunk ${id} among the chunks given (\`pnpm map:bake\` writes the plan again)`);
      return { chunk, box: { minX, maxX, minZ, maxZ }, flight: flight === 1 };
    }),
  };
};

/** The table of a plan made of the chunks themselves: what the bake writes. */
export const groundPlanTable = (plan: GroundPlan, chunks: readonly { readonly id: string }[]): GroundPlanTable => ({
  hasTerrain: plan.hasTerrain,
  maxHeight: plan.maxHeight,
  rayStep: plan.rayStep,
  decks: plan.decks.map((d) => [chunks[d.chunk]!.id, d.box.minX, d.box.maxX, d.box.minZ, d.box.maxZ, d.flight ? 1 : 0] as const),
});

/** The city's plan over its chunks. */
export const cityGroundPlan = (chunks: readonly { readonly id: string }[]): GroundPlan => groundPlanOf(GROUND_PLAN_TABLE, chunks);
