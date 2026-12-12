import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { EMPTY_INPUT } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { stateHash } from "@seki/sim";
import { MapTileStream, firstMapTiles, openMapTiles } from "@seki/sim/map-tiles";
import { lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";
import { setTrafficSource, trafficSource } from "../../sim/src/content/lublin/traffic-slot";
import { INDEX, QUAY, START } from "../../sim/test/fixtures/tile-registry";
import { GameSession } from "../src/game-session";
import { diskPort, noteGhostReads } from "./fixtures/ring-ghosts";
import { CITY_BUILD_MS, FakeRender } from "./story-helpers";

/*
 * The game letting go of the map's tiles it left (ADR-0115 B3c8a): a new game at the start goes to the quay's east,
 * where the stream lets go of the start's tiles, past the unload radius, and back to the start, where they come in
 * again and the quay's go. Its state is the whole city's game's that never let a tile go, step by step, reading no chunk
 * of a tile that is out. The game does not let tiles go before B3c8d (`release` off in `boot.ts`); this test turns it on.
 */

const CITY = lublinTables();
const TRAFFIC = trafficSource();
const SEEDS = [41, 7, 2026];
const deps = (seed: number) => ({ render: new FakeRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui: createUiStore(), story: STORY_SOURCE, seed: () => seed, now: () => new Date(2026, 9, 27, 21, 0), crowd: "high" as const, traffic: "high" as const });
/** The legs of the trip: where the player stands, and the steps she plays there. */
const LEGS = [START, QUAY, START] as const;
const STEPS = 30;
type Leg = { readonly x: number; readonly y: number; readonly z: number };

/**
 * The state after a leg: the save's hash, and the world as plain data, each entity, its parts and where it stands, so
 * the crowd and the traffic, which no save keeps, count too.
 */
const stateOf = (s: GameSession) => ({
  hash: stateHash(s.sim.snapshot(null, "t", "")),
  world: [...s.sim.world].map((e) => ({ id: e.id, keys: Object.keys(e).sort().join(), at: e.position && [e.position.x, e.position.y, e.position.z] })),
});
type State = ReturnType<typeof stateOf>;

/** Puts the player at `at` and plays the leg's steps; `ready` waits for the tiles round her first. */
const leg = async (s: GameSession, at: Leg, ready: () => Promise<void>): Promise<void> => {
  const p = s.sim.player()!;
  p.position = p.prevPosition = { ...at };
  s.render(0);
  await ready();
  for (let k = 0; k < STEPS; k++) {
    s.step(EMPTY_INPUT);
    s.render(0);
  }
};

afterEach(() => {
  setLublinTables(CITY);
  setTrafficSource(TRAFFIC);
  vi.resetModules();
});

describe("the game letting go of the tiles it left (ADR-0115 B3c8a)", () => {
  /** Each seed's whole city game: its state after each leg. */
  const city = new Map<number, State[]>();
  /** The legs' points on the ground, as the whole city has them. */
  let legs: Leg[] = [];

  beforeAll(async () => {
    const ground = new GameSession(deps(SEEDS[0]!)).sim.streamer.ground;
    legs = LEGS.map((at) => ({ x: at.x, y: ground.heightAt(at.x, at.z), z: at.z }));
    for (const seed of SEEDS) {
      const s = new GameSession(deps(seed));
      s.newGame();
      const states: State[] = [];
      for (const at of legs) {
        await leg(s, at, async () => {});
        states.push(stateOf(s));
      }
      city.set(seed, states);
    }
  }, CITY_BUILD_MS * 3);

  it.each(SEEDS)("goes to the quay's east and back with seed %i, the start's tiles let go and in again, as the city", async (seed) => {
    const port = diskPort();
    const held = await openMapTiles(port, START);
    const stream = new MapTileStream(held, port, { release: true });
    const reads = noteGhostReads(held.registry);
    vi.resetModules();
    const { GameSession: Over } = await import("../src/game-session");
    const s = new Over({ ...deps(seed), tiles: stream });
    s.newGame();
    await vi.waitFor(() => expect(s.screen).toBe("playing"));
    const states: State[] = [];
    const tiles: string[][] = [];
    for (const at of legs) {
      await leg(s, at, () => vi.waitFor(() => expect(stream.ready(at)).toBe(true)));
      states.push(stateOf(s));
      tiles.push(held.registry.tilesIn());
    }
    expect(reads).toEqual([]);
    expect(states.map((t) => t.hash)).toEqual(city.get(seed)!.map((t) => t.hash));
    expect(states).toEqual(city.get(seed));
    // At the quay's east the start's tiles were out, and back at the start the quay's.
    expect(tiles.slice(1)).toEqual([firstMapTiles(INDEX, QUAY), firstMapTiles(INDEX, START)]);
    expect(held.registry.tables.left!()).toBeGreaterThan(0);
  });
});
