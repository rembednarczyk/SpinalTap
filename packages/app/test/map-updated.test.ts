import { afterEach, describe, expect, it } from "vitest";
import { type EntityId, type MapTileIndex, type RenderPort } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { MapTileStream, TILE_RETRY_LIMIT, openMapTiles } from "@seki/sim/map-tiles";
import { LoadingController } from "../src/controllers/loading-controller";
import { GameSession } from "../src/game-session";
import { type Fetch, fetchTilePort } from "../src/map-tiles-fetch";
import type { SessionTiles } from "../src/session-deps";
import { INDEX, LAYERS, LAYER_FILES, ROUTES, fileOf, server } from "./fixtures/tile-server";

/*
 * A new city map deployed while a game runs (ADR-0115 B3c8d4, decision of 13.12): the port takes a layer only as its
 * index lists it (B3c8d2), so a layer of the new bake fails, and without telling it from a server's error the game
 * asked again and stood on the tile it named (`stuck`) without a word. Now the port asks for the index afresh, and
 * one that lists another file there is a new map: the notice asks the player to save and reload the page. A server
 * that does not answer, or bytes spoilt on the way, stay the plain error: asked again, then named.
 */

/** Tile 1_0's `chunks` and `props` layers as the map baked anew has them, the first of the same size, and the server's index that lists them. */
const BAKED = LAYERS.chunks.replace('"targ"', '"tarh"');
const BAKED_PROPS = LAYERS.props.replace("[1,", "[3,");
const DEPLOYED: MapTileIndex = { ...INDEX, tiles: [{ ...INDEX.tiles[0]!, layers: { ...INDEX.tiles[0]!.layers, chunks: fileOf(BAKED), props: fileOf(BAKED_PROPS) } }] };
/** The new map deployed on the server: its index and the tile's layers baked anew. */
const deploy = (files: Record<string, unknown>) => Object.assign(files, { "map/index.json": DEPLOYED, "map/1_0.chunks.json": BAKED, "map/1_0.props.json": BAKED_PROPS });
/** The map's files as the server held them when the game opened its index. */
const served = (): Record<string, unknown> => ({ "map/index.json": INDEX, "map/traffic-routes.json": ROUTES, ...LAYER_FILES });
/** A frame's turn: the port's answers and the stream's settling run. */
const task = () => new Promise((r) => setTimeout(r, 0));
/** Where the game opens, beyond any tile of the server's, and where it goes, in tile 1_0. */
const FAR = { x: 5000, z: 0 };
const NEAR = { x: 330, z: 50 };

class BareRender implements RenderPort {
  readonly ids = new Set<EntityId>();
  spawn(id: EntityId) { this.ids.add(id); }
  updateTransform() {}
  despawn(id: EntityId) { this.ids.delete(id); }
  clear() { this.ids.clear(); }
  setCameraMode() {}
  attachCamera() {}
  playEffect() {}
  setAppearance() {}
}

// `openMapTiles` installs the city's tables in global slots: the other tests' city back after each.
const slots = [Symbol.for("seki.lublin-tables"), Symbol.for("seki.lublin-traffic")] as const;
const holder = globalThis as { [key: symbol]: unknown };
const before = slots.map((s) => holder[s]);
afterEach(() => slots.forEach((s, k) => (holder[s] = before[k])));

describe("a new map deployed in the session (ADR-0115 B3c8d4)", () => {
  it("the port tells a layer of a map deployed anew from bytes spoilt on the way and a server's error", async () => {
    const files = served();
    const { get, asked } = server(files);
    const port = fetchTilePort("map/", get);
    await port.index();
    const indexAsks = () => asked.filter((a) => a.url === "map/index.json").length;
    // Bytes spoilt on the way: the server's index, asked afresh, still lists the file the port holds.
    files["map/1_0.chunks.json"] = BAKED;
    await expect(port.load("1_0", "chunks")).rejects.toThrow(/the index lists \d+ B, [0-9a-f]{12}$/);
    expect([port.mapUpdated(), indexAsks()]).toEqual([false, 2]);
    // A server's error is no new map, nor is a layer of another bake while the index does not come.
    delete files["map/1_0.props.json"];
    await expect(port.load("1_0", "props")).rejects.toThrow("HTTP 404");
    delete files["map/index.json"];
    await expect(port.load("1_0", "chunks")).rejects.toThrow(/the index lists \d+ B, [0-9a-f]{12}$/);
    expect(port.mapUpdated()).toBe(false);
    // The new map deployed: its index lists the other file. Two layers failing at once ask for it once.
    deploy(files);
    const asks = indexAsks();
    const both = await Promise.allSettled([port.load("1_0", "chunks"), port.load("1_0", "props")]);
    expect(both.map((r) => r.status === "rejected" && String(r.reason))).toEqual([expect.stringContaining("(the map was deployed anew)"), expect.stringContaining("(the map was deployed anew)")]);
    expect([port.mapUpdated(), indexAsks() - asks]).toEqual([true, 1]);
    // The index read anew (the page loaded again): the new map's layers come.
    expect(await port.index()).toEqual(DEPLOYED);
    expect(port.mapUpdated()).toBe(false);
    expect(await port.load("1_0", "chunks")).toEqual(JSON.parse(BAKED));
  });

  it("a load's tiles of a map deployed anew put the notice up, a server that does not answer names the tiles to try again", async () => {
    for (const deployed of [true, false]) {
      const files = served();
      const { get } = server(files);
      // Every request for the tile's content past the open fails as the network does, unless the map was deployed.
      const net: Fetch = async (url, init) => {
        if (!deployed && url.startsWith("map/1_0.chunks")) throw new TypeError("Failed to fetch");
        return get(url, init);
      };
      const port = fetchTilePort("map/", net);
      const stream = new MapTileStream(await openMapTiles(port, FAR), port);
      if (deployed) deploy(files);
      const ui = createUiStore();
      const screens: string[] = [];
      const loading = new LoadingController({ render: new BareRender(), ui, setScreen: (s) => screens.push(s), mapUpdated: () => port.mapUpdated() });
      let started = 0;
      loading.bringTiles(NEAR, stream, () => started++);
      for (let k = 0; k < 20 && !ui.getState().loading.failed; k++) await task();
      expect({ started, screens, failed: ui.getState().loading.failed, mapUpdated: ui.getState().mapUpdated }, `deployed ${deployed}`).toEqual({ started: 0, screens: ["loading"], failed: ["1_0"], mapUpdated: deployed });
    }
  });

  it("the stream asks again and names the tile either way; only a new map raises the notice", async () => {
    for (const deployed of [true, false]) {
      const files = served();
      const { get } = server(files);
      let tries = 0;
      const net: Fetch = async (url, init) => {
        if (url.startsWith("map/1_0.chunks")) tries++;
        if (!deployed && url.startsWith("map/1_0.chunks")) return { ok: false, status: 503, json: async () => ({}), text: async () => "" };
        return get(url, init);
      };
      const port = fetchTilePort("map/", net);
      const stream = new MapTileStream(await openMapTiles(port, FAR), port);
      if (deployed) deploy(files);
      for (let k = 0; k < 600 && stream.stuck(NEAR).length === 0; k++) {
        stream.pump(NEAR);
        await task();
      }
      expect({ stuck: stream.stuck(NEAR), tries, mapUpdated: port.mapUpdated() }, `deployed ${deployed}`).toEqual({ stuck: ["1_0"], tries: TILE_RETRY_LIMIT, mapUpdated: deployed });
    }
  });

  it("the session puts the notice up while the game still plays, and over the tiles it names once they would not come", async () => {
    for (const deployed of [true, false]) {
      let stuck: string[] = [];
      const tiles: SessionTiles = { ready: () => true, holds: () => true, pump() {}, bring: async () => {}, stuck: () => stuck, holdAt: () => () => {} };
      const ui = createUiStore();
      const session = new GameSession({ render: new BareRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui, story: STORY_SOURCE, seed: () => 2024, now: () => new Date(2026, 9, 31, 20, 0), scenery: false, tiles, mapUpdated: () => deployed });
      session.newGame();
      for (let k = 0; k < 5 && session.screen !== "playing"; k++) await task();
      session.render(0);
      expect([session.screen, ui.getState().mapUpdated], `deployed ${deployed}`).toEqual(["playing", deployed]);
      stuck = ["9_0"];
      session.render(0);
      expect([session.screen, ui.getState().loading.failed, ui.getState().mapUpdated], `deployed ${deployed}`).toEqual(["loading", ["9_0"], deployed]);
    }
  });
});
