import type * as Sim from "@seki/sim";
import { describe, expect, it } from "vitest";
import type { Mesh } from "../src/babylon";
import type { Cell } from "../src/renderer/mapcity/map-cells";
import type { MapCity } from "../src/renderer/mapcity/map-city";
import type * as NullRenderer from "./fixtures/null-renderer";
import { START } from "./fixtures/tile-ghosts";

/**
 * A new game or a load clears the renderer and brings the scenery round the player back at once (G-1121): the map's
 * views that come back as they were keep their cells as built, and those that do not come back go with the next
 * frame. Before, the clear let go of the whole map city and the loading screen's first frame built the start's cells
 * anew (some 7 s under SwiftShader), after the title had built the same.
 */

/** One chunk of the start, enough for cells with ground and buildings and short to build. */
const CHUNK = "stare-miasto-0-0";

const setup = async () => {
  const sim = (await import("@seki/sim")) as typeof Sim;
  const { nullRenderer } = (await import("./fixtures/null-renderer")) as typeof NullRenderer;
  const renderer = nullRenderer();
  // Every cell due in a frame, as in a game stepped by hand.
  renderer.loading.stepped = true;
  const game = sim.WORLD_SCENERY_CATALOG;
  const catalog: Sim.SceneryCatalog = { chunks: () => game.chunks().filter((c) => c.id === CHUNK), itemsOf: (c, t) => game.itemsOf(c, t), viewId: (c, t, i) => game.viewId(c, t, i) };
  const sync = new sim.ScenerySync(renderer, catalog);
  const city = () => (renderer as unknown as { map: { current: MapCity | null } }).map.current!;
  const cells = () => [...(city() as unknown as { cells: Map<string, Cell> }).cells.values()];
  const meshes = () => cells().flatMap((c) => [c.ground, c.far, c.signs, c.water].filter((m): m is Mesh => m !== null));
  return { renderer, sync, city, cells, meshes };
};

describe("the map city through a clear of the renderer (G-1121)", () => {
  it("keeps the cells of the views that come back as they were", async () => {
    const { renderer, sync, city, cells, meshes } = await setup();
    sync.sync(START, []);
    renderer.frame(1 / 60);
    const ids = city().ids().sort((a, b) => a - b);
    const built = meshes();
    expect(cells().filter((c) => c.ground !== null).length).toBeGreaterThan(0);
    // A new game: the renderer cleared, the scenery's sync anew, the same rings round the same place.
    renderer.clear();
    sync.reset();
    sync.sync(START, []);
    expect(cells().filter((c) => c.dirty)).toEqual([]);
    renderer.frame(1 / 60);
    expect(city().ids().sort((a, b) => a - b)).toEqual(ids);
    expect(meshes()).toEqual(built);
    expect(built.filter((m) => m.isDisposed())).toEqual([]);
  });

  it("lets go of the views that do not come back with the next frame", async () => {
    const { renderer, sync, city, meshes } = await setup();
    sync.sync(START, []);
    renderer.frame(1 / 60);
    const built = meshes();
    expect(built.length).toBeGreaterThan(0);
    // A load far off: none of the chunk's views come back.
    renderer.clear();
    sync.reset();
    sync.sync({ x: START.x + 5000, z: START.z }, []);
    renderer.frame(1 / 60);
    expect(city().ids()).toEqual([]);
    expect(built.every((m) => m.isDisposed())).toBe(true);
  });
});
