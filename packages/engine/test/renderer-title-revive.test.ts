import { ScenerySync, type SceneryCatalog, WORLD_SCENERY_CATALOG } from "@seki/sim";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { BabylonRenderer } from "../src/renderer/babylon-renderer";
import type { MapCity } from "../src/renderer/mapcity/map-city";
import { nullRenderer } from "./fixtures/null-renderer";
import { START } from "./fixtures/tile-ghosts";

/**
 * The map city the game takes over from the title (G-1121 keeps its views through the clear) is the one the game builds
 * from scratch (G-1599): the near meshes the title's camera had built and the game's does not want, the cells near by the
 * margin of having been, the detail tiles left in full, go with the game's first frame. Before, the game drew with the
 * title's: seven disabled meshes of up to 2 million vertices, the near blocks 4-7% more indices.
 */

/** The title's camera (`TITLE_VIEW` in the app): the corner of Plac Litewski, looking down the deptak. */
const EYE = { x: 146, y: 2.2, z: -49 };
const AT = { x: 232, y: 3.5, z: -64 };
/** The chunks within this of either camera (m). */
const REACH = 30;

const within = (b: { minX: number; maxX: number; minZ: number; maxZ: number }, p: { x: number; z: number }) =>
  Math.hypot(Math.max(b.minX - p.x, 0, p.x - b.maxX), Math.max(b.minZ - p.z, 0, p.z - b.maxZ)) <= REACH;

/** The phones' quality: the lightest bake that still has the near cells and blocks and the trees' detail tiles. */
const setup = (game: { x: number; z: number }) => {
  const chunks = WORLD_SCENERY_CATALOG.chunks().filter((c) => within(c.bounds, EYE) || within(c.bounds, game));
  const all = WORLD_SCENERY_CATALOG;
  const catalog: SceneryCatalog = { chunks: () => chunks, itemsOf: (c, t) => all.itemsOf(c, t), viewId: (c, t, i) => all.viewId(c, t, i) };
  const renderer = nullRenderer({}, { quality: "low" });
  renderer.loading.stepped = true;
  return { renderer, sync: new ScenerySync(renderer, catalog) };
};

const city = (r: BabylonRenderer) => (r as unknown as { map: { current: MapCity } }).map.current;

/** The map city's meshes: name, drawn or not, and for the street props' blocks their indices (the detail tiles' levels). */
const picture = (r: BabylonRenderer) =>
  city(r)
    .meshes.filter((m) => !m.isDisposed())
    .map((m) => `${m.name} ${m.isEnabled() ? "on" : "off"}${m.name.startsWith("props-") ? ` ${m.getTotalIndices()}` : ""}`)
    .sort();

/** Frames till the city has nothing left to build and the picture stays, the camera put at `at` before each (no player to follow). */
const settle = (r: BabylonRenderer, at: { x: number; y: number; z: number }) => {
  let last = "";
  for (let i = 0, still = 0; i < 50 && still < 2; i++) {
    r.rig.camera.position.set(at.x, at.y, at.z);
    r.frame(1 / 60);
    const now = picture(r).join();
    still = city(r).waiting === 0 && now === last ? still + 1 : 0;
    last = now;
  }
};

describe("the map city the game takes over from the title (G-1599)", () => {
  afterEach(() => vi.restoreAllMocks());

  // The game's camera over the player: at the start, some 170 m east of the title's (cells near by the margin of having
  // been, the trees' tiles in full), and some 40 m south-east of it, 85 m off the title's block (near by the margin of
  // having been, on the phones' 80 m) and 100 m off the block north of it (baked by the title, beyond the game's reach).
  it.each([
    ["at the start", { x: START.x, y: 1.7, z: START.z }],
    ["south-east of the start", { x: 341, y: 1.7, z: -100 }],
  ])("is the one the game builds from scratch, the player %s", (_, game) => {
    // A clock that stands still: the frames' slices are never spent and each bakes every block due, as a machine fast
    // enough would, so what a frame builds does not hang on the machine's load.
    vi.spyOn(performance, "now").mockReturnValue(0);
    const fresh = setup(game);
    fresh.sync.sync(START, []);
    settle(fresh.renderer, game);
    const want = picture(fresh.renderer);

    const { renderer, sync } = setup(game);
    renderer.rig.setReferenceView(EYE, AT);
    sync.sync(START, []);
    settle(renderer, EYE);
    expect(picture(renderer)).not.toEqual(want);
    // New game: the renderer cleared, the same scenery round the same place; a frame still from the title's camera (the
    // screen changes after the clear), then the camera on the player.
    renderer.clear();
    sync.reset();
    sync.sync(START, []);
    renderer.frame(1 / 60);
    renderer.rig.setReferenceView(null);
    settle(renderer, game);
    expect(picture(renderer)).toEqual(want);
  });
});
