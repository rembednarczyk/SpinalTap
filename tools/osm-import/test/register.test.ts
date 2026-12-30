import { describe, expect, it } from "vitest";
import { LUBLIN_CHUNKS } from "../../../packages/sim/src/content/lublin";
import { type BuildingContext, makeBuilding } from "../src/buildings.ts";
import type { Area } from "../src/features.ts";
import { REGISTER, loadRegister } from "../src/register.ts";

/** The houses of the register of monuments the map does not mark (G-2253): `data/nid/register.json` and the mark `listed`. */
const { houses, doubtful } = loadRegister();
const buildings = LUBLIN_CHUNKS.flatMap((c) => c.buildings);

describe("the houses of the register of monuments", () => {
  it("are marked on the map, each of them and no other", () => {
    expect(new Set(houses.map((h) => h.id)).size).toBe(houses.length);
    expect(buildings.filter((b) => b.listed).map((b) => b.id).sort()).toEqual(houses.map((h) => h.id).sort());
    expect([REGISTER.get("r18246399"), REGISTER.get("w66293636")]).toEqual(["A/267", "A/526"]);
  });

  it("have each an entry, an object of the register's map and an address", () => {
    expect(houses.filter((h) => !/^A\/\d+$/.test(h.entry) || !/^BK\.\d+$/.test(h.nid) || !h.address || !["outline", "part", "address"].includes(h.match))).toEqual([]);
  });

  it("in doubt stand apart with a reason, on the map and without the mark", () => {
    const by = new Map(buildings.map((b) => [b.id, b]));
    for (const d of doubtful) expect([d.why.length > 0, by.has(d.id), by.get(d.id)?.listed, REGISTER.has(d.id)], d.id).toEqual([true, true, undefined, false]);
    expect(doubtful.map((d) => d.id)).toEqual(expect.arrayContaining(["w66286367", "w66335142"]));
  });
});

describe("the mark of a house", () => {
  const ctx = { src: () => 200, grid: { originX: -100, originZ: -100, cell: 100, cols: 3, rows: 3, heights: Array.from({ length: 9 }, () => 0) }, altitude: 200, range: [2, 4], shopPoints: [], namedPoints: [] } satisfies BuildingContext;
  const of = (id: string, tags: Area["tags"]) => {
    const r = makeBuilding({ id, osmId: 1, tags, ring: [{ x: 0, z: 0 }, { x: 20, z: 0 }, { x: 20, z: 12 }, { x: 0, z: 12 }], holes: 0 }, ctx);
    if (!("ok" in r)) throw new Error(JSON.stringify(r));
    return [r.ok.heritage, r.ok.listed];
  };

  it("is the map's own where it has one, the register's where it has none, and none on a landmark by its use", () => {
    expect(of("w66293636", { building: "yes" })).toEqual([undefined, true]);
    expect(of("w1", { building: "yes" })).toEqual([undefined, undefined]);
    for (const tag of ["historic", "heritage"]) expect(of("w66293636", { building: "apartments", [tag]: "yes" }), tag).toEqual([true, undefined]);
    const landmarks: Area["tags"][] = [{ building: "church" }, { building: "yes", amenity: "townhall" }, { building: "yes", historic: "castle" }];
    for (const tags of landmarks) expect(of("w66293636", tags), JSON.stringify(tags)).toEqual([undefined, undefined]);
  });
});
