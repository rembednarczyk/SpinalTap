import { describe, expect, it } from "vitest";
import { PLASTER_SWATCHES } from "../../../packages/engine/src/renderer/mapcity/facade-style";
import type { TowerEntry } from "./landmark-towers";
import { copperGreenTags, greenTag, plasteredWalls } from "./wall-materials";

/**
 * The glitch scan's check `green-wall-plastered` (G-272): a part green in OSM, walls and roof, with
 * no material, is sheet copper gone green, and a plaster wall colour passes it off as mint render.
 * On the map it has no place today (the town hall's top takes its sand from its recipe), so these
 * cases keep the guard able to fire.
 */
const entry = (plaster: string): TowerEntry => ({ id: "w1", x: 10.4, z: -3.6, frame: { style: { plaster }, b: { name: "Wieża" } } }) as unknown as TowerEntry;

describe("green-wall-plastered (G-272)", () => {
  it("reads green names and hexes whose green leads, not sand, grey or red", () => {
    for (const v of ["green", "Dark Green", "olive_drab", "#008000", "#5a9a80", "#4a7"]) expect(greenTag(v), v).toBe(true);
    for (const v of [undefined, "", "#d9c08c", "#808080", "#a03020", "#40a0c0", "mint", "#12345"]) expect(greenTag(v), String(v)).toBe(false);
  });

  it("takes walls and roof green with no material, not brick, nor a green roof alone", () => {
    expect(copperGreenTags({ "building:colour": "#5a9a80", "roof:colour": "green" })).toBe(true);
    expect(copperGreenTags({ "building:colour": "#5a9a80", "roof:colour": "green", "building:material": "brick" })).toBe(false);
    expect(copperGreenTags({ "building:colour": "#d9c08c", "roof:colour": "green" })).toBe(false);
    expect(copperGreenTags({ "roof:colour": "green" })).toBe(false);
  });

  it("reports copper drawn in a plaster, and leaves a wall in its own colour alone", () => {
    const plaster = PLASTER_SWATCHES[0]!;
    expect(plasteredWalls([entry(plaster)], "copper")).toEqual([{ at: "10,-4", what: `w1 Wieża: copper in plaster ${plaster.toLowerCase()}` }]);
    expect(plasteredWalls([entry("#5a9a80")], "copper")).toEqual([]);
  });
});
