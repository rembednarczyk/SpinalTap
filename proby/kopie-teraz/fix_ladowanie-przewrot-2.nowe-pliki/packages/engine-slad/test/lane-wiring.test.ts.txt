import type { RenderPort } from "@seki/core";
import { ScenerySync, WORLD_SCENERY_CATALOG } from "@seki/sim";
import { describe, expect, it } from "vitest";
import type { BabylonRenderer } from "../src/renderer/babylon-renderer";
import { TODAY_LOOK } from "../src/npr/city-look";
import type { LanePlanner } from "../src/renderer/drones/lane-planner";
import type { MapCitySlot } from "../src/renderer/map-city-slot";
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

  it("tells the planner of the full look's curtains (ADR-0143 P3b-2), and of none without it", () => {
    const boxes = (facades: boolean) => {
      const renderer = nullRenderer({ look: { ...TODAY_LOOK, facades } }, { reference: true });
      const sync = new ScenerySync(someOf(renderer), WORLD_SCENERY_CATALOG);
      sync.sync(START, []);
      renderer.frame(1 / 60);
      const { lanes } = (renderer as unknown as { drones: { deps: { lanes: LanePlanner } } }).drones.deps;
      return JSON.stringify(lanes.plan!.patrols.air.prisms.map((p) => [p.bottom, p.top, p.ring]));
    };
    expect(boxes(true)).not.toBe(boxes(false));
  });

  it("lets go of a chunk past the rings whose views the map city drew nothing for, and of all on a clear (ADR-0115 B3c8d)", () => {
    // Every view of the start's rings: among them grounds with outlines of fewer than three points (Grodzka's, Podzamcze's).
    const renderer = nullRenderer({}, { reference: true });
    const map = (renderer as unknown as { map: MapCitySlot }).map;
    const sync = new ScenerySync(renderer, WORLD_SCENERY_CATALOG);
    sync.sync(START, []);
    const undrawn = map.held.ids().filter((id) => !map.current!.has(id));
    expect(undrawn.length).toBeGreaterThan(0);
    const theirs = new Set(undrawn.map((id) => GAME_SCENERY.locate(id)!.chunk));

    // The jump: they go with the other views of their chunks, so the planner does not read them once their tiles left.
    settle(sync, NABRZEZE);
    const held = [...map.held.chunks("far"), ...map.held.chunks("near")];
    expect(held.length).toBeGreaterThan(0);
    expect(held.filter((c) => theirs.has(c))).toEqual([]);
    expect(held.every((c) => c.startsWith("nabrzeze-"))).toBe(true);

    renderer.clear();
    sync.reset();
    sync.sync(START, []);
    renderer.clear();
    expect(map.held.ids()).toEqual([]);
    expect(map.held.chunks("far")).toEqual([]);
  });
});
