import { describe, expect, it } from "vitest";
import { type EntityId, type RenderPort, SCENERY_FAR_RADIUS, SCENERY_NEAR_RADIUS } from "@seki/core";
import { RenderSync, SCENERY_ID_BASE, Simulation, WORLD_SCENERY, WORLD_SCENERY_CATALOG, isSceneryViewId, worldSceneryId } from "../src";
import { MAP_CHUNKS } from "../src/content/lublin/sites";

/** The scenery's ids a port gets, in order. */
const spawns = (scenery: ConstructorParameters<typeof RenderSync>[1], sim: Simulation): EntityId[] => {
  const out: EntityId[] = [];
  const port = { spawn: (id: EntityId) => isSceneryViewId(id) && out.push(id), despawn: () => {}, updateTransform: () => {}, setAppearance: () => {}, attachCamera: () => {}, playEffect: () => {}, clear: () => {} } as unknown as RenderPort;
  new RenderSync(port, scenery).sync(sim.world, 0, sim.streamer.streamedOut, sim.domain);
  return out;
};

describe("the game's scenery by chunk and ring (ADR-0115)", () => {
  it("holds every view of `WORLD_SCENERY` once, in its chunk and ring, with its tile's id (ADR-0115 commit 6)", () => {
    const listed = new Map(WORLD_SCENERY.map((_, i) => [worldSceneryId(i), i]));
    const seen: number[] = [];
    for (const c of WORLD_SCENERY_CATALOG.chunks()) {
      for (const tier of ["far", "near"] as const) {
        WORLD_SCENERY_CATALOG.itemsOf(c.id, tier).forEach((s, i) => {
          const id = listed.get(WORLD_SCENERY_CATALOG.viewId(c.id, tier, i))!;
          expect(WORLD_SCENERY[id]).toBe(s);
          expect(s.chunk).toBe(c.id);
          seen.push(id);
        });
      }
    }
    expect(seen.sort((a, b) => a - b)).toEqual(WORLD_SCENERY.map((_, i) => i));
    expect(WORLD_SCENERY_CATALOG.chunks().map((c) => c.id)).toEqual(MAP_CHUNKS.map((c) => c.id));
  });

  it("gives the port at the start the views of the chunks in the rings round her, in the order of their ids", () => {
    const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
    const p = sim.world.with("player").first!.position;
    const bounds = new Map(MAP_CHUNKS.map((c) => [c.id, c.bounds]));
    const reach = (chunk: string) => {
      const b = bounds.get(chunk)!;
      return Math.hypot(Math.max(b.minX - p.x, 0, p.x - b.maxX), Math.max(b.minZ - p.z, 0, p.z - b.maxZ));
    };
    const near = (kind: string) => kind === "street-props" || kind === "vehicle";
    const today = spawns(WORLD_SCENERY, sim);
    expect(today).toEqual(WORLD_SCENERY.map((_, i) => SCENERY_ID_BASE + i));
    const rings = spawns(WORLD_SCENERY_CATALOG, sim);
    expect(rings).toEqual([...rings].sort((a, b) => a - b));
    // The list's views by their places: the same ones as the list's filtered to the rings.
    const listed = new Map(WORLD_SCENERY.map((_, i) => [worldSceneryId(i), i]));
    expect(rings.map((id) => listed.get(id)!).sort((a, b) => a - b)).toEqual(
      today.map((id) => id - SCENERY_ID_BASE).filter((i) => {
        const s = WORLD_SCENERY[i]!;
        return reach(s.chunk) <= (near(s.view.kind) ? SCENERY_NEAR_RADIUS : SCENERY_FAR_RADIUS);
      }),
    );
    // Krakowskie: all but Nabrzeże, 1.8 km off, and the furniture of Podzamcze's far corner.
    expect(rings.length).toBeGreaterThan(0.8 * today.length);
    expect(rings.length).toBeLessThan(today.length);
  });
});
