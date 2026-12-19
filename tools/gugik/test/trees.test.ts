import { describe, expect, it } from "vitest";
import { worldToPuwg } from "../../osm-import/src/project.ts";
import { GugikTrees, MATCH_REACH, pairTrees, parseVegetation, treeRow, vegetationElements } from "../src/trees.ts";

/** A square ring of half-side `r` round (e, n) at heights z0 and z1, as the sheet's posLists. */
const ring = (e: number, n: number, r: number, z0: number, z1: number): string =>
  [z0, z1].map((z) => `<gml:posList>${[e - r, n - r, e + r, n - r, e + r, n + r, e - r, n + r].map((v, i) => (i % 2 ? `${v} ${z}` : `${v}`)).join(" ")}</gml:posList>`).join("");

/** One object of the sheet as GUGiK writes it. */
const object = (id: string, height: number, geometry: string): string =>
  `<veg:SolitaryVegetationObject gml:id="${id}"><gen:stringAttribute name="h_nmt">\n<gen:value>200.5</gen:value></gen:stringAttribute><veg:height uom="m">${height}</veg:height><veg:lod1Geometry>${geometry}</veg:lod1Geometry></veg:SolitaryVegetationObject>`;

const at = worldToPuwg({ x: 100, z: 50 });
/** A tree of 16 m at world (100, 50): trunk 0.5 m across, crown 4.4 m round a centre 0.3 m off the trunk's. */
const trunk = ring(at.e, at.n, 0.35, 200.5, 206);
const crown = ring(at.e + 0.3, at.n, 3.1, 205.7, 216.5);

describe("GUGiK's 3D trees (decision of 18.12)", () => {
  it("cuts a sheet's text into objects across the stretches it is streamed in", () => {
    const text = `<core:CityModel>${object("A", 16, crown)}${object("A-1", 16, trunk)}</core:CityModel>`;
    const cut = text.indexOf("A-1") - 20;
    const first = vegetationElements(text.slice(0, cut));
    const second = vegetationElements(first.rest + text.slice(cut));
    expect(first.elements).toHaveLength(1);
    expect(second.elements).toHaveLength(1);
    expect(second.rest).toBe("</core:CityModel>");
    expect(parseVegetation(second.elements[0]!)).toMatchObject({ id: "A-1", ground: 200.5, height: 16 });
    expect(parseVegetation(object("B", 16, ""))).toBeUndefined();
  });

  it("pairs crown and trunk by their ids either way round: the trunk's place, the crown's height and reach", () => {
    const parts = (crownId: string, trunkId: string) => [object(crownId, 16, crown), object(trunkId, 16, trunk)].map((el) => parseVegetation(el)!);
    for (const objects of [parts("A", "A-1"), parts("A-1", "A")]) {
      const trees = pairTrees(objects);
      expect(trees).toHaveLength(1);
      expect(trees[0]!.x).toBeCloseTo(100, 1);
      expect(trees[0]!.z).toBeCloseTo(50, 1);
      expect(trees[0]!.height).toBe(16);
      expect(trees[0]!.crown).toBeCloseTo(3.1 * Math.SQRT2, 2);
    }
    // An object of no pair is a tree at its own place.
    expect(pairTrees([parseVegetation(object("C", 9, trunk))!]).map(treeRow)).toEqual([[100, 50, 9, 0.5]]);
  });

  it("finds the tree nearest a tree of the game within 3 m, none farther", () => {
    const trees = new GugikTrees([
      { x: 10, z: 10, height: 12, crown: 3.3 },
      { x: 11.5, z: 10, height: 20, crown: 5.5 },
      { x: 30, z: 10, height: 8, crown: 2.2 },
    ]);
    expect(trees.nearest({ x: 10.6, z: 10 })?.height).toBe(12);
    expect(trees.nearest({ x: 11, z: 10 })?.height).toBe(20);
    expect(trees.nearest({ x: 30, z: 10 + MATCH_REACH - 0.05 })?.height).toBe(8);
    expect(trees.nearest({ x: 30, z: 10 + MATCH_REACH + 0.05 })).toBeNull();
    expect(trees.nearest({ x: 20, z: 10 })).toBeNull();
  });
});
