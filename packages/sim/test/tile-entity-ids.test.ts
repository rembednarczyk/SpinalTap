import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type EntityId, TILE_CONTENT_SPAN, TILE_ENTITY_BASE, TILE_ENTITY_SPAN, tileOfBounds, tileSlot } from "@seki/core";
import { CROWD_CAP, type ChunkDef, MAX_PASSERSBY_PER_CHUNK, WORLD_CHUNKS, WORLD_DEVICES, WORLD_METRO, isSceneryViewId } from "../src";
import { IdAllocator } from "../src/world/factory";
import { residentId } from "../src/world/crowd";
import { PASSERBY_ID_BASE, ROOM_ID_BASE, STREET_ID_BASE, StreamCatalog } from "../src/world/stream-catalog";
import { TILE_CROWD_PER_CHUNK, TILE_RESIDENTS_PER_CHUNK } from "../src/world/tile-entity-ids";

/**
 * The entities' ids per map tile (ADR-0115 point 3, commit 7): Hi/Lo with the "hi" from the tile's
 * slot. A tile's chunks take `TILE_ENTITY_BASE + slot × TILE_ENTITY_SPAN + local`, the local number
 * running over the tile's chunks in the table's order; chunks off the tiles keep the old schemes.
 */

const catalogOf = (chunks: readonly ChunkDef[]) => new StreamCatalog(new IdAllocator(), chunks, WORLD_DEVICES, WORLD_METRO);
const tileBase = (slot: number) => TILE_ENTITY_BASE + slot * TILE_ENTITY_SPAN;
const chunk = (id: string) => WORLD_CHUNKS.find((c) => c.id === id)!;

/**
 * Every id of a catalog over `table` by what it stands for, for the chunks `which` accepts: `chunk|prop|i`,
 * `chunk|actor|i|key`, `chunk|passer|i`, `chunk|resident|i`.
 */
const idsOf = (cat: StreamCatalog, table: readonly ChunkDef[], which: (c: ChunkDef) => boolean = () => true): Map<string, EntityId | null> => {
  const out = new Map<string, EntityId | null>();
  table.forEach((c, order) => {
    if (!which(c)) return;
    cat.propsOf(c.id).forEach((t, i) => out.set(`${c.id}|prop|${i}`, t.id));
    cat.actorsOf(c.id).forEach((t, i) => out.set(`${c.id}|actor|${i}|${t.key}`, t.id));
    (cat.passerbyIds.get(c.id) ?? []).forEach((id, i) => out.set(`${c.id}|passer|${i}`, id));
    for (const i of [0, 1, CROWD_CAP.high - 1]) out.set(`${c.id}|resident|${i}`, cat.residentId(order, i));
  });
  return out;
};

/** A digest per tile of what its chunks' templates make, ids with them. */
const digestsOf = (cat: StreamCatalog, chunks: readonly ChunkDef[]): Map<number, string> => {
  const hashes = new Map<number, ReturnType<typeof createHash>>();
  for (const c of chunks) {
    if (c.tile === undefined) continue;
    const h = hashes.get(c.tile) ?? createHash("sha256");
    hashes.set(c.tile, h);
    for (const t of [...cat.propsOf(c.id), ...cat.actorsOf(c.id)]) h.update(JSON.stringify([t.id, t.key, t.parked ?? null, t.make()]));
  }
  return new Map([...hashes].map(([k, h]) => [k, h.digest("hex")]));
};

/** A chunk of a new tile: another chunk's props and street, keyed people left out (their keys are the city's). */
const newTile = (id: string, col: number, row: number, from: ChunkDef): ChunkDef => ({
  id,
  district: from.district,
  bounds: { minX: col * 256 + 10, maxX: col * 256 + 200, minZ: row * 256 + 10, maxZ: row * 256 + 200 },
  tile: tileSlot(col, row),
  props: from.props,
  actors: [],
  street: from.street ?? [],
});

afterEach(() => vi.restoreAllMocks());

describe("the entities' ids per map tile (ADR-0115 point 3, commit 7)", () => {
  it("numbers a tile's chunks from its slot: each chunk's solids, characters, street and rooms, then its devices and metro", () => {
    const cat = catalogOf(WORLD_CHUNKS);
    // Tile 2_-1 holds two chunks of the Old Town, in the table's order.
    const [a, b] = [chunk("stare-miasto-0-0"), chunk("stare-miasto-1-0")];
    expect([a.tile, b.tile]).toEqual([tileSlot(2, -1), tileSlot(2, -1)]);
    const base = tileBase(tileSlot(2, -1));
    const of = (c: ChunkDef) => [...cat.propsOf(c.id), ...cat.actorsOf(c.id)].map((t) => t.id).sort((x, y) => x - y);
    const ia = of(a);
    const ib = of(b);
    // Each chunk a run of ids with no gap, the second's right after the first's.
    expect(ia).toEqual(ia.map((_, i) => base + i));
    expect(ib).toEqual(ib.map((_, i) => base + ia.length + i));
    // In the chunk: its solids from the map first, then its characters, then its street.
    expect(cat.propsOf(a.id)[0]!.id).toBe(base);
    const own = a.actors.length;
    expect(own).toBeGreaterThan(0);
    expect(cat.actorsOf(a.id)[0]!.id).toBe(base + a.props.length);
    expect(cat.propsOf(a.id)[a.props.length]!.id).toBe(base + a.props.length + own);
    // Its residents and passers-by from the tile's crowd range, a block a chunk.
    expect(cat.residentId(WORLD_CHUNKS.indexOf(b), 0)).toBe(base + TILE_CONTENT_SPAN + TILE_CROWD_PER_CHUNK);
    expect(cat.passerbyIds.get(a.id)).toEqual([0, 1, 2].map((i) => base + TILE_CONTENT_SPAN + TILE_RESIDENTS_PER_CHUNK + i));
  });

  it("keeps every other tile's ids and digests when tiles are added, first in the table and amid it", () => {
    const before = catalogOf(WORLD_CHUNKS);
    const from = chunk("krakowskie-1-1");
    const chunks = [newTile("nowy-1", 20, 20, from), ...WORLD_CHUNKS.slice(0, 7), newTile("nowy-2", -30, 5, from), ...WORLD_CHUNKS.slice(7)];
    const after = catalogOf(chunks);
    // The city's tiles' chunks (those off the tiles keep schemes by the table's order, ADR-0115 point 3).
    const city = (c: ChunkDef) => c.tile !== undefined && !c.id.startsWith("nowy");
    const ids = idsOf(before, WORLD_CHUNKS, city);
    expect(ids.size).toBeGreaterThan(10_000);
    expect(idsOf(after, chunks, city)).toEqual(ids);
    const digests = digestsOf(after, chunks);
    for (const [tile, d] of digestsOf(before, WORLD_CHUNKS)) expect(digests.get(tile), `tile ${tile}`).toBe(d);
    expect(after.propsOf("nowy-1")[0]!.id).toBe(tileBase(tileSlot(20, 20)));
  });

  it("gives every entity of the city one id, its tile's for a tile's chunk, never a view's", () => {
    const cat = catalogOf(WORLD_CHUNKS);
    const ids = [...idsOf(cat, WORLD_CHUNKS).values()].filter((id): id is EntityId => id !== null);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter(isSceneryViewId)).toEqual([]);
    for (const c of WORLD_CHUNKS) {
      if (c.tile === undefined) continue;
      const t = tileOfBounds(c.bounds);
      expect(c.tile, c.id).toBe(tileSlot(t.col, t.row));
      for (const x of [...cat.propsOf(c.id), ...cat.actorsOf(c.id)]) expect(Math.floor((x.id - TILE_ENTITY_BASE) / TILE_ENTITY_SPAN), c.id).toBe(c.tile);
    }
  });

  it("leaves the chunks off the tiles at the schemes from before them (W-3, Trasa Podziemna, a test's floor)", () => {
    const off = WORLD_CHUNKS.filter((c) => c.tile === undefined);
    expect(off.map((c) => c.id)).toEqual(["nabrzeze-w3", "stare-miasto-trasa-podziemna"]);
    const cat = catalogOf(WORLD_CHUNKS);
    // The allocator's ids from 1: no chunk of a tile takes any.
    expect(cat.propsOf(off[0]!.id)[0]!.id).toBe(1);
    // A floor of chunks without tiles, a map chunk's content in it: the street's and the rooms' by the table, the crowd's too.
    const alchemia = chunk("krakowskie-2-1");
    const floor: ChunkDef[] = [{ id: "a", district: "kanal", bounds: { minX: 0, maxX: 10, minZ: 0, maxZ: 10 }, props: [], actors: [] }, { ...alchemia, tile: undefined }];
    const own = catalogOf(floor);
    const props = own.propsOf(alchemia.id);
    expect(props[0]!.id).toBe(1);
    expect(props[alchemia.props.length]!.id).toBe(STREET_ID_BASE + 4_000);
    expect(props.some((t) => t.id === ROOM_ID_BASE + 1_000)).toBe(true);
    expect(own.residentId(1, 5)).toBe(residentId(1, 5));
    const passers = catalogOf([{ ...chunk("krakowskie-0-0"), tile: undefined }]).passerbyIds.get("krakowskie-0-0");
    expect(passers).toEqual([0, 1, 2].map((i) => PASSERBY_ID_BASE + i));
  });

  it("cuts a tile's content past its range the same way every time, told once, and moves no neighbour", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const prop = chunk("krakowskie-1-1").props[0]!;
    const big = (id: string, n: number, col: number): ChunkDef => ({ id, district: "kanal", bounds: { minX: col * 256 + 10, maxX: col * 256 + 100, minZ: 10, maxZ: 100 }, tile: tileSlot(col, 0), props: Array.from({ length: n }, () => prop), actors: [] });
    const chunks = [big("x1", 9_000, 0), big("y", 10, 1), big("x2", 9_000, 0)];
    const cat = catalogOf(chunks);
    expect(cat.propsOf("x1")).toHaveLength(9_000);
    expect(cat.propsOf("x2").map((t) => t.id)).toEqual(Array.from({ length: TILE_CONTENT_SPAN - 9_000 }, (_, i) => tileBase(tileSlot(0, 0)) + 9_000 + i));
    expect(cat.propsOf("y")[0]!.id).toBe(tileBase(tileSlot(1, 0)));
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]![0])).toContain("map tile 0_0");
    // The crowd: a block of the tile's range a chunk; one past the range's last block has none, told once.
    const many = Array.from({ length: 41 }, (_, i) => ({ ...big(`c${i}`, 0, 0) }));
    const crowd = catalogOf(many);
    expect(crowd.residentId(39, 0)).toBe(tileBase(tileSlot(0, 0)) + TILE_ENTITY_SPAN - TILE_CROWD_PER_CHUNK);
    expect([crowd.residentId(40, 0), crowd.residentId(40, 1)]).toEqual([null, null]);
    expect(error).toHaveBeenCalledTimes(2);
  });

  it("holds every tile of the index in under half its ranges", () => {
    const cat = catalogOf(WORLD_CHUNKS);
    const used = new Map<number, number>();
    const chunks = new Map<number, number>();
    for (const c of WORLD_CHUNKS) {
      if (c.tile === undefined) continue;
      used.set(c.tile, (used.get(c.tile) ?? 0) + cat.propsOf(c.id).length + cat.actorsOf(c.id).length);
      chunks.set(c.tile, (chunks.get(c.tile) ?? 0) + 1);
    }
    // 4 tiles more with the Czechówka valley (ADR-0114 E5), 4 more with Podwale (ADR-0114, 17.12),
    // 2 more with Niecała (ADR-0114, 18.12: -1_1 and -1_2; its other chunks share Czechówka's 0_1 and 0_2), 2 with Chopina (18.12),
    // 3 with Narutowicza (20.12: -1_-2, 0_-2, 1_-2), 1 with Bernardyńska (20.12: 2_-2; its other chunk shares the Old Town's 2_-1),
    // 5 with Zamojska and Al. Unii (20.12: 2_-4, 3_-4, 2_-3, 3_-3, 3_-2).
    expect(used.size).toBe(37);
    for (const [tile, n] of used) expect(n, `tile ${tile}`).toBeLessThanOrEqual(TILE_CONTENT_SPAN / 2);
    for (const [tile, n] of chunks) expect(n * TILE_CROWD_PER_CHUNK, `tile ${tile}`).toBeLessThanOrEqual((TILE_ENTITY_SPAN - TILE_CONTENT_SPAN) / 2);
    // A chunk's block holds the densest crowd and every passer-by.
    expect(TILE_RESIDENTS_PER_CHUNK).toBeGreaterThanOrEqual(CROWD_CAP.high);
    expect(TILE_CROWD_PER_CHUNK - TILE_RESIDENTS_PER_CHUNK).toBeGreaterThanOrEqual(MAX_PASSERSBY_PER_CHUNK);
  });
});
