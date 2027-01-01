import type { Rect, StaticProp } from "./builders";
import { groundY } from "./lublin/terrain";
import { SCENE_BLOCKS } from "./scene-blocks.generated";

/**
 * The game's scenes' blocks by their footprints (ADR-0115 B3c6d1e step 3): what the furniture keeps clear of
 * (`nearGame`) and what the crowd's routes keep off (`nearCrowdBlock`), baked from the scenes' props by `pnpm map:bake`
 * (`scene-blocks.generated.ts`, a test holds the table to the props). A reader near a scene's site then takes the
 * scene's blocks without making its props, which stand on the terrain all along the site: before, a piece of furniture
 * by M0's site read the terrain of every chunk under M0 (up to 370 m off the piece's chunk). Pattern: a table baked
 * with a test of equality (Make, Ninja; `crowd-reach.generated.ts`), as Unreal's World Partition bakes what a cell
 * needs of its neighbours.
 */

/** A block whose top lies more than this under the ground is buried (W-3's culvert under the terrace): it clears nothing on the surface. */
export const BURIED = 0.3;

/**
 * A block's footprints: its box along the world's axes, or, when its solid is given by prisms, a box round each of them.
 * Round the corners of a turned table's prism (G-1527), since the view's size is the unturned model's and left them out;
 * not the turned shape, as the crowd measures its gap to a box (`crowd.ts`). One box a prism and not one round them all:
 * the clinic's front wall carries its portal's two pedestals, half a metre wide each, and one box held the crowd 32 cm
 * off the whole wall (G-2310).
 */
const footprintsOf = (p: StaticProp): Rect[] => {
  if (p.view.kind !== "block") return [];
  const { x, z } = p.center;
  if (!p.prisms?.length) return [{ minX: x - p.view.size.x / 2, maxX: x + p.view.size.x / 2, minZ: z - p.view.size.z / 2, maxZ: z + p.view.size.z / 2 }];
  return p.prisms.map((q) => {
    const xs = q.points.map((c) => x + c.x);
    const zs = q.points.map((c) => z + c.z);
    return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
  });
};

/** A scene's blocks on the surface (its top no more than `BURIED` under the ground), by their footprints: what the furniture keeps clear of. */
export const surfaceBlocks = (props: readonly StaticProp[]): Rect[] =>
  props.flatMap((p) => (p.view.kind === "block" && p.center.y + p.view.size.y / 2 >= groundY(p.center.x, p.center.z) - BURIED ? footprintsOf(p) : []));

/** A scene's solid blocks by their footprints: what the crowd's routes keep off. */
export const solidBlocks = (props: readonly StaticProp[]): Rect[] => props.flatMap((p) => (p.solid ? footprintsOf(p) : []));

/** The scenes whose solid blocks the crowd keeps off (`crowd.ts`): M0 and the Old Town's; W-3 streams in a chunk of its own, Alchemia's market keeps its own room. */
export const CROWD_BLOCK_SCENES: ReadonlySet<string> = new Set(["M0", "kanal"]);

/** A scene's blocks as the table holds them: each footprint's minX, maxX, minZ, maxZ in a row. */
export interface SceneBlockRow {
  readonly surface: readonly number[];
  readonly solid: readonly number[];
}

const rects = (flat: readonly number[]): Rect[] => {
  const out: Rect[] = [];
  for (let i = 0; i + 3 < flat.length; i += 4) out.push({ minX: flat[i]!, maxX: flat[i + 1]!, minZ: flat[i + 2]!, maxZ: flat[i + 3]! });
  return out;
};

/** A scene's blocks from the baked table (by its name, `game-scenes.ts`): an error naming the fix for a scene it lacks. */
export const bakedSceneBlocks = (name: string): { readonly surface: readonly Rect[]; readonly solid: readonly Rect[] } => {
  const row = (SCENE_BLOCKS as Readonly<Record<string, SceneBlockRow>>)[name];
  if (!row) throw new Error(`scene ${name}: no blocks in scene-blocks.generated.ts, \`pnpm map:bake\` writes the table again`);
  return { surface: rects(row.surface), solid: rects(row.solid) };
};
