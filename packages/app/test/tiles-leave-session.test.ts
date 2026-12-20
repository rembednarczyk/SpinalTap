import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { EMPTY_INPUT, type MapTilePort } from "@seki/core";
import * as narrative from "@seki/narrative";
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
 * of a tile that is out, the traffic's layers off its ring let go too (B3c8b3b). The game does not let tiles go before
 * B3c8d (`release` off in `boot.ts`); this test turns it on.
 */

const CITY = lublinTables();
const TRAFFIC = trafficSource();
const SEEDS = [41, 7, 2026];
const deps = (seed: number) => ({ render: new FakeRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui: createUiStore(), story: narrative.STORY_SOURCE, seed: () => seed, now: () => new Date(2026, 9, 27, 21, 0), crowd: "high" as const, traffic: "high" as const });
/** The legs of the trip: where the player stands, and the steps she plays there. */
const LEGS = [START, QUAY, START] as const;
const STEPS = 30;
/** Podzamcze's chunk with the most parked cars of the start's tiles (96, tile 3_1). */
const PARKED = "podzamcze-1-1";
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

/**
 * The solids of the content standing in the chunks `chunks` (no key: the catalog's templates, ADR-0115 B3c8b3a), each
 * with its parts and where it stands, a parked car (ADR-0050) among them.
 */
const solidsIn = (s: GameSession, chunks: ReadonlySet<string>) =>
  [...s.sim.world]
    .filter((e) => e.solid !== undefined && !e.key && e.chunk !== undefined && chunks.has(e.chunk))
    .map((e) => ({ id: e.id, keys: Object.keys(e).sort().join(), at: e.position && [e.position.x, e.position.y, e.position.z] }))
    .sort((a, b) => a.id - b.id);

/** The port of the disk, the chunks of `tiles` without their car parks from the `from`-th load of each on (the probe of B3c8a). */
const withoutCarParksFrom = (tiles: ReadonlySet<string>, from: number): MapTilePort => {
  const disk = diskPort();
  const loads = new Map<string, number>();
  return {
    ...disk,
    load: async (id, layer) => {
      const got = await disk.load(id, layer);
      if (!tiles.has(id) || layer !== "chunks") return got;
      loads.set(id, (loads.get(id) ?? 0) + 1);
      if (loads.get(id)! < from) return got;
      for (const chunk of (got as { chunks: { carParks?: unknown }[] }).chunks) delete chunk.carParks;
      return got;
    },
  };
};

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
  /** The middle of Podzamcze's chunk with the most parked cars of the start's tiles, on the ground (the probe's legs). */
  let parked: Leg = { x: 0, y: 0, z: 0 };

  beforeAll(async () => {
    const ground = new GameSession(deps(SEEDS[0]!)).sim.streamer.ground;
    legs = LEGS.map((at) => ({ x: at.x, y: ground.heightAt(at.x, at.z), z: at.z }));
    const b = INDEX.tiles.flatMap((t) => t.chunks).find((c) => c.id === PARKED)!.bounds;
    const [px, pz] = [(b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2];
    parked = { x: px, y: ground.heightAt(px, pz), z: pz };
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
    // The traffic's layers left with them (B3c8b3b): routes went back to ghosts, the vehicles and patrols still the city's.
    expect(held.traffic.left()).toBeGreaterThan(0);
  });

  /** The start's tiles, which leave at the quay's east and come back (Podzamcze's with them). */
  const TILES = new Set(firstMapTiles(INDEX, START).filter((id) => !firstMapTiles(INDEX, QUAY).includes(id)));
  const CHUNKS = new Set(INDEX.tiles.filter((t) => TILES.has(t.id)).flatMap((t) => t.chunks.map((c) => c.id)));

  /**
   * A game over the tiles round the start from `port`, at the legs, the solids of the tile after each. The solids alone
   * are read, so the game runs without what makes none (G-1651: the same solids, in less time): no crowd nor traffic,
   * no scenery handed to the render port, and the narrative this file loaded, which reads no tile, so its story is
   * compiled once (`loadInk`) and not again in each game's fresh modules.
   */
  const play = async (port: MapTilePort, release: boolean, at: readonly Leg[]): Promise<ReturnType<typeof solidsIn>[]> => {
    const held = await openMapTiles(port, START);
    const stream = new MapTileStream(held, port, { release });
    vi.resetModules();
    vi.doMock("@seki/narrative", () => narrative);
    const { GameSession: Over } = await import("../src/game-session");
    vi.doUnmock("@seki/narrative");
    const s = new Over({ ...deps(SEEDS[0]!), crowd: "off", traffic: "off", scenery: false, tiles: stream });
    s.newGame();
    await vi.waitFor(() => expect(s.screen).toBe("playing"));
    const out: ReturnType<typeof solidsIn>[] = [];
    for (const p of at) {
      await leg(s, p, () => vi.waitFor(() => expect(stream.ready(p)).toBe(true)));
      out.push(solidsIn(s, CHUNKS));
    }
    return out;
  };

  it("brings the start's tiles back without their car parks as a game over them from the start has them (the probe of B3c8a)", async () => {
    const [want] = await play(withoutCarParksFrom(TILES, 1), false, [parked]);
    const [first, , back] = await play(withoutCarParksFrom(TILES, 2), true, [parked, legs[1]!, parked]);
    // The probe changes the tiles: the cars of their car parks stand in the game before they leave, not once they are back.
    const cars = (list: ReturnType<typeof solidsIn>) => list.filter((e) => e.keys.includes("parkedCar")).length;
    expect(cars(first!)).toBeGreaterThan(cars(want!));
    expect(back).toEqual(want);
  });
});
