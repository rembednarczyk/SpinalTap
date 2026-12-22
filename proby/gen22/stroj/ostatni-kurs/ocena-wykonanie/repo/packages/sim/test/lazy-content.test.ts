import { describe, expect, it, vi } from "vitest";
import { CROWD_CHUNKS, CROWD_LANES, MAP_CHUNKS, PARKED_CARS, WORLD_BARRIERS, WORLD_CHUNKS, WORLD_SCENERY } from "../src";
import { lazy, lazyArray, lazyListedRecord, lazyRecord } from "../src/content/lazy";
import { chunkBarriers } from "../src/content/world-barriers";

/**
 * The city's content computed on first use (ADR-0114 E1b, Lazy Load as a virtual proxy): the
 * exports keep their names and shapes, and what they hold does not depend on when, or in which
 * order, it is first read.
 */
describe("lazy content (ADR-0114 E1b)", () => {
  it("computes a value once, on the first call", () => {
    let runs = 0;
    const value = lazy(() => ++runs);
    expect(runs).toBe(0);
    expect([value(), value()]).toEqual([1, 1]);
  });

  it("gives a record whose values are computed by key, in the keys' order, without the empty ones", () => {
    const asked: string[] = [];
    const record = lazyRecord(["b", "a", "c"], (k) => {
      asked.push(k);
      return k === "a" ? undefined : k.toUpperCase();
    });
    expect(record.c).toBe("C");
    expect(asked).toEqual(["c"]);
    expect("a" in record).toBe(false);
    expect(record.x).toBeUndefined();
    expect(Object.keys(record)).toEqual(["b", "c"]);
    expect(JSON.stringify(record)).toBe('{"b":"B","c":"C"}');
    expect(asked).toEqual(["c", "a", "b"]);
    expect(() => Object.assign(record, { d: "D" })).toThrow();
  });

  it("lists a record's keys only when it is listed, a key read alone asked whether it is one (ADR-0115 B3c2)", () => {
    let listings = 0;
    const asked: string[] = [];
    const keys = ["b", "a", "c"];
    const record = lazyListedRecord(
      () => (listings++, keys),
      (k) => keys.includes(k),
      (k) => (asked.push(k), k === "a" ? undefined : k.toUpperCase()),
    );
    expect(record.c).toBe("C");
    expect(record.x).toBeUndefined();
    expect("a" in record).toBe(false);
    expect([listings, asked]).toEqual([0, ["c", "a"]]);
    expect(Object.keys(record)).toEqual(["b", "c"]);
    expect(JSON.stringify(record)).toBe('{"b":"B","c":"C"}');
    expect([listings, asked]).toEqual([1, ["c", "a", "b"]]);
  });

  it("gives an array computed on its first use, an array to every reader", () => {
    let runs = 0;
    const list = lazyArray(() => {
      runs++;
      return [3, 1, 2];
    });
    expect(runs).toBe(0);
    expect(Array.isArray(list)).toBe(true);
    expect(list.length).toBe(3);
    expect([...list].sort()).toEqual([1, 2, 3]);
    expect(list.map((n) => n * 2)).toEqual([6, 2, 4]);
    expect(JSON.stringify(list)).toBe("[3,1,2]");
    expect(runs).toBe(1);
  });

  it("lays each chunk's barriers the same whichever chunk comes first", () => {
    const withBarriers = MAP_CHUNKS.filter((c) => (c.barriers ?? []).length > 0).map((c) => c.id);
    expect(withBarriers.length).toBeGreaterThan(3);
    // A few chunks read through the record in the map's order, then laid again last first (the whole city's take 4 s).
    const some = withBarriers.slice(-3);
    const read = some.map((id) => WORLD_BARRIERS[id]);
    for (const id of [...some].reverse()) expect(chunkBarriers(id)).toEqual(read[some.indexOf(id)]);
  });

  it("keeps the city's exports' shapes: arrays, records and chunks with their solids", () => {
    for (const list of [WORLD_SCENERY, PARKED_CARS, CROWD_LANES]) {
      expect(Array.isArray(list)).toBe(true);
      expect(list.length).toBeGreaterThan(10);
    }
    expect(Object.keys(CROWD_CHUNKS).length).toBeGreaterThan(5);
    const chunk = WORLD_CHUNKS.find((c) => c.id === MAP_CHUNKS[0]!.id)!;
    // The solids read through the ghost are a plain field of a copy too.
    expect({ ...chunk }.street).toBe(chunk.street);
    expect(Object.keys(chunk).slice(0, 6)).toEqual(["id", "district", "bounds", "tile", "props", "actors"]);
    expect(chunk.props.length).toBeGreaterThan(0);
  });

  it("holds the same content read in another order, in a module graph of its own", async () => {
    const [first, last] = [MAP_CHUNKS[0]!.id, MAP_CHUNKS[MAP_CHUNKS.length - 1]!.id];
    const text = (v: unknown) => JSON.stringify(v);
    vi.resetModules();
    try {
      const fresh = await import("../src/content/world-map");
      const crowd = await import("../src/content/crowd");
      // Last chunk's street first (parked cars, the barriers' room and its barriers), then the crowd, then the first chunk.
      const lastStreet = text(fresh.WORLD_CHUNKS.find((c) => c.id === last)!.street);
      const crowdChunks = text(crowd.CROWD_CHUNKS);
      const firstBarriers = text(fresh.WORLD_BARRIERS[first]);
      expect(lastStreet).toBe(text(WORLD_CHUNKS.find((c) => c.id === last)!.street));
      expect(crowdChunks).toBe(text(CROWD_CHUNKS));
      expect(firstBarriers).toBe(text(WORLD_BARRIERS[first]));
    } finally {
      vi.resetModules();
    }
  });
});
