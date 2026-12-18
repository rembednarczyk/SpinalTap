import { describe, expect, it } from "vitest";
import { ROOM_DETAIL_SHAPES, type StreetPropItem } from "@seki/core";
import { BRAMA_DETAIL } from "../src/content/brama-detail";
import { CAR_WASH_DETAIL } from "../src/content/car-wash-detail";
import { WORLD_CHUNKS, chunkAt } from "../src/content/world-map";
import { groundY, surfaceY } from "../src/content/lublin/terrain";

/*
 * G-1490: a scene's room-detail model only drawn (no solid of the simulation where it stands) lies on the drawn paving,
 * which stands 8 to 10 cm over the ground where the street lifts it (`surfaceLiftAt`): the wash's wet floor, the
 * grate and the mat are a centimetre or two thick, so on the ground they sat whole in it. A model drawn over a solid
 * stands on the ground with it, as the furniture does (#1821, G-1479). The models fixed to a wall or a jamb (the
 * neon's box, the scanner) hang off the building, not the paving, and stay as they are.
 */

const keyOf = (i: StreetPropItem): string => ROOM_DETAIL_SHAPES[i.variant]!.key;
const modelsOf = (items: readonly StreetPropItem[], keys: readonly string[]) =>
  keys.map((key) => {
    const found = items.filter((i) => i.prop === "room-detail" && keyOf(i) === key);
    expect(found, key).toHaveLength(1);
    return found[0]!;
  });

/** Whether a solid of the chunk's content stands under the point (its box or its prisms' corners round it). */
const overSolid = (x: number, z: number): boolean => {
  const c = chunkAt(x, z, WORLD_CHUNKS)!;
  return [...c.props, ...(c.street ?? []), ...(c.rooms ?? [])].some((p) => {
    if (!p.solid) return false;
    const pts = p.prisms?.flatMap((q) => q.points.map((g) => ({ x: p.center.x + g.x, z: p.center.z + g.z })));
    if (pts && pts.length > 0) return x >= Math.min(...pts.map((q) => q.x)) && x <= Math.max(...pts.map((q) => q.x)) && z >= Math.min(...pts.map((q) => q.z)) && z <= Math.max(...pts.map((q) => q.z));
    if (p.view.kind !== "block") return false;
    return Math.abs(x - p.center.x) <= p.view.size.x / 2 && Math.abs(z - p.center.z) <= p.view.size.z / 2;
  });
};

describe("the scenes' drawn models on the paving (G-1490)", () => {
  it.each([
    ["car-wash", CAR_WASH_DETAIL, ["rd-cw-bay", "rd-cw-courier"], ["rd-cw-gantry", "rd-cw-machine", "rd-cw-chem", "rd-cw-pay"]],
    ["brama", BRAMA_DETAIL, ["rd-bk-behind", "rd-bk-booth", "rd-bk-doorway", "rd-bk-grate"], ["rd-bk-dumpster"]],
  ] as const)("%s lays each model only drawn on the paving and stands each over a solid on the ground", (_name, items, drawn, solid) => {
    for (const i of modelsOf(items, drawn)) {
      // The paving stands over the ground here, so a model on the ground would sit in it.
      expect(surfaceY(i.x, i.z) - groundY(i.x, i.z), keyOf(i)).toBeGreaterThan(0.01);
      expect(i.y, `${keyOf(i)} at ${i.x},${i.z}`).toBeCloseTo(surfaceY(i.x, i.z), 3);
    }
    for (const i of modelsOf(items, solid)) {
      expect(overSolid(i.x, i.z), `${keyOf(i)} over its solid`).toBe(true);
      expect(i.y, `${keyOf(i)} at ${i.x},${i.z}`).toBeCloseTo(groundY(i.x, i.z), 3);
    }
  });
});
