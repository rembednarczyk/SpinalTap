import type * as Sim from "@seki/sim";
import { describe, expect, it } from "vitest";
import type { Cell } from "../src/renderer/mapcity/map-cells";
import type { MapCity } from "../src/renderer/mapcity/map-city";
import { START_REACH } from "../src/renderer/renderer-loading";
import type * as NullRenderer from "./fixtures/null-renderer";
import { START } from "./fixtures/tile-ghosts";

/**
 * The title's backdrop builds only the map city's cells within `START_REACH` of its camera (G-1121, decision of 18.12):
 * before, its first frame built every cell round the player at once (16-19 s of one task under SwiftShader), a third of
 * them beyond what the fixed camera draws. The rest stream in during the game, in the frames' slices.
 */

/** The title's camera (`TITLE_VIEW` in the app): the corner of Plac Litewski, looking down the deptak. */
const EYE = { x: 146, y: 2.2, z: -49 };
const AT = { x: 232, y: 3.5, z: -64 };
/** A chunk under the title's camera, and one in the player's near ring some 800 m east of it. */
const CHUNKS = ["krakowskie-1-0", "podzamcze-2-0"];

/** The Lublin preview's view `gora` and its far plane (`lublin-preview/preview-main.ts`). */
const PREVIEW_EYE = { x: 300, y: 520, z: -560 };
const PREVIEW_AT = { x: 380, y: 0, z: -20 };
const PREVIEW_FAR = 1500;

const from = (c: Cell, eye: { x: number; z: number }) => Math.hypot(Math.max(c.bounds.minX - eye.x, 0, eye.x - c.bounds.maxX), Math.max(c.bounds.minZ - eye.z, 0, eye.z - c.bounds.maxZ));
const away = (c: Cell) => from(c, EYE);

describe("the map city behind the title (G-1121)", () => {
  it("builds the cells within the title camera's reach, and the rest in the game's frames", async () => {
    const sim = (await import("@seki/sim")) as typeof Sim;
    const { nullRenderer } = (await import("./fixtures/null-renderer")) as typeof NullRenderer;
    const renderer = nullRenderer();
    const game = sim.WORLD_SCENERY_CATALOG;
    const catalog: Sim.SceneryCatalog = { chunks: () => game.chunks().filter((c) => CHUNKS.includes(c.id)), itemsOf: (c, t) => game.itemsOf(c, t), viewId: (c, t, i) => game.viewId(c, t, i) };
    const sync = new sim.ScenerySync(renderer, catalog);
    const cells = () => [...((renderer as unknown as { map: { current: MapCity } }).map.current as unknown as { cells: Map<string, Cell> }).cells.values()];
    renderer.rig.setReferenceView(EYE, AT);
    sync.sync(START, []);
    renderer.frame(1 / 60);
    const near = cells().filter((c) => away(c) <= START_REACH);
    const beyond = cells().filter((c) => away(c) > START_REACH);
    expect(near.length).toBeGreaterThan(0);
    expect(beyond.length).toBeGreaterThan(0);
    expect(near.filter((c) => c.dirty)).toEqual([]);
    expect(beyond.filter((c) => !c.dirty).map((c) => c.key)).toEqual([]);
    // Still the title: a frame more builds none beyond.
    renderer.frame(1 / 60);
    expect(beyond.filter((c) => !c.dirty).map((c) => c.key)).toEqual([]);
    // The game: the camera follows the player again and the cells beyond stream in, a slice of each frame.
    renderer.rig.setReferenceView(null);
    for (let i = 0; i < beyond.length && cells().some((c) => c.dirty); i++) renderer.frame(1 / 60);
    expect(cells().filter((c) => c.dirty).map((c) => c.key)).toEqual([]);
  });

  it("builds a fixed camera's cells as far as its far plane draws: the Lublin preview's 1500 m", async () => {
    const sim = (await import("@seki/sim")) as typeof Sim;
    const { nullRenderer } = (await import("./fixtures/null-renderer")) as typeof NullRenderer;
    const renderer = nullRenderer();
    const game = sim.WORLD_SCENERY_CATALOG;
    const catalog: Sim.SceneryCatalog = { chunks: () => game.chunks().filter((c) => CHUNKS.includes(c.id)), itemsOf: (c, t) => game.itemsOf(c, t), viewId: (c, t, i) => game.viewId(c, t, i) };
    const sync = new sim.ScenerySync(renderer, catalog);
    const cells = () => [...((renderer as unknown as { map: { current: MapCity } }).map.current as unknown as { cells: Map<string, Cell> }).cells.values()];
    // The preview's view over the city (`gora` in `lublin-preview`): its camera draws to 1500 m and is set every frame.
    renderer.rig.camera.maxZ = PREVIEW_FAR;
    renderer.rig.setReferenceView(PREVIEW_EYE, PREVIEW_AT);
    sync.sync(START, []);
    const seen = () => cells().filter((c) => from(c, PREVIEW_EYE) <= PREVIEW_FAR);
    expect(seen().filter((c) => from(c, PREVIEW_EYE) > START_REACH).length).toBeGreaterThan(0);
    for (let i = 0; i < cells().length && seen().some((c) => c.dirty); i++) {
      renderer.rig.setReferenceView(PREVIEW_EYE, PREVIEW_AT);
      renderer.frame(1 / 60);
    }
    expect(seen().filter((c) => c.dirty).map((c) => c.key)).toEqual([]);
  });
});
