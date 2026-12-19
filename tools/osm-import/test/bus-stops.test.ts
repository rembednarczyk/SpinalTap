// Lublin's map tiles in before a module of the city loads (ADR-0114 E1a).
import "../src/tiles-install.ts";
import { describe, expect, it } from "vitest";
import { loadBdotBusStops } from "../../gugik/src/extracts.ts";
import { STOP_NAME_PAIR, STOP_PAIR, stopName, withBdotStops } from "../src/bus-stops.ts";
import { type Pt, pointInRing } from "../src/geometry.ts";
import { CITY_TABLES } from "../src/tile-tables.ts";

const stop = (id: string, x: number, z: number, name: string | null = null) => ({ id, name, at: { x, z } });
const open = { onRoad: () => false, inBuilding: () => false };

describe("bus stops of OSM with BDOT10k's (decyzja 17.12)", () => {
  it("add a BDOT10k stop with no OSM post near, keep OSM's place of a pair", () => {
    const m = withBdotStops([{ x: 0, z: 0 }], [], [stop("a", STOP_PAIR - 1, 0), stop("b", STOP_PAIR + 1, 0)], open);
    expect(m.posts).toEqual([{ x: 0, z: 0 }, { x: STOP_PAIR + 1, z: 0 }]);
    expect([m.added, m.paired, m.moved]).toEqual([["b"], ["a"], 0]);
  });

  it("pair a stop with an OSM post of its name farther off, not with one of another name", () => {
    const named = [{ name: stopName("Brama Krakowska 01"), at: { x: 0, z: 0 } }];
    const m = withBdotStops([{ x: 0, z: 0 }], named, [stop("a", 26, 0, "Brama Krakowska 01"), stop("b", 0, 26, "Brama Krakowska 02"), stop("c", STOP_NAME_PAIR + 1, 0, "Brama Krakowska 01")], open);
    expect([m.added, m.paired]).toEqual([["b", "c"], ["a"]]);
  });

  it("move an OSM post on the carriageway to its BDOT10k stop by the kerb", () => {
    const road = (p: Pt) => p.z < 2;
    const m = withBdotStops([{ x: 0, z: 0 }], [], [stop("a", 3, 4)], { ...open, onRoad: road });
    expect([m.posts, m.moved]).toEqual([[{ x: 3, z: 4 }], 1]);
    // Both on the carriageway: OSM's post stays.
    expect(withBdotStops([{ x: 0, z: 0 }], [], [stop("a", 3, 1)], { ...open, onRoad: road }).posts).toEqual([{ x: 0, z: 0 }]);
  });

  it("leave out a stop OSM lacks on a carriageway or in a building", () => {
    const m = withBdotStops([], [], [stop("a", 0, 0), stop("b", 50, 0)], { onRoad: (p) => p.x < 1, inBuilding: (p) => p.x > 49 });
    expect([m.posts, m.rejected]).toEqual([[], [{ id: "a", why: "road" }, { id: "b", why: "building" }]]);
  });
});

describe("the map's bus stops from BDOT10k", () => {
  const bdot = loadBdotBusStops();
  const chunks = CITY_TABLES.chunks;
  const inMap = bdot.filter((s) => chunks.some((c) => s.at.x >= c.bounds.minX && s.at.x < c.bounds.maxX && s.at.z >= c.bounds.minZ && s.at.z < c.bounds.maxZ));
  const posts = chunks.flatMap((c) => Array.from({ length: (c.busStops?.length ?? 0) / 2 }, (_, k) => ({ x: c.busStops![2 * k]!, z: c.busStops![2 * k + 1]! })));
  const taken = inMap.filter((s) => posts.some((p) => p.x === s.at.x && p.z === s.at.z));

  it("hold the stops over the map, those OSM lacks among the chunks' posts", () => {
    expect([bdot.length, inMap.length, taken.length]).toEqual([40, 34, 6]);
  });

  it("stand none of those taken on a carriageway or in a building", () => {
    const ringOf = (flat: readonly number[], dx = 0, dz = 0): Pt[] => Array.from({ length: flat.length / 2 }, (_, k) => ({ x: flat[2 * k]! + dx, z: flat[2 * k + 1]! + dz }));
    const bad = taken.flatMap((s) => {
      const c = chunks.find((k) => s.at.x >= k.bounds.minX && s.at.x < k.bounds.maxX && s.at.z >= k.bounds.minZ && s.at.z < k.bounds.maxZ)!;
      const top = c.ground.filter((g) => pointInRing(s.at, ringOf(g.outline))).at(-1)?.surface;
      const inside = chunks.some((k) => k.buildings.some((b) => pointInRing(s.at, ringOf(b.outline, b.x, b.z))));
      return top === "road" || inside ? [`${s.name} ${top} ${inside}`] : [];
    });
    expect(bad).toEqual([]);
  });
});
