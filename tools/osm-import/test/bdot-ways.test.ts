import { describe, expect, it } from "vitest";
import { type Line } from "../src/features.ts";
import { offsetLine } from "../src/geometry.ts";
import { bdotWays } from "../src/streets/bdot-ways.ts";

/** ADR-0104 pkt 4: BDOT10k measures the streets in the districts on the street graph, after the map's own width. */

// Along Bajkowskiego's carriageway in BDOT10k (6 m), in Krakowskie Przedmieście.
const along = [{ x: 385, z: -17 }, { x: 433, z: -16.2 }];
const street = (id: string, tags: Record<string, string>): Line => ({ id, osmId: 1, tags: { highway: "residential", ...tags }, line: along });

describe("the ways BDOT10k measures (ADR-0104 pkt 4)", () => {
  it("takes BDOT10k's width for a street the map gives none, not for one it gives a width (OSM first)", () => {
    const ways = bdotWays([street("plain", {}), street("mapped", { width: "3.5" }), street("lane", { "width:carriageway": "4" })], new Set(["krakowskie"]));
    expect([...ways.keys()]).toEqual(["plain"]);
    expect(ways.get("plain")!.width).toBe(6);
  });

  it("reads the map's own width as mapped, not a correction's: the orthophoto's measure is no map width (Narutowicza)", () => {
    const corrected = street("narutowicza", { "width:carriageway": "9.2" });
    expect([...bdotWays([corrected], new Set(["krakowskie"]), new Map([["narutowicza", { highway: "residential" }]])).keys()]).toEqual(["narutowicza"]);
  });

  it("measures no street the game closes to cars: the deptak keeps its setts out to its bays' kerb (T-324)", () => {
    expect(bdotWays([{ ...street("w216497220", {}), id: "w216497220" }], new Set(["krakowskie"])).size).toBe(0);
  });

  it("measures Lubartowska by its kerbs checked against OSM's bollard lines, not by BDOT10k's 9 m (T-360)", () => {
    const lubartowska = { ...street("w40050981", {}), line: [{ x: 441.6, z: -30 }, { x: 441.8, z: -75 }] };
    expect(bdotWays([lubartowska], new Set(["krakowskie"])).get("w40050981")).toEqual({ width: 7.9, offset: 0.25 });
    expect(bdotWays([{ ...lubartowska, id: "other" }], new Set(["krakowskie"])).get("other")?.width).toBe(9);
  });

  it("measures Aleja Unii Lubelskiej in Podwale by its kerbs on the orthophoto, not by BDOT10k's 10.4 m (G-1514, T-407)", () => {
    const aleja = { ...street("w227651579", { highway: "secondary" }), line: [{ x: 1033.6, z: -19.8 }, { x: 1041.4, z: 32.9 }] };
    expect(bdotWays([aleja], new Set(["podwale"])).get("w227651579")).toEqual({ width: 16, offset: -0.25 });
    expect(bdotWays([{ ...aleja, id: "other" }], new Set(["podwale"])).get("other")?.width).toBe(10.4);
  });

  it("measures no bridge: its deck keeps its own width and the sidewalks mapped on it (Mełgiewska, ADR-0104 E4)", () => {
    expect([...bdotWays([street("deck", { bridge: "yes" }), street("plain", {})], new Set(["krakowskie"])).keys()]).toEqual(["plain"]);
  });

  // Bajkowskiego's BDOT10k carriageway: 6 m, its line 0.2 m right of the way's, so its kerbs 2.8 m left and 3.2 m right.
  const walk = (id: string, off: number, tags: Record<string, string> = { footway: "sidewalk" }): Line => ({ id, osmId: 2, tags: { highway: "footway", ...tags }, line: offsetLine(along, off) });
  const measured = (lines: readonly Line[]) => bdotWays(lines, new Set(["krakowskie"])).get("plain")!;

  it("ends BDOT10k's carriageway short of a sidewalk mapped along it whose axis lies on its asphalt by up to 1 m (G-1350)", () => {
    // The sidewalk's axis 2.5 m left of the way, 0.3 m inside BDOT10k's left kerb: the kerb 0.5 m short of it, the right one stays.
    const fit = measured([street("plain", {}), walk("sidewalk", 2.5)]);
    expect(fit.width).toBeCloseTo(5.2, 6);
    expect(fit.offset).toBeCloseTo(-0.6, 6);
    expect(fit.width / 2 + fit.offset).toBeCloseTo(2, 6);
    expect(fit.width / 2 - fit.offset).toBeCloseTo(3.2, 6);
  });

  it("keeps BDOT10k's carriageway by a sidewalk past its kerb, one deeper in than 1 m (a conflict for review) and a plain footway on a side not `separate`", () => {
    const bdot = { width: 6, offset: -0.2 };
    expect(measured([street("plain", {}), walk("past", 3)])).toEqual(bdot);
    // One-way, so 4.2 m would be wide enough: 1.3 m in, the sources disagree.
    expect(measured([street("plain", { oneway: "yes" }), walk("deep", 1.5)])).toEqual(bdot);
    expect(measured([street("plain", {}), walk("path", 2.5, {})])).toEqual(bdot);
    // The street says its left sidewalk is mapped on its own: the plain footway there is it (G-655).
    expect(measured([street("plain", { "sidewalk:left": "separate" }), walk("path", 2.5, {})]).width).toBeCloseTo(5.2, 6);
    // Along a quarter of the street: a sidewalk turning in to a junction says nothing of the rest of it (T-062).
    expect(measured([street("plain", {}), { ...walk("short", 2.5), line: offsetLine([along[0]!, { x: 397, z: -16.8 }], 2.5) }])).toEqual(bdot);
    // Both kerbs short of their sidewalks would leave 3.4 m of a two-way street, under `MIN_FITTED`: the measure stays.
    expect(measured([street("plain", {}), walk("left", 2), walk("right", -2.4)])).toEqual(bdot);
  });

  it("keeps BDOT10k's carriageway where the kerb short of a sidewalk leaves its mapped lanes under 2.25 m each, as a fitted street's (Radziwiłłowska, G-1350)", () => {
    // 5.2 m for three lanes: 1.73 m each, under the 6.75 m they keep.
    expect(measured([street("plain", { lanes: "3" }), walk("sidewalk", 2.5)])).toEqual({ width: 6, offset: -0.2 });
    // Two lanes keep 4.5 m: 5.2 m holds them.
    expect(measured([street("plain", { lanes: "2" }), walk("sidewalk", 2.5)]).width).toBeCloseTo(5.2, 6);
  });

  it("measures none while the street graph is off", () => {
    expect(bdotWays([street("plain", {})], new Set()).size).toBe(0);
  });
});
