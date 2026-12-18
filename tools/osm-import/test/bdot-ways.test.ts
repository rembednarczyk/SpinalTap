import { describe, expect, it } from "vitest";
import { type Line } from "../src/features.ts";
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

  it("measures none while the street graph is off", () => {
    expect(bdotWays([street("plain", {})], new Set()).size).toBe(0);
  });
});
