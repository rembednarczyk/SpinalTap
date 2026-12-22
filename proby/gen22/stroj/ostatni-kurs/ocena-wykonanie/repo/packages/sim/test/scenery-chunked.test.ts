import { afterEach, describe, expect, it, vi } from "vitest";
import { type EntityId, type RenderPort, TILE_VIEW_SPAN, type ViewDescriptor, tileOfBounds, tileSlot } from "@seki/core";
import { RenderSync, Simulation, WORLD_SCENERY, WORLD_SCENERY_CATALOG, sceneryParts, worldSceneryId, worldSceneryOf } from "../src";
import { SCENERY_TIERS, type SceneryCatalog, type SceneryChunk, chunkedSceneryCatalog, sceneryCatalog } from "../src/presentation";
import type { SceneryItem } from "../src/content/lublin/city";

const box = (minX: number, maxX: number) => ({ minX, maxX, minZ: 0, maxZ: 100 });
/** A chunk filed in the tile under its centre, as `pnpm osm:build` files it. */
const tiled = (id: string, bounds: SceneryChunk["bounds"]): SceneryChunk => ({ id, bounds, tile: tileSlot(tileOfBounds(bounds).col, tileOfBounds(bounds).row) });
const far = (chunk: string, n: number): SceneryItem => ({ chunk, view: { kind: "ground", surface: "asphalt", outline: [], n } as unknown as ViewDescriptor, at: { x: 0, y: 0, z: 0 } });
const near = (chunk: string, n: number): SceneryItem => ({ chunk, view: { kind: "street-props", items: [], n } as unknown as ViewDescriptor, at: { x: 0, y: 0, z: 0 } });

/** A and C share tile 0_0, B is in tile 1_0, D shares it with B; the list interleaves the chunks and the rings. */
const A = tiled("A", box(10, 60));
const B = tiled("B", box(300, 400));
const C = tiled("C", box(120, 200));
const D = tiled("D", box(420, 500));
const ITEMS: readonly SceneryItem[] = [far("A", 1), far("B", 1), far("C", 1), far("A", 2), near("B", 1), near("A", 1), near("C", 1), far("B", 2), near("D", 1)];
const byChunk = (items: readonly SceneryItem[]) => (chunk: string) => items.filter((s) => s.chunk === chunk);

/** Every slot's views and ids, `chunk|tier` → [view, id][], the chunks asked in `order`. */
const slotsOf = (cat: SceneryCatalog, order: readonly string[]): Map<string, [SceneryItem, EntityId][]> => {
  const out = new Map<string, [SceneryItem, EntityId][]>();
  for (const c of order) for (const t of SCENERY_TIERS) out.set(`${c}|${t}`, cat.itemsOf(c, t).map((s, i) => [s, cat.viewId(c, t, i)]));
  return new Map([...out].sort(([a], [b]) => a.localeCompare(b)));
};

/** The table's order, backwards and interleaved (evens forwards, then odds backwards). */
const orders = (ids: readonly string[]): string[][] => [[...ids], [...ids].reverse(), [...ids.filter((_, i) => i % 2 === 0), ...ids.filter((_, i) => i % 2 === 1).reverse()]];

afterEach(() => vi.restoreAllMocks());

describe("the scenery's catalog per chunk (ADR-0115 A2)", () => {
  it("makes the game's catalog of a chunk without the whole list, in a module graph of its own", async () => {
    vi.resetModules();
    try {
      const fresh = await import("../src");
      const chunk = fresh.WORLD_SCENERY_CATALOG.chunks()[0]!.id;
      expect(fresh.lazyFilled(fresh.WORLD_SCENERY)).toBe(false);
      expect(fresh.WORLD_SCENERY_CATALOG.itemsOf(chunk, "far").length).toBeGreaterThan(0);
      expect(fresh.WORLD_SCENERY_CATALOG.itemsOf(chunk, "near").length).toBeGreaterThan(0);
      expect(fresh.lazyFilled(fresh.WORLD_SCENERY)).toBe(false);
    } finally {
      vi.resetModules();
    }
  });

  it("reads a chunk with the chunks before it in its tile, once, and none of another tile", () => {
    const read: string[] = [];
    const cat = chunkedSceneryCatalog(() => [A, B, C, D], (c) => (read.push(c), byChunk(ITEMS)(c)));
    expect(cat.chunks().map((c) => c.id)).toEqual(["A", "B", "C", "D"]);
    expect(read).toEqual([]);
    cat.itemsOf("C", "near");
    expect(read).toEqual(["A", "C"]);
    cat.viewId("A", "far", 1);
    cat.itemsOf("C", "far");
    expect(read).toEqual(["A", "C"]);
    cat.itemsOf("D", "far");
    expect(read).toEqual(["A", "C", "B", "D"]);
    expect(cat.itemsOf("E", "far")).toEqual([]);
  });

  it("gives the views and ids of the catalog over the whole list, whatever order the chunks are asked in", () => {
    const whole = slotsOf(sceneryCatalog(ITEMS, () => [A, B, C, D]), ["A", "B", "C", "D"]);
    for (const order of orders(["A", "B", "C", "D"])) {
      const slots = slotsOf(chunkedSceneryCatalog(() => [A, B, C, D], byChunk(ITEMS)), order);
      expect(slots, order.join(" ")).toEqual(whole);
      for (const [key, views] of slots) views.forEach(([s], i) => expect(s, key).toBe(whole.get(key)![i]![0]));
    }
  });

  it("cuts a tile past its span as the whole list's catalog does, told once, whatever order", () => {
    const many = [...Array.from({ length: TILE_VIEW_SPAN - 2 }, (_, n) => far("A", n)), near("A", 0), far("C", 0), far("C", 1), near("C", 1), far("B", 0)];
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const whole = slotsOf(sceneryCatalog(many, () => [A, B, C]), ["A", "B", "C"]);
    expect(error).toHaveBeenCalledTimes(1);
    for (const order of orders(["A", "B", "C"])) {
      error.mockClear();
      expect(slotsOf(chunkedSceneryCatalog(() => [A, B, C], byChunk(many)), order), order.join(" ")).toEqual(whole);
      expect(error).toHaveBeenCalledTimes(1);
      expect(String(error.mock.calls[0]![0])).toMatch(/view 1 of chunk C \(far\)/);
    }
    expect(whole.get("C|far")!.length).toBe(1);
    expect(whole.get("C|near")).toEqual([]);
  });

  it("refuses a chunk off the tiles and a view naming another chunk", () => {
    expect(() => chunkedSceneryCatalog(() => [A, { id: "W", bounds: box(0, 10) }], byChunk(ITEMS)).chunks()).toThrow(/chunk W lies off/);
    expect(() => chunkedSceneryCatalog(() => [A, B], () => [far("B", 9)]).itemsOf("A", "far")).toThrow(/view of chunk A names chunk B/);
  });
});

describe("the game's scenery per chunk (ADR-0115 A2)", () => {
  const chunks = () => WORLD_SCENERY_CATALOG.chunks();
  const ids = () => chunks().map((c) => c.id);

  it("gives every chunk the views and ids of the catalog over the whole `WORLD_SCENERY`, in three orders", () => {
    const listed = sceneryCatalog(WORLD_SCENERY, chunks);
    const whole = slotsOf(listed, ids());
    expect([...whole.values()].reduce((n, v) => n + v.length, 0)).toBe(WORLD_SCENERY.length);
    expect(slotsOf(WORLD_SCENERY_CATALOG, ids())).toEqual(whole);
    for (const order of orders(ids())) {
      const slots = slotsOf(chunkedSceneryCatalog(chunks, worldSceneryOf), order);
      for (const [key, views] of slots) {
        expect(views.map(([, id]) => id), `${order[0]} ${key}`).toEqual(whole.get(key)!.map(([, id]) => id));
        views.forEach(([s], i) => expect(s, key).toBe(whole.get(key)![i]![0]));
      }
    }
    WORLD_SCENERY.forEach((_, i) => expect(worldSceneryId(i), `view ${i}`).toBe(listed.idOf(i)));
  });

  it("makes each chunk's views the same alone, the chunks taken backwards in parts of their own", () => {
    const parts = sceneryParts();
    for (const c of ids().reverse()) expect(parts.of(c), c).toEqual(worldSceneryOf(c));
  });

  it("reads at the start only the chunks in the rings round her and the ones before them in their tiles", () => {
    const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
    const read: string[] = [];
    const cat = chunkedSceneryCatalog(chunks, (c) => (read.push(c), worldSceneryOf(c)));
    const port = { spawn: () => {}, despawn: () => {}, updateTransform: () => {}, setAppearance: () => {}, attachCamera: () => {}, playEffect: () => {}, clear: () => {} } as unknown as RenderPort;
    new RenderSync(port, cat).sync(sim.world, 0, sim.streamer.streamedOut, sim.domain);
    // Krakowskie: all but the Nabrzeże's four chunks, 1.8 km off (ADR-0115 commit 4).
    expect(read.filter((c) => c.startsWith("nabrzeze"))).toEqual([]);
    expect(read.length).toBe(ids().filter((c) => !c.startsWith("nabrzeze")).length);
  });
});
