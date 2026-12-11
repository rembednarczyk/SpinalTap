import { World } from "miniplex";
import { describe, expect, it, vi } from "vitest";
import { type EntityId, type Vec3, tileEntityId, tileSlot } from "@seki/core";
import { type ChunkDef, type Entity, Simulation, WORLD_CHUNKS, WORLD_DEVICES, WORLD_METRO, ground, stateHash } from "../src";
import type { ActorDef } from "../src/content/builders";
import { IdAllocator } from "../src/world/factory";
import { StreamCatalog } from "../src/world/stream-catalog";
import { WorldStreamer } from "../src/world/streaming";
import { teleportPlayer } from "./helpers";

/**
 * The stream catalog counts a chunk when it is first asked for (ADR-0115 commit 8, Lazy Load): its map tile's
 * chunks up to it, never the whole city at the start. The keys of the whole content are known at once
 * (`KeyIndex`), for the save and the last threat (G-901). Whatever the order the chunks are counted in, the
 * templates, their ids and what the keys give are those of a catalog that counted every chunk up front.
 */

const catalogOf = (chunks: readonly ChunkDef[] = WORLD_CHUNKS) => new StreamCatalog(new IdAllocator(), chunks, WORLD_DEVICES, WORLD_METRO);

/** A chunk whose solids, street and rooms note every read in `reads`. */
const watched = (c: ChunkDef, reads: string[]): ChunkDef => ({
  id: c.id,
  district: c.district,
  bounds: c.bounds,
  ...(c.tile === undefined ? {} : { tile: c.tile }),
  ...(c.propCount === undefined ? {} : { propCount: c.propCount }),
  actors: c.actors,
  get props() {
    reads.push(c.id);
    return c.props;
  },
  get street() {
    reads.push(c.id);
    return c.street;
  },
  get rooms() {
    reads.push(c.id);
    return c.rooms;
  },
});

/** What a catalog holds of each chunk, `chunk|kind|i` to the template's id, key and parked car. */
const contentOf = (cat: StreamCatalog, order: readonly ChunkDef[]): Map<string, string> => {
  const out = new Map<string, string>();
  for (const c of order) {
    cat.propsOf(c.id).forEach((t, i) => out.set(`${c.id}|prop|${i}`, `${t.id}|${t.parked ?? ""}`));
    cat.actorsOf(c.id).forEach((t, i) => out.set(`${c.id}|actor|${i}`, `${t.id}|${t.key}|${JSON.stringify(t.when ?? null)}`));
  }
  return new Map([...out].sort(([a], [b]) => a.localeCompare(b)));
};

const keysOfCity = (): string[] => [...new Set([...WORLD_CHUNKS.flatMap((c) => c.actors.map((a) => a.spawn.key)), ...WORLD_DEVICES.map((d) => d.key)])].sort();

/** Flag sets that pick different places of a key with one per condition (ADR-0038), from the content's conditions. */
const flagSets = (): string[][] => {
  const flags = [...new Set(WORLD_CHUNKS.flatMap((c) => c.actors.flatMap((a) => [...(a.when?.all ?? []), ...(a.when?.none ?? [])])))].sort();
  return [[], flags, flags.filter((_, i) => i % 2 === 0)];
};

/** What the keys give: each key's id and place under each flag set, and the key of each id. */
const lookups = (cat: StreamCatalog, ids: readonly EntityId[]): unknown[] => [
  ...ids.map((id) => [id, cat.keyOf(id)]),
  ...keysOfCity().flatMap((k) => flagSets().map((f) => [k, cat.idOf(k, f), cat.placeOf(k, f)?.chunk])),
  ...cat.conditional(WORLD_CHUNKS).map((p) => [p.key, p.chunk, p.template()?.id]),
];

/** The ids of every keyed template of a catalog counted up front. */
const actorIds = (cat: StreamCatalog): EntityId[] => WORLD_CHUNKS.flatMap((c) => cat.actorsOf(c.id).map((t) => t.id));

describe("the stream catalog counted chunk by chunk (ADR-0115 commit 8)", () => {
  it("counts no chunk of a tile at the start, and a chunk's tile up to it when it is asked for", () => {
    const reads: string[] = [];
    const cat = catalogOf(WORLD_CHUNKS.map((c) => watched(c, reads)));
    // Off the tiles the allocator numbers the chunks in the table's order, so their ids are taken at once, by the
    // number of their props baked (B3c6d1b): W-3's, on the quay's terrain, are read when it is first asked for.
    expect(reads).toEqual([]);
    expect(cat.propsOf("nabrzeze-w3").length).toBe(WORLD_CHUNKS.find((c) => c.id === "nabrzeze-w3")!.props.length);
    expect([...new Set(reads)]).toEqual(["nabrzeze-w3"]);
    reads.length = 0;
    // Tile 2_-1 holds stare-miasto-0-0 and stare-miasto-1-0: the second's ids follow the first's.
    expect(cat.propsOf("stare-miasto-1-0").length).toBeGreaterThan(0);
    expect([...new Set(reads)]).toEqual(["stare-miasto-0-0", "stare-miasto-1-0"]);
    reads.length = 0;
    cat.propsOf("stare-miasto-0-0");
    expect(reads).toEqual([]);
    // The keys are known before their chunk is counted; asking for a key's id counts its chunk.
    const key = WORLD_CHUNKS.find((c) => c.id === "podzamcze-1-1")!.actors[0]!.spawn.key;
    expect(cat.conditional(WORLD_CHUNKS).length).toBeGreaterThan(0);
    expect(reads).toEqual([]);
    expect(cat.idOf(key, [])).toBeDefined();
    expect(new Set(reads).has("podzamcze-1-1")).toBe(true);
  });

  it("counts no chunk out of the stream when the flags change, though conditional characters stand all over the city", () => {
    const reads: string[] = [];
    const streamer = new WorldStreamer(new IdAllocator(), WORLD_CHUNKS.map((c) => watched(c, reads)));
    const world = new World<Entity>();
    const home = WORLD_CHUNKS.find((c) => c.id === "krakowskie-2-0")!.bounds;
    const focus = ground((home.minX + home.maxX) / 2, (home.minZ + home.maxZ) / 2);
    streamer.loadInitial(world, [], focus, [], { seconds: 0 }, () => {});
    const streamed = new Set(streamer.loadedChunks.flatMap((id) => WORLD_CHUNKS.filter((c) => c.tile === WORLD_CHUNKS.find((x) => x.id === id)!.tile).map((c) => c.id)));
    expect(streamed.size).toBeGreaterThan(0);
    const conditional = WORLD_CHUNKS.filter((c) => c.actors.some((a) => a.when) && !streamed.has(c.id));
    expect(conditional.length).toBeGreaterThan(3);
    reads.length = 0;
    // Every condition's flag up, then down: each place's presence changes, nobody of it is about.
    const flags = [...new Set(WORLD_CHUNKS.flatMap((c) => c.actors.flatMap((a) => [...(a.when?.all ?? []), ...(a.when?.none ?? [])])))];
    streamer.update(world, flags, focus, { seconds: 0 }, 0.1);
    streamer.update(world, [], focus, { seconds: 0 }, 0.1);
    expect(reads.filter((id) => !streamed.has(id))).toEqual([]);
  });

  it("gives the same templates and ids in three orders of counting as counted up front, and the keys the same before any", () => {
    const upFront = catalogOf();
    const all = contentOf(upFront, WORLD_CHUNKS);
    expect(all.size).toBeGreaterThan(12_000);
    const ids = actorIds(upFront);
    const looked = lookups(upFront, ids);
    const reversed = [...WORLD_CHUNKS].reverse();
    const interleaved = [...WORLD_CHUNKS.filter((_, i) => i % 2 === 1), ...WORLD_CHUNKS.filter((_, i) => i % 2 === 0)];
    for (const order of [WORLD_CHUNKS, reversed, interleaved]) expect(contentOf(catalogOf(), order)).toEqual(all);
    // The keys first, nothing counted: the same answers, and the chunks counted on the way give the same templates.
    const fresh = catalogOf();
    expect(lookups(fresh, ids)).toEqual(looked);
    expect(contentOf(fresh, reversed)).toEqual(all);
    // What they are: each conditional character of the content in its chunk, each device known by its key.
    expect(fresh.conditional(WORLD_CHUNKS).map((p) => `${p.key}|${p.chunk}`)).toEqual(WORLD_CHUNKS.flatMap((c) => c.actors.filter((a) => a.when).map((a) => `${a.spawn.key}|${c.id}`)));
    const inTable = WORLD_DEVICES.filter((d) => WORLD_CHUNKS.some((c) => c.id === d.chunk));
    expect(inTable.length).toBeGreaterThan(10);
    for (const d of inTable) expect(catalogOf().idOf(d.key, []), d.key).toBe(upFront.actorsOf(d.chunk).find((t) => t.key === d.key)?.id);
  });

  it("knows no key of a character its tile had no room for, as when every chunk was counted up front", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const prop = WORLD_CHUNKS.find((c) => c.id === "krakowskie-1-1")!.props[0]!;
    const [kept, cut] = WORLD_CHUNKS.flatMap((c) => c.actors).filter((a) => a.when);
    const chunk = (id: string, n: number, actor: ActorDef): ChunkDef => ({ id, district: "kanal", bounds: { minX: 10, maxX: 100, minZ: 10, maxZ: 100 }, tile: tileSlot(0, 0), props: Array.from({ length: n }, () => prop), actors: [actor] });
    // The first chunk's character fits; the second's comes past the tile's range.
    const table = [chunk("x1", 9_000, kept!), chunk("x2", 9_000, cut!)];
    const cat = catalogOf(table);
    const all = [...cat.conditional(table)];
    expect(all.map((p) => p.key)).toEqual([kept!.spawn.key, cut!.spawn.key]);
    expect(cat.idOf(cut!.spawn.key, [])).toBeUndefined();
    expect(all.map((p) => p.template()?.key)).toEqual([kept!.spawn.key, undefined]);
    expect(cat.actorsOf("x2")).toEqual([]);
    expect(cat.keyOf(cat.idOf(kept!.spawn.key, [])!)).toBe(kept!.spawn.key);
    vi.restoreAllMocks();
  });

  it("knows a device of a chunk off the tiles by key, counted at once from the allocator after the chunks", () => {
    const device = WORLD_DEVICES[0]!;
    const floor: ChunkDef = { id: "floor", district: "kanal", bounds: { minX: 0, maxX: 10, minZ: 0, maxZ: 10 }, props: [WORLD_CHUNKS[0]!.props[0]!], actors: [] };
    const cat = new StreamCatalog(new IdAllocator(), [floor], [{ ...device, chunk: "floor" }], []);
    // The floor's solid takes the allocator's first id, the device the next.
    expect(cat.idOf(device.key, [])).toBe(2);
    expect(cat.actorsOf("floor").map((t) => t.key)).toEqual([device.key]);
  });

  it("gives a key with a place per condition (ADR-0038) and none of them present its last place, as before", () => {
    const one = WORLD_CHUNKS.flatMap((c) => c.actors).find((a) => a.when);
    const at = (id: string, col: number, def: ActorDef): ChunkDef => ({ id, district: "kanal", bounds: { minX: col * 256 + 10, maxX: col * 256 + 100, minZ: 10, maxZ: 100 }, tile: tileSlot(col, 0), props: [], actors: [def] });
    // The same character in two places, each on a flag that is not up.
    const table = [at("a", 0, { ...one!, when: { all: ["never-a"] } }), at("b", 1, { ...one!, when: { all: ["never-b"] } })];
    expect(catalogOf(table).placeOf(one!.spawn.key, [])?.chunk).toBe("b");
    expect(catalogOf(table).placeOf(one!.spawn.key, ["never-a"])?.chunk).toBe("a");
  });
});

describe("the stream catalog over chunks whose tile is not in (ADR-0115 B3c6d1b)", () => {
  type List = "props" | "street" | "rooms";
  /** The chunk `id` of the city with its `lists` failing, as a ghost's, until `open` says its tile is in. */
  const ghostly = (c: ChunkDef, ghost: string, open: () => boolean, lists: readonly List[] = ["props", "street", "rooms"]): ChunkDef => {
    if (c.id !== ghost) return c;
    const read = <T,>(list: List, value: T): T => {
      if (open() || !lists.includes(list)) return value;
      throw new Error(`chunk ${c.id}: its tile is not loaded, ${list} read`);
    };
    return { ...watched(c, []), get props() { return read("props", c.props); }, get street() { return read("street", c.street); }, get rooms() { return read("rooms", c.rooms); } };
  };

  it("keeps nothing of a chunk whose read failed, and gives it as counted up front once its tile is in (k1498)", () => {
    const all = contentOf(catalogOf(), WORLD_CHUNKS);
    // A tile's chunk after another in its tile (stare-miasto-1-0 after stare-miasto-0-0), and W-3 off the tiles.
    for (const ghost of ["stare-miasto-1-0", "stare-miasto-0-0", "nabrzeze-w3"]) {
      let open = false;
      const table = WORLD_CHUNKS.map((c) => ghostly(c, ghost, () => open));
      const cat = catalogOf(table);
      expect(() => cat.propsOf(ghost), ghost).toThrow(/not loaded/);
      expect(() => cat.propsOf(ghost), ghost).toThrow(/not loaded/);
      open = true;
      expect(contentOf(cat, table), ghost).toEqual(all);
    }
  });

  it("keeps nothing of a chunk whose street or rooms alone failed, though its props were read (k1498)", () => {
    const all = contentOf(catalogOf(), WORLD_CHUNKS);
    for (const list of ["street", "rooms"] as const) {
      const ghost = "stare-miasto-1-0";
      let open = false;
      const table = WORLD_CHUNKS.map((c) => ghostly(c, ghost, () => open, [list]));
      const cat = catalogOf(table);
      expect(() => cat.propsOf(ghost), list).toThrow(/not loaded/);
      expect(() => cat.propsOf(ghost), list).toThrow(/not loaded/);
      open = true;
      expect(contentOf(cat, table), list).toEqual(all);
    }
  });

  it("takes the ids of a chunk off the tiles by its baked count, and names a count that is not its props'", () => {
    const w3 = WORLD_CHUNKS.find((c) => c.id === "nabrzeze-w3")!;
    const all = contentOf(catalogOf(), [w3]);
    expect(all.size).toBeGreaterThan(500);
    const wrong = catalogOf(WORLD_CHUNKS.map((c) => (c === w3 ? { ...watched(c, []), propCount: w3.props.length - 1 } : c)));
    expect(() => wrong.propsOf(w3.id)).toThrow(/props, \d+ baked/);
  });
});

/** Points in chunks far apart: Plac Łokietka, Plac Zamkowy, Alchemia's square and the Nabrzeże. */
const STOPS: readonly Vec3[] = [ground(440, -100), ground(717.5, 296), ground(438, 70), ground(1500, 120)];

/** The state of a run: its hash and save, and every entity's id with its key and chunk. */
const stateOf = (sim: Simulation) => ({
  hash: stateHash(sim.snapshot(null, "t", "")),
  snapshot: JSON.stringify(sim.snapshot(null, "t", "")),
  ids: [...sim.world].map((e) => `${e.id}|${e.key ?? ""}|${e.chunk ?? ""}`).sort(),
});

/**
 * A walk by teleports: Plac Łokietka, Plac Zamkowy, Alchemia, the Nabrzeże and back to Plac Łokietka (its
 * chunks out and in again), a step at each, after the catalog's tiles were counted in `order` (none: as the
 * walk asks for them). The tiles are counted by looking up the first id of each, as the last threat does.
 */
const walk = (slots: readonly number[] | null) => {
  const sim = Simulation.create({ seed: 5 });
  for (const slot of slots ?? []) sim.streamer.entityIds.keyOf(tileEntityId(slot, 0)!);
  const loaded: string[][] = [];
  const held: string[][] = [];
  for (const p of [...STOPS, STOPS[0]!]) {
    teleportPlayer(sim, p);
    sim.step();
    loaded.push(sim.streamer.loadedChunks);
    // The ids of the loaded chunks' own entities: their solids and keyed characters.
    held.push([...sim.world].filter((e) => e.chunk && sim.streamer.isLoaded(e.chunk) && !e.lootBag && (e.key || e.view?.kind !== "crowd")).map((e) => `${e.id}|${e.key ?? ""}`).sort());
  }
  return { ...stateOf(sim), loaded, held };
};

describe("a game streamed over a catalog counted chunk by chunk (ADR-0115 commit 8)", () => {
  const slots = [...new Set(WORLD_CHUNKS.flatMap((c) => (c.tile === undefined ? [] : [c.tile])))];
  let lazy: ReturnType<typeof walk> | undefined;
  const lazyWalk = () => (lazy ??= walk(null));

  it("ends a walk out of chunks and back into them the same, its tiles counted as it goes or all first in the table's order", () => {
    const run = lazyWalk();
    // The walk leaves Plac Łokietka's chunks and comes back to them.
    expect(run.loaded[0]).toEqual(run.loaded[4]);
    expect(run.loaded[3]!.some((c) => run.loaded[0]!.includes(c))).toBe(false);
    // Back in them, their entities have the ids they had.
    expect(run.held[4]).toEqual(run.held[0]);
    expect(run.held[0]!.length).toBeGreaterThan(1000);
    expect(walk(slots)).toEqual(run);
  });

  it("ends the same walk the same with the tiles counted first backwards and interleaved", () => {
    const run = lazyWalk();
    expect(walk([...slots].reverse())).toEqual(run);
    expect(walk([...slots.filter((_, i) => i % 2 === 1), ...slots.filter((_, i) => i % 2 === 0)])).toEqual(run);
  });
});
