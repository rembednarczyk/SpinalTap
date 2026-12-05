import type { RenderPort } from "@seki/core";
import { ScenerySync, WORLD_SCENERY_CATALOG } from "@seki/sim";
import { describe, expect, it } from "vitest";
import type { BabylonRenderer } from "../src/renderer/babylon-renderer";
import { GAME_SCENERY } from "../src/renderer/scenery-held";
import { nullRenderer } from "./fixtures/null-renderer";

/**
 * The drones' and the patrols' lanes wired through the whole renderer (ADR-0115 C1, the verifier's note on #1379): the
 * views `RenderSync`'s scenery hands the `RenderPort` go to the map city, which holds their chunks (`MapCitySlot`,
 * `HeldScenery`), the planner plans from those (`LanePlanner`) and the drones fly what it planned (`DroneViews`).
 * The port passes on the views of a few chunks only, so the map city builds a handful of cells, not the city.
 */

const START = { x: 319.6, z: -64.9 };
const NABRZEZE = { x: 2690, z: 100 };
/** A chunk at the start with a canyon drone's lane and two patrols' (Grodzka, the Old Town), and one of the Nabrzeże without any. */
const PASSED = new Set(["stare-miasto-0-0", "nabrzeze-0-0"]);

/** The renderer's port, passing on the views of the chunks in `PASSED` only. */
const someOf = (renderer: BabylonRenderer): RenderPort =>
  ({
    spawn: (id, view, t) => PASSED.has(GAME_SCENERY.locate(id)?.chunk ?? "") && renderer.spawn(id, view, t),
    despawn: (id, reason) => PASSED.has(GAME_SCENERY.locate(id)?.chunk ?? "") && renderer.despawn(id, reason),
  }) as Partial<RenderPort> as RenderPort;

/** Syncs till nothing changes (two slots a sync after the first). */
const settle = (sync: ScenerySync, at: { x: number; z: number }) => {
  let before = "";
  for (let i = 0; i < 40 && before !== sync.slots().join(); i++) {
    before = sync.slots().join();
    sync.sync(at, []);
  }
};

describe("the lanes wired through the renderer (ADR-0115 C1)", () => {
  it("plans lanes from the views synced at the start, again the same after a clear, and none after the jump to the Nabrzeże", () => {
    // The reference frame plans at once (an endless slice) and holds the time, so the drones' poses compare.
    const renderer = nullRenderer({}, { reference: true });
    const sync = new ScenerySync(someOf(renderer), WORLD_SCENERY_CATALOG);
    sync.sync(START, []);
    renderer.frame(1 / 60);
    const start = renderer.stats.droneStats;
    expect(start.lanes).toBeGreaterThan(0);
    expect(start.patrolLanes).toBeGreaterThan(0);
    expect(start.drones).toBeGreaterThan(0);
    const poses = (renderer as unknown as { drones: { poses(): unknown } }).drones.poses();

    // A new game: the renderer is cleared and the first sync brings the same chunks back.
    renderer.clear();
    sync.reset();
    renderer.frame(1 / 60);
    expect(renderer.stats.droneStats.lanes).toBe(0);
    sync.sync(START, []);
    renderer.frame(1 / 60);
    expect(renderer.stats.droneStats).toEqual(start);
    expect((renderer as unknown as { drones: { poses(): unknown } }).drones.poses()).toEqual(poses);

    // The jump: the start's chunks go out of the map city and with them out of the chunks held, so no lane is left (the building
    // sites' delivery drones fly lanes of their own).
    settle(sync, NABRZEZE);
    renderer.frame(1 / 60);
    expect(renderer.stats.droneStats).toMatchObject({ lanes: 0, patrolLanes: 0, patrols: 0 });
    expect(renderer.stats.entityCount).toBeGreaterThan(0);
  });
});
