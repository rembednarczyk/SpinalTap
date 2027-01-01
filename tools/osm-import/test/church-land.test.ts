import { describe, expect, it } from "vitest";
import { CHURCH_SHARE, churchHouses, churchLand, shareOn } from "../src/church-land.ts";
import type { OsmData, Tags } from "../src/osm.ts";

/** The houses on church land, which no graffiti goes on (ADR-0143 P3i). */

const square = (x0: number, x1: number) => [{ x: x0, z: 0 }, { x: x1, z: 0 }, { x: x1, z: 10 }, { x: x0, z: 10 }];
const house = (id: string, x: number) => ({ id, x: x + 5, z: 5, outline: [-5, -5, 5, -5, 5, 5, -5, 5] });

describe("the houses on church land", () => {
  it("are those with over 0.4 of their outline on it", () => {
    expect(CHURCH_SHARE).toBe(0.4);
    const land = [square(0, 20)];
    expect([shareOn(square(5, 15), land), shareOn(square(15, 25), land), shareOn(square(30, 40), land)]).toEqual([1, 0.5, 0]);
    const chunks = [{ buildings: [house("in", 5), house("over", 15.5), house("under", 16.5), house("off", 40)] }] as never;
    expect([...churchHouses(chunks, land)]).toEqual(["in", "over"]);
  });

  it("count two pieces of land under one house together, one under another once", () => {
    expect(shareOn(square(0, 10), [square(0, 3), square(7, 10)])).toBeCloseTo(0.6, 9);
    expect(shareOn(square(0, 10), [square(0, 5), square(0, 5)])).toBe(0.5);
  });

  it("know the land by its use or by its monastery, no other", () => {
    const of = (tags: Tags): number => churchLand({
      nodes: new Map([[1, [51.25, 22.56]], [2, [51.25, 22.561]], [3, [51.251, 22.561]]].map(([id, at]) => [id, { id, lat: (at as number[])[0], lon: (at as number[])[1] }])),
      ways: new Map([[7, { id: 7, nodes: [1, 2, 3, 1], tags }]]),
      relations: new Map(),
    } as unknown as OsmData).length;
    expect([of({ landuse: "religious" }), of({ amenity: "monastery" }), of({ landuse: "residential" }), of({ amenity: "school" })]).toEqual([1, 1, 0, 0]);
  });
});
