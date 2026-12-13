import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { MapTileStream, openMapTiles } from "@seki/sim/map-tiles";
import { lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";
import { setTrafficSource, trafficSource } from "../../sim/src/content/lublin/traffic-slot";
import { QUAY, START } from "../../sim/test/fixtures/tile-registry";
import type { BabylonRenderer } from "../../engine/src/renderer/babylon-renderer";
import type { GameSession } from "../src/game-session";
import { diskPort, noteGhostReads } from "./fixtures/ring-ghosts";
import { CITY_BUILD_MS } from "./story-helpers";

/*
 * The game letting go of the tiles it left, over the whole renderer (ADR-0115 B3c8d2, the note of B3c8c): `RenderSync`
 * hands the renderer the scenery's views of its rings, the map city holds their chunks (`HeldScenery`) and the drones'
 * planner reads those chunks' content each frame. The stream lets go of a tile only once the rings moved off it, so at
 * every frame of the way from the start to the quay's east and back each chunk the renderer holds has its content in,
 * and the lanes back at the start are those planned there first.
 */

/**
 * The chunks whose views the renderer gets (the map city builds a handful of cells, not the city): Grodzka's at the
 * start, with a canyon drone's lane and two patrols', the ground next to it whose outline the map city draws nothing
 * for (B3c8d), and the quay's east, where she goes.
 */
const PASSED = new Set(["stare-miasto-0-0", "stare-miasto-0-1", "nabrzeze-1-0"]);
const CITY = lublinTables();
const TRAFFIC = trafficSource();
const task = () => new Promise((r) => setTimeout(r, 0));

/** The session over the tiles round the start, letting go of those it leaves, and its renderer over a `NullEngine`. */
let game: {
  s: GameSession;
  renderer: BabylonRenderer;
  stream: MapTileStream;
  held: Awaited<ReturnType<typeof openMapTiles>>;
  reads: string[];
  /** The renderer's chunks, per ring. */
  chunks(tier: "far" | "near"): string[];
  /** The rings' slots `RenderSync` holds. */
  slots(): string;
};

/** The renderer's chunks whose content is not in (a chunk off the tiles, the W-3 hall, has none to lose). */
const lacking = () => [...game.chunks("far"), ...game.chunks("near")].filter((c) => game.held.registry.tilesOfChunks([c]).length > 0 && !game.held.registry.holdsChunk(c));

/** Frames till the rings settle where she stands, the renderer drawing each; what it holds checked at every one. */
const settle = async (): Promise<number> => {
  const { s, renderer, stream } = game;
  let still = 0;
  let frames = 0;
  for (; frames < 200 && still < 2; frames++) {
    const before = game.slots();
    s.render(0);
    renderer.frame(1 / 60);
    expect(lacking()).toEqual([]);
    await task();
    still = before === game.slots() && stream.ready(s.sim.player()!.position) ? still + 1 : 0;
  }
  return frames;
};

const go = (at: { x: number; z: number }) => {
  const p = game.s.sim.player()!;
  p.position = p.prevPosition = { x: at.x, y: 0, z: at.z };
};

/** The lanes planned at the start, once the rings settled there. */
let start: BabylonRenderer["stats"]["droneStats"];

beforeAll(async () => {
  const port = diskPort();
  const held = await openMapTiles(port, START);
  const stream = new MapTileStream(held, port, { release: true });
  const reads = noteGhostReads(held.registry);
  // A graph of modules over the tiles: the city's modules read the tables in the slot once they load.
  vi.resetModules();
  const { GameSession: Session } = await import("../src/game-session");
  const { nullRenderer } = await import("../../engine/test/fixtures/null-renderer");
  const { GAME_SCENERY } = await import("../../engine/src/renderer/scenery-held");
  const { STORY_SOURCE } = await import("@seki/narrative");
  const { MemorySaveStore, SavePersistence } = await import("@seki/persistence");
  const { createUiStore } = await import("@seki/ui");
  // The reference frame plans the drones at once (an endless slice), so each frame reads the rings' content. No models
  // nor textures to load behind the loading screen (`prepare`): the game starts at once, as over the fake renderer.
  const renderer = nullRenderer({}, { reference: true });
  Object.assign(renderer, { prepare: undefined });
  const passed = (id: number) => {
    const chunk = GAME_SCENERY.locate(id)?.chunk;
    return chunk === undefined || PASSED.has(chunk);
  };
  const render = new Proxy(renderer, {
    get: (r, key) =>
      key === "spawn" ? (...a: Parameters<typeof r.spawn>) => passed(a[0]) && r.spawn(...a) : key === "despawn" ? (...a: Parameters<typeof r.despawn>) => passed(a[0]) && r.despawn(...a) : Reflect.get(r, key),
  });
  const s = new Session({ render, audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui: createUiStore(), story: STORY_SOURCE, seed: () => 41, now: () => new Date(2026, 9, 27, 21, 0), tiles: stream });
  s.newGame();
  await vi.waitFor(() => expect(s.screen).toBe("playing"));
  const map = (renderer as unknown as { map: { held: { chunks(t: "far" | "near"): string[] } } }).map;
  const sync = (s as unknown as { loop: { deps: { renderSync: { scenerySlots(): readonly string[] } } } }).loop.deps.renderSync;
  game = { s, renderer, stream, held, reads, chunks: (t) => map.held.chunks(t), slots: () => sync.scenerySlots().join() };
  await settle();
  start = renderer.stats.droneStats;
}, CITY_BUILD_MS);

afterAll(() => {
  setLublinTables(CITY);
  setTrafficSource(TRAFFIC);
  vi.resetModules();
});

describe("the renderer's chunks while the game lets go of tiles (ADR-0115 B3c8d2)", () => {
  it("holds only chunks whose content is in, at every frame from the start to the quay's east and back, and plans the same lanes again", async () => {
    const { held } = game;
    expect(start.lanes).toBeGreaterThan(0);
    const startChunks = game.chunks("far");
    expect(startChunks).toEqual(["stare-miasto-0-0", "stare-miasto-0-1"]);

    go(QUAY);
    expect(await settle()).toBeGreaterThan(2);
    // The start's tiles left, and with them the renderer's chunks there.
    expect(held.registry.holds(START.x, START.z)).toBe(false);
    expect(game.chunks("far").filter((c) => startChunks.includes(c))).toEqual([]);

    go(START);
    await settle();
    expect(game.chunks("far")).toEqual(startChunks);
    expect(game.renderer.stats.droneStats).toEqual(start);
    expect(game.reads).toEqual([]);
  });
});
