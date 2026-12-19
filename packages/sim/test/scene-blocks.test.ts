import { describe, expect, it } from "vitest";
import type { Rect } from "../src/content/builders";
import { GAME_SCENES } from "../src/content/game-scenes";
import { groundY } from "../src/content/lublin/terrain";
import { BURIED, CROWD_BLOCK_SCENES, bakedSceneBlocks } from "../src/content/scene-blocks";

/*
 * A turned block's footprint (G-1527): a block whose solid is given by prisms (Tetsu's table, turned ~141° with its
 * model) stands on the ground by those prisms, so each of their corners lies in the baked footprint the crowd keeps off
 * and the furniture keeps clear of. Before, the footprint was the view's box along the world's axes and the table's
 * corners stuck out of it.
 */

const EPS = 1e-6;
const inside = (rs: readonly Rect[], x: number, z: number): boolean => rs.some((r) => x >= r.minX - EPS && x <= r.maxX + EPS && z >= r.minZ - EPS && z <= r.maxZ + EPS);

describe("a scene's block footprints hold its turned solids (G-1527)", () => {
  it("each prism corner of a block lies in the baked footprints", () => {
    const out: string[] = [];
    let checked = 0;
    for (const s of GAME_SCENES) {
      const baked = bakedSceneBlocks(s.name);
      for (const p of s.props) {
        if (p.view.kind !== "block" || !p.prisms) continue;
        const onSurface = p.center.y + p.view.size.y / 2 >= groundY(p.center.x, p.center.z) - BURIED;
        const lists: [string, readonly Rect[]][] = [];
        if (onSurface) lists.push(["surface", baked.surface]);
        if (p.solid && CROWD_BLOCK_SCENES.has(s.name)) lists.push(["solid", baked.solid]);
        for (const [kind, rs] of lists)
          for (const q of p.prisms)
            for (const { x: px, z: pz } of q.points) {
              checked++;
              const x = p.center.x + px;
              const z = p.center.z + pz;
              if (!inside(rs, x, z)) out.push(`${s.name} ${kind} (${x.toFixed(2)}, ${z.toFixed(2)})`);
            }
      }
    }
    expect(checked, "the scenes hold blocks with prisms (Tetsu's table)").toBeGreaterThan(0);
    expect(out, "corners of turned blocks outside their footprint: `pnpm map:bake` after `footprintOf`").toEqual([]);
  });
});
