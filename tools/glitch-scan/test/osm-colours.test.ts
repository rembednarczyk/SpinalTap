import { describe, expect, it } from "vitest";
import { FAMILIES, deltaE, deltaELab, familyDistance, lab, parseColour, parseMaterial } from "./osm-colours";
import { FAMILY_LIMIT, LIMIT } from "./osm-colour-drawn";

/** The map's colours and materials as the scan reads them (G-1675): pure functions, no city. */
describe("osm-colours (G-1675)", () => {
  it("reads hexes, CSS names in any spelling and the first of a list, not other words", () => {
    expect(parseColour("#DBC6AF")).toBe("#dbc6af");
    expect(parseColour("#4a7")).toBe("#44aa77");
    expect(parseColour(" Light Grey ")).toBe("#d3d3d3");
    expect(parseColour("dark_green")).toBe("#006400");
    expect(parseColour("silver;green")).toBe("#c0c0c0");
    for (const v of [undefined, "", "ciemny", "#12345", "#ggg", "bronze"]) expect(parseColour(v), String(v)).toBeNull();
  });

  it("puts sRGB in CIELAB: white at L 100, black at 0, red's a and b as published", () => {
    const close = (v: readonly number[], to: readonly number[]) => v.forEach((x, i) => expect(x).toBeCloseTo(to[i]!, 1));
    close(lab("#ffffff"), [100, 0, 0]);
    close(lab("#000000"), [0, 0, 0]);
    close(lab("#ff0000"), [53.24, 80.09, 67.2]);
    close(lab("#808080"), [53.59, 0, 0]);
  });

  it("measures CIEDE2000 as Sharma, Wu and Dalal's test pairs (2005) have it, both ways round", () => {
    const pairs: [[number, number, number], [number, number, number], number][] = [
      [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
      [[50, 3.1571, -77.2803], [50, 0, -82.7485], 2.8615],
      [[50, 0, 0], [50, -1, 2], 2.3669],
      [[50, 2.5, 0], [73, 25, -18], 27.1492],
      [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
    ];
    for (const [p, q, d] of pairs) {
      expect(deltaELab(p, q)).toBeCloseTo(d, 3);
      expect(deltaELab(q, p)).toBeCloseTo(d, 3);
    }
    expect(deltaE("#5a9a80", "#5a9a80")).toBe(0);
  });

  it("keeps a name's muted shade near it and other hues far: a patina for `green`, sand for `yellow`, not clay for `grey`", () => {
    expect(deltaE("#008000", "#5a9a80")).toBeLessThan(LIMIT);
    expect(deltaE("#ffff00", "#d9c08c")).toBeLessThan(LIMIT);
    expect(deltaE("#d3d3d3", "#e6e3dc")).toBeLessThan(LIMIT);
    expect(deltaE("#808080", "#7a3b2e")).toBeGreaterThan(LIMIT);
    expect(deltaE("#a52a2a", "#5a9a80")).toBeGreaterThan(LIMIT);
    expect(deltaE("#f5f5dc", "#2f3238")).toBeGreaterThan(LIMIT);
  });

  it("reads materials as their families, plaster as none, and an unknown one as unreadable", () => {
    expect(parseMaterial("brick")).toBe("brick");
    expect(parseMaterial("roof_tiles")).toBe("tiles");
    expect(parseMaterial("metal sheet")).toBe("metal");
    expect(parseMaterial(" Limestone ")).toBe("stone");
    expect(parseMaterial("render")).toBe("plaster");
    for (const v of [undefined, "", "eternit", "glass"]) expect(parseMaterial(v), String(v)).toBeNull();
  });

  it("holds each family's shades in it and the other families' far: brick red-brown, tiles red or brown, metal grey or green, stone", () => {
    for (const [f, shades] of Object.entries(FAMILIES)) for (const h of shades) expect(familyDistance(h, f as keyof typeof FAMILIES)).toBe(0);
    expect(familyDistance("#93503a", "brick")).toBeLessThan(FAMILY_LIMIT);
    expect(familyDistance("#4f7f6f", "metal")).toBeLessThan(FAMILY_LIMIT);
    expect(familyDistance("#3d4048", "metal")).toBeLessThan(FAMILY_LIMIT);
    expect(familyDistance("#aaa392", "stone")).toBeLessThan(FAMILY_LIMIT);
    expect(familyDistance("#5b8a78", "tiles")).toBeGreaterThan(FAMILY_LIMIT);
    expect(familyDistance("#46494f", "tiles")).toBeGreaterThan(FAMILY_LIMIT);
    expect(familyDistance("#d9b48a", "brick")).toBeGreaterThan(FAMILY_LIMIT);
    expect(familyDistance("#7a3b2e", "metal")).toBeGreaterThan(FAMILY_LIMIT);
  });
});
