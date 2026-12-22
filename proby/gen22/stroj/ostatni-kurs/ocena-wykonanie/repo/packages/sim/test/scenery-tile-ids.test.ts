import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type DespawnReason, type EntityId, type MapTileIndex, type RenderPort, TILE_VIEW_BASE, TILE_VIEW_SPAN, type ViewDescriptor, tileOfBounds, tileSlot } from "@seki/core";
import { SCENERY_ID_BASE, SCENERY_TIERS, type SceneryChunk, ScenerySync, WORLD_SCENERY_CATALOG, sceneryCatalog, worldSceneryId } from "../src/presentation";
import { WORLD_SCENERY } from "../src/content/world-map";
import type { SceneryItem } from "../src/content/lublin/city";

/** A port that keeps the views it holds and every call, in order. */
class Recorder implements RenderPort {
  readonly views = new Map<EntityId, ViewDescriptor>();
  readonly calls: string[] = [];
  spawn(id: EntityId, view: ViewDescriptor) {
    this.views.set(id, view);
    this.calls.push(`+${id}`);
  }
  despawn(id: EntityId, why?: DespawnReason) {
    this.views.delete(id);
    this.calls.push(`-${id} ${why}`);
  }
  updateTransform() {}
  clear() {
    this.views.clear();
  }
  setCameraMode() {}
  attachCamera() {}
  playEffect() {}
  setAppearance() {}
}

const box = (minX: number, maxX: number, minZ = 0) => ({ minX, maxX, minZ, maxZ: minZ + 100 });
const slotAt = (b: SceneryChunk["bounds"]) => tileSlot(tileOfBounds(b).col, tileOfBounds(b).row);
/** A chunk filed in the tile under its centre, as `pnpm osm:build` files it. */
const tiled = (id: string, bounds: SceneryChunk["bounds"]): SceneryChunk => ({ id, bounds, tile: slotAt(bounds) });

const far = (chunk: string, n = 0): SceneryItem => ({ chunk, view: { kind: "ground", surface: "asphalt", outline: [], n } as unknown as ViewDescriptor, at: { x: 0, y: 0, z: 0 } });
const near = (chunk: string, n = 0): SceneryItem => ({ chunk, view: { kind: "street-props", items: [], n } as unknown as ViewDescriptor, at: { x: 0, y: 0, z: 0 } });

/** A, B and C: A and C share tile 0_0, B is in tile 1_0; the list interleaves the chunks and the rings. */
const A = tiled("A", box(10, 60));
const B = tiled("B", box(300, 400));
const C = tiled("C", box(120, 200));
const ITEMS: readonly SceneryItem[] = [far("A", 1), far("B", 1), far("C", 1), far("A", 2), near("B", 1), near("A", 1), near("C", 1), far("B", 2)];

/** Every view's id by what it is, `chunk|tier|n`. */
const idsOf = (items: readonly SceneryItem[], chunks: readonly SceneryChunk[]): Map<string, EntityId> => {
  const cat = sceneryCatalog(items, () => chunks);
  const out = new Map<string, EntityId>();
  for (const c of cat.chunks()) for (const t of SCENERY_TIERS) cat.itemsOf(c.id, t).forEach((s, i) => out.set(`${c.id}|${t}|${(s.view as unknown as { n: number }).n}`, cat.viewId(c.id, t, i)));
  return out;
};

afterEach(() => vi.restoreAllMocks());

describe("the scenery's view ids per map tile (ADR-0115 point 3, commit 6)", () => {
  it("numbers a tile's views from its slot: its chunks in the table's order, the far ring's before the near one's", () => {
    const ids = idsOf(ITEMS, [A, B, C]);
    const t0 = TILE_VIEW_BASE + tileSlot(0, 0) * TILE_VIEW_SPAN;
    const t1 = TILE_VIEW_BASE + tileSlot(1, 0) * TILE_VIEW_SPAN;
    expect(Object.fromEntries(ids)).toEqual({
      "A|far|1": t0,
      "A|far|2": t0 + 1,
      "A|near|1": t0 + 2,
      "C|far|1": t0 + 3,
      "C|near|1": t0 + 4,
      "B|far|1": t1,
      "B|far|2": t1 + 1,
      "B|near|1": t1 + 2,
    });
  });

  it("keeps every other tile's ids when a tile is added to the index, its views anywhere in the list", () => {
    const before = idsOf(ITEMS, [A, B, C]);
    // A chunk of a new tile 5 km off, its views before and among the others', its chunk second in the table.
    const N = tiled("N", box(5000, 5100, 5000));
    const items = [far("N", 1), ...ITEMS.slice(0, 3), near("N", 1), ...ITEMS.slice(3), far("N", 2)];
    const after = idsOf(items, [A, N, B, C]);
    for (const [k, id] of before) expect(after.get(k), k).toBe(id);
    expect(after.get("N|far|1")).toBe(TILE_VIEW_BASE + slotAt(N.bounds) * TILE_VIEW_SPAN);
  });

  it("keeps the list's ids for chunks off the tiles (a test's, the floor of the determinism test)", () => {
    const off = { id: "X", bounds: box(10, 60) };
    const ids = idsOf([far("X", 1), far("A", 1), near("X", 1)], [off, A]);
    expect(ids.get("X|far|1")).toBe(SCENERY_ID_BASE);
    expect(ids.get("X|near|1")).toBe(SCENERY_ID_BASE + 2);
    expect(ids.get("A|far|1")).toBe(TILE_VIEW_BASE + tileSlot(0, 0) * TILE_VIEW_SPAN);
  });

  it("cuts a tile past its span the same way every time, with one error on the console, and moves no neighbour", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const many = (chunk: string, n: number, make: typeof far) => Array.from({ length: n }, (_, i) => make(chunk, i));
    // A fills the tile but for 3 ids; C's far views take those 3, the rest and C's near ones stay out.
    const items = [...many("A", TILE_VIEW_SPAN - 3, far), ...many("C", 5, far), ...many("C", 2, near), ...many("B", 2, far)];
    const cat = sceneryCatalog(items, () => [A, B, C]);
    for (let k = 0; k < 3; k++) {
      expect(cat.itemsOf("C", "far").map((s) => (s.view as unknown as { n: number }).n)).toEqual([0, 1, 2]);
      expect(cat.itemsOf("C", "near")).toEqual([]);
    }
    expect(cat.viewId("C", "far", 2)).toBe(TILE_VIEW_BASE + tileSlot(0, 0) * TILE_VIEW_SPAN + TILE_VIEW_SPAN - 1);
    expect(cat.viewId("B", "far", 0)).toBe(TILE_VIEW_BASE + tileSlot(1, 0) * TILE_VIEW_SPAN);
    expect(cat.idOf(items.length - 3)).toBeNull();
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]![0])).toMatch(/chunk C \(far\)/);
    // A port never gets an id past the span.
    const port = new Recorder();
    new ScenerySync(port, cat).sync({ x: 50, z: 50 }, []);
    expect([...port.views.keys()].every((id) => id < TILE_VIEW_BASE + (tileSlot(0, 0) + 1) * TILE_VIEW_SPAN || id >= TILE_VIEW_BASE + tileSlot(1, 0) * TILE_VIEW_SPAN)).toBe(true);
    expect(port.views.size).toBe(TILE_VIEW_SPAN + 2);
  });

  it("holds the same views whatever way she came, and after going out and back as after coming in", () => {
    const chunks = [tiled("A", box(0, 100)), tiled("B", box(400, 500)), tiled("C", box(1100, 1200)), tiled("D", box(3100, 3200))];
    const items = [far("A", 1), far("B", 1), far("A", 2), far("C", 1), far("D", 1), near("A", 1), near("B", 1), near("C", 1), near("D", 1)];
    const settle = (path: readonly number[]) => {
      const port = new Recorder();
      const sync = new ScenerySync(port, sceneryCatalog(items, () => chunks));
      for (const x of path) for (let k = 0; k < 6; k++) sync.sync({ x, z: 50 }, []);
      return { views: [...port.views.entries()].sort((a, b) => a[0] - b[0]), slots: [...sync.slots()].sort() };
    };
    const end = settle([450]);
    expect(end.views.every(([id]) => id >= TILE_VIEW_BASE)).toBe(true);
    for (const path of [[3150, 450], [1150, 3150, 50, 450], [50, 1150, 450], [450, 3150, 450]]) expect(settle(path), path.join(" ")).toEqual(end);
  });
});

describe("the game's scenery on its tiles' ids (ADR-0115 commit 6)", () => {
  const index = JSON.parse(readFileSync(new URL("../../app/public/map/index.json", import.meta.url), "utf8")) as MapTileIndex;

  it("files every chunk in the tile the index holds it in", () => {
    const filed = new Map(index.tiles.flatMap((t) => t.chunks.map((c) => [c.id, t.id] as const)));
    for (const c of WORLD_SCENERY_CATALOG.chunks()) {
      const t = tileOfBounds(c.bounds);
      expect(`${t.col}_${t.row}`, c.id).toBe(filed.get(c.id));
      expect(c.tile, c.id).toBe(tileSlot(t.col, t.row));
    }
  });

  it("uses less than half of each tile's span, and gives every view one id, none twice", () => {
    const used = new Map<number, number>();
    for (const c of WORLD_SCENERY_CATALOG.chunks()) for (const t of SCENERY_TIERS) used.set(c.tile!, (used.get(c.tile!) ?? 0) + WORLD_SCENERY_CATALOG.itemsOf(c.id, t).length);
    expect(used.size).toBe(index.tiles.length);
    for (const [slot, n] of used) expect(n, `slot ${slot}`).toBeLessThan(TILE_VIEW_SPAN / 2);
    const ids = WORLD_SCENERY.map((_, i) => worldSceneryId(i));
    expect(ids.every((id) => id !== null && id >= TILE_VIEW_BASE)).toBe(true);
    expect(new Set(ids).size).toBe(WORLD_SCENERY.length);
  });
});
