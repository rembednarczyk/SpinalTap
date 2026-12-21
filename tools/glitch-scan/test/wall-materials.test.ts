import { describe, expect, it } from "vitest";
import { SWATCH } from "../../../packages/engine/src/renderer/mapcity/landmarks/kit";
import type { TowerEntry } from "./landmark-towers";
import { colourFaults, drawnColours, unreadableTags } from "./osm-colour-drawn";
import { PLASTERS, copperGreenTags, greenTag } from "./wall-materials";

/**
 * The glitch scan's check `osm-colour-drawn` (G-1675) on the cases of the checks it took in:
 * `brick-plastered` (G-244), a brick building drawn in a plaster, and `green-wall-plastered`
 * (G-272), a part green in OSM, walls and roof, with no material, sheet copper gone green drawn
 * as mint render. On the map neither has a place today (the town hall's top takes its sand from
 * its recipe), so these cases keep the check able to fire on every plaster.
 */
const entry = (plaster: string, roofColor = "#7a3b2e"): TowerEntry => ({ id: "w1", x: 10.4, z: -3.6, frame: { style: { plaster, roofColor }, b: { name: "Wieża" } } }) as unknown as TowerEntry;
const tags = (t: Record<string, string>) => () => t;

describe("osm-colour-drawn (G-1675)", () => {
  it("reads green names and hexes whose green leads, not sand, grey or red (G-272)", () => {
    for (const v of ["green", "Dark Green", "olive_drab", "#008000", "#5a9a80", "#4a7"]) expect(greenTag(v), v).toBe(true);
    for (const v of [undefined, "", "#d9c08c", "#808080", "#a03020", "#40a0c0", "mint", "#12345"]) expect(greenTag(v), String(v)).toBe(false);
  });

  it("takes walls and roof green with no material for copper, not brick, nor a green roof alone (G-272)", () => {
    expect(copperGreenTags({ "building:colour": "#5a9a80", "roof:colour": "green" })).toBe(true);
    expect(copperGreenTags({ "building:colour": "#5a9a80", "roof:colour": "green", "building:material": "brick" })).toBe(false);
    expect(copperGreenTags({ "building:colour": "#d9c08c", "roof:colour": "green" })).toBe(false);
    expect(copperGreenTags({ "roof:colour": "green" })).toBe(false);
  });

  it("reports brick in every plaster, and brick in its own colour not (brick-plastered, G-244)", () => {
    const brick = tags({ "building:material": "brick" });
    for (const p of PLASTERS) expect(colourFaults([entry(p)], brick), p).toEqual([{ at: "10,-4", what: `w1 Wieża: walls building:material=brick in plaster ${p}` }]);
    expect(colourFaults([entry(SWATCH.brick), entry("#93503a")], brick)).toEqual([]);
  });

  it("reports green copper in every plaster, and copper in its patina not (green-wall-plastered, G-272)", () => {
    const copper = tags({ "building:colour": "green", "roof:colour": "green" });
    for (const p of PLASTERS) expect(colourFaults([entry(p, SWATCH.patina)], copper)[0]?.what, p).toMatch(new RegExp(`^w1 Wieża: walls .*green walls and roof \\(copper\\) in plaster ${p}$`));
    expect(colourFaults([entry(SWATCH.patina, SWATCH.patina)], copper)).toEqual([]);
  });

  it("reports a colour or a material drawn off, walls and roof apart, and passes the map's shade", () => {
    const at = { at: "10,-4" };
    expect(colourFaults([entry("#e6e3dc", "#454b52")], tags({ "building:colour": "lightgrey", "roof:colour": "green" }))).toEqual([{ ...at, what: "w1 Wieża: roof roof:colour=green drawn #454b52 (ΔE 35)" }]);
    expect(colourFaults([entry("#6f7780", "#46494f")], tags({ "building:colour": "beige", "roof:material": "roof_tiles" }))).toEqual([
      { ...at, what: "w1 Wieża: walls building:colour=beige drawn #6f7780 (ΔE 38)" },
      { ...at, what: "w1 Wieża: roof roof:material=roof_tiles drawn #46494f (ΔE 17 off tiles)" },
    ]);
    expect(colourFaults([entry("#d9c08c", "#7a3b2e")], tags({ "building:colour": "#dbc6af", "roof:material": "roof_tiles" }))).toEqual([]);
  });

  it("draws a landmark's upper zone and its crown as its recipe does", () => {
    const tier = { material: "plaster", colour: "sand", split: 20, upper: "patina" };
    const f = { landmark: { part: { tier, crown: { kind: "helm" } } }, style: { plaster: SWATCH.sand, roofColor: "#000000" } } as unknown as TowerEntry["frame"];
    expect(drawnColours(f)).toEqual({ walls: [SWATCH.sand, SWATCH.patina], roof: [SWATCH.patina] });
    const roofed = { ...f, landmark: { part: { tier: { ...tier, roofing: "metal" }, crown: { kind: "roof" } } } } as unknown as TowerEntry["frame"];
    expect(drawnColours(roofed).roof).toEqual([SWATCH.roofMetal]);
  });

  it("reports a colour or material it cannot read, and none it can", () => {
    expect(unreadableTags([entry("#ffffff")], tags({ "roof:colour": "ciemny", "roof:material": "eternit", "building:colour": "#DBC6AF" }))).toEqual([{ at: "10,-4", what: "w1 Wieża: roof:colour=ciemny, roof:material=eternit" }]);
    expect(unreadableTags([entry("#ffffff")], tags({ "roof:colour": "silver", "roof:material": "metal sheet" }))).toEqual([]);
  });
});
