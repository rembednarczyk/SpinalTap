import type { RenderPort } from "@seki/core";
import type * as Sim from "@seki/sim";
import { LUBLIN_CHUNKS } from "@seki/sim/lublin";
import { afterEach, describe, expect, it } from "vitest";
import type * as Match from "../src/renderer/mapcity/landmarks/match";
import type * as MapBuilding from "../src/renderer/mapcity/map-building";
import type * as StepsOsm from "../src/renderer/mapcity/steps-osm";
import type * as UtilityPoles from "../src/renderer/mapcity/utility-poles";
import type * as Robodogs from "../src/renderer/mapcity/robodogs";
import type * as SiteDrones from "../src/renderer/mapcity/construction/site-drones";
import { cellBounds, cellKey } from "../src/renderer/mapcity/map-index";
import { PROP_BLOCK } from "../src/renderer/mapcity/prop-shapes";
import type * as NullRenderer from "./fixtures/null-renderer";
import { NOT_LOADED, QUAY, START, ghostsRound, restoreCity } from "./fixtures/tile-ghosts";

/**
 * The renderer over the tiles round the start (ADR-0115 B3c3): with the quay's tiles out, the renderer made, the
 * scenery of the start's rings handed to it and its first frame drawn read no chunk of them. The map city's readers of
 * the map data (the recipes' parts, bell towers, towers, walls and roofs on posts, the places of remembrance, the
 * utility poles' streets, the runs of steps) read the chunks round what they draw; asked about a place on the quay,
 * they read its chunks, which are not in. The renderer works with the ghosts shut, the simulation's part between its
 * calls with them open: its parked cars and its traffic still read every tile (B3c4, B3c5). The catalog holds two
 * chunks of the start's rings only, which have every kind the readers read (the Old Town's recipe parts, towers, runs of
 * steps and stumbling stones; Podzamcze's utility poles, roofs on posts and steps), to keep the frame short; the probe
 * of the whole start is in ADR-0115.
 */

const PASSED = new Set(["stare-miasto-0-0", "podzamcze-1-0"]);

/** Syncs till nothing changes. */
const settle = (sync: Sim.ScenerySync, at: { x: number; z: number }) => {
  let before: string | null = null;
  for (let i = 0; i < 40 && before !== sync.slots().join(); i++) {
    before = sync.slots().join();
    sync.sync(at, []);
  }
};

/** A building of the quay and a band of steps' place on it, from the city's data. */
const QUAY_BUILDING = LUBLIN_CHUNKS.find((c) => c.id === "nabrzeze-0-0")!.buildings[0]!;
const QUAY_RING = [
  { x: QUAY.x, z: QUAY.z },
  { x: QUAY.x + 3, z: QUAY.z },
  { x: QUAY.x + 3, z: QUAY.z + 1.2 },
  { x: QUAY.x, z: QUAY.z + 1.2 },
];

afterEach(restoreCity);

describe("the renderer over the tiles round the start (ADR-0115 B3c3)", () => {
  it("draws the start's scenery reading no chunk of the quay's tiles; its readers read them for a place there", async () => {
    const ghosts = ghostsRound(START);
    expect([...ghosts.out].sort()).toEqual(["nabrzeze-0-0", "nabrzeze-0-1", "nabrzeze-1-0", "nabrzeze-1-1"]);
    const sim = (await import("@seki/sim")) as typeof Sim;
    const { nullRenderer } = (await import("./fixtures/null-renderer")) as typeof NullRenderer;
    const renderer = ghosts.shutFor(() => nullRenderer());
    const game = sim.WORLD_SCENERY_CATALOG;
    const catalog: Sim.SceneryCatalog = { chunks: () => game.chunks().filter((c) => PASSED.has(c.id)), itemsOf: (c, t) => game.itemsOf(c, t), viewId: (c, t, i) => game.viewId(c, t, i) };
    let views = 0;
    const port = {
      spawn: (...a: Parameters<RenderPort["spawn"]>) => (views++, ghosts.shutFor(() => renderer.spawn(...a))),
      despawn: (...a: Parameters<RenderPort["despawn"]>) => ghosts.shutFor(() => renderer.despawn(...a)),
    } as Partial<RenderPort> as RenderPort;
    settle(new sim.ScenerySync(port, catalog), START);
    ghosts.shutFor(() => renderer.frame(1 / 60));
    expect(views).toBeGreaterThan(500);
    expect(ghosts.reads).toEqual([]);

    // The same modules asked about the quay read its chunks.
    ghosts.shut();
    const match = (await import("../src/renderer/mapcity/landmarks/match")) as typeof Match;
    const [x, z, n] = [QUAY_BUILDING.x, QUAY_BUILDING.z, QUAY_BUILDING.outline.length / 2];
    for (const read of [() => match.landmarkAt(x, z, n), () => match.bellTowersAt(x, z, n), () => match.towerAt(x, z, n), () => match.wallAt(x, z, n), () => match.canopyAt(x, z, n)]) expect(read).toThrow(NOT_LOADED);
    const poles = (await import("../src/renderer/mapcity/utility-poles")) as typeof UtilityPoles;
    expect(() => poles.streetKindAt(QUAY.x, QUAY.z)).toThrow(NOT_LOADED);
    const steps = (await import("../src/renderer/mapcity/steps-osm")) as typeof StepsOsm;
    expect(() => steps.osmStepCount(QUAY_RING)).toThrow(NOT_LOADED);
    const building = (await import("../src/renderer/mapcity/map-building")) as typeof MapBuilding;
    expect(() => building.remembranceNear(QUAY_RING)).toThrow(NOT_LOADED);
  });
});

/*
 * The renderer's readers of the whole city's lists over the tiles in (ADR-0115 B3c6d3b): the gateways' dogs of a block
 * (`gateDogsIn`) and the building sites' drone lanes (`siteDroneLanes`) read the chunks whose content is in alone. With
 * the quay's tiles alone in, a block of the Old Town has no dog and the sites of Krakowskie no lane, and nothing off the
 * tiles is read; once those tiles come in, they have what the whole city gives (the smoke over the start's tiles stood
 * on `gateDogs`, which read every passage of the city).
 */
describe("the renderer's lists of the whole city over the tiles in (ADR-0115 B3c6d3b)", () => {
  it("reads the gateways and the building sites of the tiles in alone, the others' once they come in", async () => {
    const ghosts = ghostsRound(QUAY);
    const dogs = (await import("../src/renderer/mapcity/robodogs")) as typeof Robodogs;
    const sites = (await import("../src/renderer/mapcity/construction/site-drones")) as typeof SiteDrones;
    // Brama Krakowska's block, off the quay's tiles.
    const gate = cellBounds(cellKey(487, -87.2, PROP_BLOCK), PROP_BLOCK);
    expect(ghosts.shutFor(() => [dogs.gateDogsIn(gate), sites.siteDroneLanes()])).toEqual([[], []]);
    expect(ghosts.reads).toEqual([]);
    ghosts.enter();
    const all = dogs.gateDogs();
    expect(dogs.gateDogsIn(gate)).toEqual(all.filter((d) => d.at.x >= gate.minX && d.at.x < gate.maxX && d.at.z >= gate.minZ && d.at.z < gate.maxZ));
    expect(dogs.gateDogsIn(gate).length).toBeGreaterThan(0);
    expect(sites.siteDroneLanes().length).toBeGreaterThan(0);
  });
});
