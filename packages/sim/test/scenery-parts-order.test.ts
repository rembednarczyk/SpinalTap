import { afterEach, describe, expect, it, vi } from "vitest";
import type { ViewDescriptor } from "@seki/core";
import { MAP_CHUNKS, ROOM_DETAIL_SCENERY, listedScenery, worldSceneryOf } from "../src";
import { ALCHEMIA_HALL_PROPS, ALCHEMIA_ROOF_PROPS, C7_PROPS, FRONT_GREEN_PROPS, FRONT_PLAZA_PROPS, FRONT_ROOM_MODELS, P1_CARS, P2_CARS } from "../src/content/alchemia";
import { KANAL_SCENERY } from "../src/content/district-kanal";
import type { SceneryItem } from "../src/content/lublin/city";
import { STREET_PROPS_ON_WALLS } from "../src/content/lamps-on-walls";
import { W3_SCENERY } from "../src/content/tessen-w3";
import { WORLD_BARRIERS } from "../src/content/world-barriers";

/**
 * The order of the scenery's sources within a chunk's views (ADR-0115 A2, #1377): a chunk's slot numbers its
 * views in this order (the tile's ids, commit 6), so a source moved within `sceneryParts` moves the ids of every
 * view after it in the tile, though `WORLD_SCENERY` and a chunk's views move together and no other test sees it.
 */
const SOURCES = ["chunk", "kanal", "furniture", "parked", "p1", "barriers", "w3", "p2", "alchemia", "rooms"] as const;
type Source = (typeof SOURCES)[number];

const ALCHEMIA_LISTS: ReadonlySet<unknown> = new Set([FRONT_GREEN_PROPS, ALCHEMIA_HALL_PROPS, ALCHEMIA_ROOF_PROPS, FRONT_PLAZA_PROPS, C7_PROPS, FRONT_ROOM_MODELS]);
const KANAL_VIEWS: ReadonlySet<ViewDescriptor> = new Set(KANAL_SCENERY.map((s) => s.view));
const W3_VIEWS: ReadonlySet<ViewDescriptor> = new Set(W3_SCENERY.map((s) => s.view));
const ROOM_VIEWS: ReadonlySet<ViewDescriptor> = new Set(ROOM_DETAIL_SCENERY.map((s) => s.view));
const at = (s: SceneryItem, p: { readonly x: number; readonly z: number; readonly yaw: number }) => s.at.x === p.x && s.at.z === p.z && s.yaw === p.yaw;

/** Where a view of a chunk comes from, by the very lists the parts are made of. */
const sourceOf = (s: SceneryItem): Source => {
  const v = s.view;
  if (KANAL_VIEWS.has(v)) return "kanal";
  if (W3_VIEWS.has(v)) return "w3";
  if (ROOM_VIEWS.has(v)) return "rooms";
  if (v.kind === "vehicle") {
    if (s.parked !== undefined) return "parked";
    if (P1_CARS.some((p) => at(s, p))) return "p1";
    if (P2_CARS.some((p) => at(s, p))) return "p2";
    throw new Error(`a car of chunk ${s.chunk} at ${s.at.x}, ${s.at.z} from no known source`);
  }
  if (v.kind === "street-props") {
    if (v.items === WORLD_BARRIERS[s.chunk]) return "barriers";
    if (ALCHEMIA_LISTS.has(v.items)) return "alchemia";
    // The furniture as drawn: the map's, with its lamps on the low walls' crowns (G-1122).
    if (v.items === STREET_PROPS_ON_WALLS[s.chunk] || v.items.length === 0) return "furniture";
    throw new Error(`a street-props view of chunk ${s.chunk} from no known source`);
  }
  return "chunk";
};

afterEach(() => vi.restoreAllMocks());

describe("the scenery's sources in a chunk (ADR-0115 A2, #1377)", () => {
  it("lists each chunk's views by source in the list's order: its own, the footbridge, the furniture, the parked cars, P-1, the barriers, W-3, P-2, Alchemia, the rooms", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const seen = new Set<Source>();
    for (const c of MAP_CHUNKS) {
      const order = worldSceneryOf(c.id).map(sourceOf);
      order.forEach((s) => seen.add(s));
      const rank = order.map((s) => SOURCES.indexOf(s));
      const back = rank.findIndex((r, i) => i > 0 && r < rank[i - 1]!);
      expect(back, `chunk ${c.id}: ${order[back - 1]} before ${order[back]}`).toBe(-1);
    }
    // Every source is in some chunk, so each pair of them is ordered somewhere.
    expect([...seen].sort()).toEqual([...SOURCES].sort());
    // No view of the game's names a chunk off the map.
    expect(error).not.toHaveBeenCalled();
  });

  it("tells a view naming a chunk off the map once on the console, and hands the rest out as without it", () => {
    const view = (chunk: string, n: number): SceneryItem => ({ chunk, view: { kind: "street-props", items: [], n } as unknown as ViewDescriptor, at: { x: 0, y: 0, z: 0 } });
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const list = [view("A", 0), view("nowhere", 1), view("B", 2), view("A", 3), view("nowhere", 4)];
    const part = listedScenery(() => list, () => [{ id: "A" }, { id: "B" }]);
    expect(part.of("A")).toEqual([list[0], list[3]]);
    expect(part.of("B")).toEqual([list[2]]);
    expect(part.of("nowhere")).toEqual(list.filter((s) => s.chunk === "nowhere"));
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]![0])).toContain("2 view(s) name chunk nowhere");
    // The whole list as it was: the game goes on.
    expect(part.all()).toBe(part.all());
    expect(part.all()).toEqual(list);
    const quiet = listedScenery(() => [view("A", 0)], () => [{ id: "A" }]);
    quiet.of("A");
    expect(error).toHaveBeenCalledTimes(1);
  });
});
