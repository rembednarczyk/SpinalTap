import { describe, expect, it } from "vitest";
import { type DespawnReason, type EntityId, type RenderPort, SCENERY_NEAR_RADIUS, SCENERY_NEAR_UNLOAD_RADIUS, type ViewDescriptor } from "@seki/core";
import { SCENERY_ID_BASE, ScenerySync, sceneryCatalog } from "../src/presentation";
import type { SceneryItem } from "../src/content/lublin/city";
import { parkedTakenFlag } from "../src/content/parked-taken";

/** A port that keeps the views it holds and every call, in order. */
class Recorder implements RenderPort {
  readonly views = new Map<EntityId, ViewDescriptor>();
  readonly calls: string[] = [];
  spawn(id: EntityId, view: ViewDescriptor) {
    this.views.set(id, view);
    this.calls.push(`+${id - SCENERY_ID_BASE}`);
  }
  despawn(id: EntityId, why?: DespawnReason) {
    this.views.delete(id);
    this.calls.push(`-${id - SCENERY_ID_BASE} ${why}`);
  }
  updateTransform() {}
  clear() {
    this.views.clear();
  }
  setCameraMode() {}
  attachCamera() {}
  playEffect() {}
  setAppearance() {}
  /** The calls since the last look. */
  take(): string[] {
    return this.calls.splice(0);
  }
}

const box = (minX: number, maxX: number) => ({ minX, maxX, minZ: 0, maxZ: 100 });
/** Four chunks along x: A at the origin, B 300 m off, C 1000 m off (its furniture past the near ring), D 3000 m off (past both). */
const CHUNKS = [
  { id: "A", bounds: box(0, 100) },
  { id: "B", bounds: box(400, 500) },
  { id: "C", bounds: box(1100, 1200) },
  { id: "D", bounds: box(3100, 3200) },
];
const far = (chunk: string): SceneryItem => ({ chunk, view: { kind: "ground", surface: "asphalt", outline: [] } as unknown as ViewDescriptor, at: { x: 0, y: 0, z: 0 } });
/** The places of the test's two parked cars, A's and B's (`parkedPlace`). */
const CAR_0 = "50.0,50.0";
const CAR_1 = "450.0,50.0";
const near = (chunk: string, parked?: string): SceneryItem => ({ chunk, view: { kind: "street-props", items: [] }, at: { x: 0, y: 0, z: 0 }, ...(parked !== undefined ? { parked } : {}) });
/** The list interleaves the chunks and the rings, as `WORLD_SCENERY` does: buildings of every chunk, then the furniture. */
const ITEMS: readonly SceneryItem[] = [far("A"), far("B"), far("A"), far("C"), far("D"), near("A"), near("B"), near("C"), near("D"), near("A", CAR_0), near("B", CAR_1)];
const catalog = () => sceneryCatalog(ITEMS, () => CHUNKS);
const at = (x: number) => ({ x, z: 50 });
const idsOf = (port: Recorder) => [...port.views.keys()].map((id) => id - SCENERY_ID_BASE).sort((a, b) => a - b);

describe("the scenery in two rings round the player (ADR-0115)", () => {
  it("takes every slot in its ring at the first sync, unbudgeted, the views in the list's order", () => {
    const port = new Recorder();
    const sync = new ScenerySync(port, catalog());
    sync.sync(at(50), []);
    // A and B in both rings, C's buildings in the far one; D in neither.
    expect(port.take()).toEqual(["+0", "+1", "+2", "+3", "+5", "+6", "+9", "+10"]);
    expect([...sync.slots()].sort()).toEqual(["A|far", "A|near", "B|far", "B|near", "C|far"]);
    // Nothing moves while she stands.
    sync.sync(at(50), []);
    expect(port.take()).toEqual([]);
  });

  it("takes nothing in without a player and nothing out until she is", () => {
    const port = new Recorder();
    const sync = new ScenerySync(port, catalog());
    sync.sync(null, []);
    expect(port.take()).toEqual([]);
    sync.sync(at(50), []);
    expect(port.take()).toHaveLength(8);
    sync.sync(null, []);
    expect(port.take()).toEqual([]);
  });

  it("puts the slots out first, then at most two in a sync, the nearest first", () => {
    const port = new Recorder();
    const sync = new ScenerySync(port, catalog());
    sync.sync(at(50), []);
    port.take();
    // Over to D: A and B out of both rings, C's furniture in (C is 1900 m off: its buildings go too).
    sync.sync(at(3150), []);
    // Out in the table's order, a chunk's furniture before its buildings, the views backwards; then D's buildings and furniture in.
    expect(port.take()).toEqual(["-9 unloaded", "-5 unloaded", "-2 unloaded", "-0 unloaded", "-10 unloaded", "-6 unloaded", "-1 unloaded", "-3 unloaded", "+4", "+8"]);
    expect(idsOf(port)).toEqual([4, 8]);
    // Back: two slots a sync, the nearest first (A's before B's, the far ring before the near on a tie).
    sync.sync(at(50), []);
    expect(port.take()).toEqual(["-8 unloaded", "-4 unloaded", "+0", "+2", "+5", "+9"]);
    sync.sync(at(50), []);
    expect(port.take()).toEqual(["+1", "+6", "+10"]);
    sync.sync(at(50), []);
    expect(port.take()).toEqual(["+3"]);
    expect(idsOf(port)).toEqual([0, 1, 2, 3, 5, 6, 9, 10]);
  });

  it("keeps a slot past its ring until past the unload radius (hysteresis)", () => {
    const port = new Recorder();
    const sync = new ScenerySync(port, catalog());
    // C's furniture: in at 700 m from its bounds, kept to 764 m.
    sync.sync(at(1100 - SCENERY_NEAR_RADIUS), []);
    expect(sync.slots()).toContain("C|near");
    sync.sync(at(1100 - (SCENERY_NEAR_RADIUS + SCENERY_NEAR_UNLOAD_RADIUS) / 2), []);
    expect(sync.slots()).toContain("C|near");
    sync.sync(at(1100 - SCENERY_NEAR_UNLOAD_RADIUS - 1), []);
    expect(sync.slots()).not.toContain("C|near");
    sync.sync(at(1100 - SCENERY_NEAR_RADIUS - 1), []);
    expect(sync.slots()).not.toContain("C|near");
    sync.sync(at(1100), []);
    expect(sync.slots()).toContain("C|near");
  });

  it("holds the same views wherever she came from, and after going out and back as after coming in", () => {
    const settle = (path: readonly number[]) => {
      const port = new Recorder();
      const sync = new ScenerySync(port, catalog());
      for (const x of path) for (let k = 0; k < 6; k++) sync.sync(at(x), []);
      return { ids: idsOf(port), views: [...port.views.entries()].sort((a, b) => a[0] - b[0]), slots: [...sync.slots()].sort() };
    };
    const end = settle([450]);
    expect(end.ids).toEqual([0, 1, 2, 3, 5, 6, 7, 9, 10]);
    for (const path of [[3150, 450], [1150, 3150, 50, 450], [50, 1150, 450], [450, 3150, 450]]) expect(settle(path), path.join(" ")).toEqual(end);
  });

  it("leaves out the parked cars she took, and takes one out as she takes it, for good", () => {
    const port = new Recorder();
    const sync = new ScenerySync(port, catalog());
    sync.sync(at(50), [parkedTakenFlag(CAR_1)]);
    expect(idsOf(port)).not.toContain(10);
    expect(idsOf(port)).toContain(9);
    port.take();
    sync.sync(at(50), [parkedTakenFlag(CAR_1), parkedTakenFlag(CAR_0)]);
    expect(port.take()).toEqual(["-9 removed"]);
    // Out with its chunk and back: it stays out.
    const flags = [parkedTakenFlag(CAR_1), parkedTakenFlag(CAR_0)];
    for (let k = 0; k < 4; k++) sync.sync(at(3150), flags);
    for (let k = 0; k < 6; k++) sync.sync(at(50), flags);
    expect(idsOf(port)).toEqual([0, 1, 2, 3, 5, 6]);
  });

  it("puts out only what it put in: a car never shown or taken away does not go again with its chunk", () => {
    const port = new Recorder();
    const sync = new ScenerySync(port, catalog());
    // B's car (10) taken before the start, A's (9) taken while shown.
    sync.sync(at(50), [parkedTakenFlag(CAR_1)]);
    sync.sync(at(50), [parkedTakenFlag(CAR_1), parkedTakenFlag(CAR_0)]);
    port.take();
    sync.sync(at(3150), [parkedTakenFlag(CAR_1), parkedTakenFlag(CAR_0)]);
    expect(port.take().filter((c) => c.startsWith("-"))).toEqual(["-5 unloaded", "-2 unloaded", "-0 unloaded", "-6 unloaded", "-1 unloaded", "-3 unloaded"]);
  });

  it("forgets its rings on a reset: the next sync takes every slot round her in again, as at the start", () => {
    const port = new Recorder();
    const sync = new ScenerySync(port, catalog());
    sync.sync(at(50), []);
    const first = port.take();
    port.clear();
    sync.reset();
    sync.sync(at(50), []);
    expect(port.take()).toEqual(first);
    expect(idsOf(port)).toEqual([0, 1, 2, 3, 5, 6, 9, 10]);
  });

  it("takes a list handed in whole as one chunk in both rings wherever she is", () => {
    const port = new Recorder();
    const sync = new ScenerySync(port, sceneryCatalog(ITEMS));
    sync.sync(at(1e6), []);
    expect(port.take()).toEqual(ITEMS.map((_, i) => `+${i}`));
  });

  it("refuses a view naming a chunk the catalog lacks", () => {
    expect(() => sceneryCatalog([far("Z")], () => CHUNKS).chunks()).toThrow(/chunk Z/);
  });
});
