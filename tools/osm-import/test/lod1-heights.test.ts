import { describe, expect, it } from "vitest";
import { KRAKOWSKIE_CHUNKS, PODZAMCZE_CHUNKS, STARE_MIASTO_CHUNKS } from "../src/tile-tables.ts";
import { footprint } from "../../gugik/src/overlap.ts";
import { DISTRICTS } from "../src/config.ts";
import { extractFeatures } from "../src/features.ts";
import { generate } from "../src/generate.ts";
import { loadInputs } from "../src/load.ts";
import { HAND_HEIGHTS, LOD1_MAX_CHANGE, SITE_TAG, lod1CaughtSite, lod1Exempt, lod1Index, lod1Massing, lod1Match, worldRing } from "../src/lod1-heights.ts";

/** Heights from GUGiK LoD1 2024 where the map gives none (ADR-0077 step 3). */

const inputs = loadInputs();
const index = lod1Index(inputs.lod1);
const areas = extractFeatures(inputs.osm).areas;
const measured = (b: { x: number; z: number; outline: readonly number[] }) => lod1Match(index, worldRing(b))?.lod1.height;

describe("the eaves from LoD1 measuredHeight", () => {
  const house = { height: 13.2, plinth: 0, levels: 4, source: "default" as const };

  it("puts the middle of the roof at measuredHeight, storeys from the walls", () => {
    expect(lod1Massing(house, 7)).toEqual({ height: 7, levels: 2, plinth: 0 });
    expect(lod1Massing({ ...house, roof: 4 }, 17.5)).toEqual({ height: 15.5, levels: 5, plinth: 0 });
    // A shop floor of 4 m first.
    expect(lod1Massing({ ...house, shopfront: true }, 10.4)).toEqual({ height: 10.4, levels: 3, plinth: 0 });
  });

  it(`moves the map's storeys at most ${LOD1_MAX_CHANGE} m and keeps a storey over the plinth`, () => {
    expect(lod1Massing({ ...house, source: "levels" }, 30).height).toBe(23.2);
    expect(lod1Massing({ ...house, source: "levels" }, 1).height).toBe(3.2);
    expect(lod1Massing(house, 1).height).toBe(3.2);
    expect(lod1Massing({ ...house, plinth: 6 }, 7)).toEqual({ height: 9.2, levels: 1, plinth: 6 });
  });

  it("takes LoD1 whole over a default height: the district's guess bears no measure to cap it by (G-1560)", () => {
    expect(lod1Massing(house, 30)).toEqual({ height: 30, levels: 9, plinth: 0 });
    expect(lod1Massing({ ...house, roof: 4 }, 32)).toEqual({ height: 30, levels: 9, plinth: 0 });
  });

  it("keeps the map's storeys that fit from the foot, the plinth cut under them (G-629)", () => {
    // Kowalska 7 on the Old Town's scarp: LoD1 counts from the lowest ground, the plinth included;
    // four storeys seen from Kowalska, the rest of the 12.1 m plinth buried in the scarp.
    expect(lod1Massing({ height: 24.9, plinth: 12.1, levels: 4, source: "levels" }, 14.2)).toEqual({ height: 14.9, levels: 4, plinth: 2.1 });
    // A storey over the plinth would top LoD1: the house stands at LoD1, its storey from the foot.
    expect(lod1Massing({ height: 7.3, plinth: 4.1, levels: 1, source: "levels" }, 4)).toEqual({ height: 4, levels: 1, plinth: 0.8 });
    // Walls taller than the storeys keep their plinth.
    expect(lod1Massing({ height: 10, plinth: 1, levels: 2, source: "levels" }, 12)).toEqual({ height: 12, levels: 2, plinth: 1 });
  });

  it("keeps the map's building:levels unless a storey would come out under 2.6 m", () => {
    expect(lod1Massing({ ...house, source: "levels" }, 19).levels).toBe(4);
    expect(lod1Massing({ ...house, source: "levels" }, 8).levels).toBe(3);
  });
});

describe("what keeps its own height", () => {
  const plain = { id: "w1", use: "residential" as const };

  it("churches, towers, parts and buildings crowned by them; not historic buildings (G-632)", () => {
    expect(lod1Exempt(plain)).toBeUndefined();
    expect(lod1Exempt({ ...plain, use: "church" })).toBe("church");
    expect(lod1Exempt({ ...plain, use: "historic" })).toBeUndefined();
    expect(lod1Exempt({ ...plain, tower: true })).toBe("tower");
    expect(lod1Exempt({ ...plain, mappedTower: true })).toBe("tower");
    expect(lod1Exempt({ ...plain, soffit: 10 })).toBe("part");
    expect(lod1Exempt(plain, true)).toBe("parts");
    // Teatr Osterwy and Trybunał Koronny: landmarks of the list, a split piece by its whole's id.
    expect(lod1Exempt({ ...plain, id: "w67508958", use: "civic" })).toBe("landmark");
    expect(lod1Exempt({ ...plain, id: "w66264159/1", use: "civic" })).toBe("landmark");
  });

  it("heights, storeys and roofs set by a correction, and areas added by hand", () => {
    // Brama Krakowska's annex, `height` from the photograph (T-033).
    expect(HAND_HEIGHTS.has("w617597406")).toBe(true);
    expect(lod1Exempt({ ...plain, id: "w617597406" })).toBe("hand");
    expect(lod1Exempt({ ...plain, id: "T-245/lawn" })).toBe("added");
  });
});

describe("the import's heights", () => {
  /** A chunk of its own round a building the map's chunks leave out (centroid past the edge, G-556). */
  const around = (x: number, z: number) => [{ id: "test-0-0", district: DISTRICTS[0]!, rect: { minX: x - 30, minZ: z - 30, maxX: x + 30, maxZ: z + 30 } }];
  const built = (id: string, x: number, z: number, lod1?: typeof inputs.lod1) =>
    generate(inputs.osm, inputs.src, around(x, z), undefined, lod1).chunks[0]!.buildings.find((b) => b.id === id)!;

  it.each([
    // The curator's examples (G-601): Cicha 6 about 7 m, Cicha 8 about 17.5 m, XVI LO about 6 m too low.
    // Cicha 6 and 8 stood cut at the map's edge until Chopina's import brought the rest of their outlines.
    ["Cicha 6", "w55897094", -208, 135, false],
    ["Cicha 8", "w55897093", -203, 150, false],
    ["XVI LO, Bernardyńska 14", "w66330436", 464, -287, true],
  ])("%s: from the tags' guess to LoD1", (_, id, x, z, cut) => {
    const before = built(id, x, z);
    const after = built(id, x, z, inputs.lod1);
    // Cut at the map's edge (G-556): LoD1 holds the whole building, matched by the map's whole outline.
    const whole = areas.find((a) => a.id === id)!.ring;
    const share = footprint(worldRing(after)).area / footprint(whole).area;
    if (cut) expect(share).toBeLessThan(0.8);
    else expect(share).toBeGreaterThan(0.95);
    const m = lod1Match(index, whole)!.lod1.height;
    expect(Math.abs(before.height + (before.roof ?? 0) / 2 - m)).toBeGreaterThan(3);
    expect(after.source).toBe("lod1");
    expect(after.height + (after.roof ?? 0) / 2).toBeCloseTo(m, 0);
  });

  it("stands Czwartek 20 at its LoD1 30 m, the surface model's flat roof, not 10 m over the default (G-1560)", () => {
    const before = built("w73833778", 976.3, 777.6);
    const after = built("w73833778", 976.3, 777.6, inputs.lod1);
    const m = measured(after)!;
    expect(m).toBe(30);
    expect(m - before.height).toBeGreaterThan(LOD1_MAX_CHANGE);
    expect(after.source).toBe("lod1");
    expect(after.height + (after.roof ?? 0) / 2).toBeCloseTo(m, 0);
  });

  const tables = [...KRAKOWSKIE_CHUNKS, ...STARE_MIASTO_CHUNKS, ...PODZAMCZE_CHUNKS].flatMap((c) => c.buildings);
  const game = (id: string) => tables.find((b) => b.id === id)!;

  it.each([
    // Default heights 7 m and more off LoD1 in the GUGiK report.
    ["Kościuszki 3 / Peowiaków 8", "w69661079"],
    ["Żołnierzy Niepodległej 3", "w55897077"],
    ["3 Maja 12", "w55897061"],
    ["Cyrulicza 3", "w232362892"],
    ["a yard building off Krakowskie Przedmieście", "w67508896"],
    // A historic building without a tower (G-632).
    ["Pałac Zylbera", "w55897095"],
  ])("%s stands in the committed tables at its LoD1 height", (_, id) => {
    const b = game(id);
    // Żołnierzy Niepodległej 3 and 3 Maja 12 have their eaves and ridge from LoD2 (G-639): LoD1 lies between them.
    if (b.source === "lod2") {
      expect(measured(b)!).toBeGreaterThanOrEqual(b.height - 3);
      expect(measured(b)!).toBeLessThanOrEqual(b.height + b.roof! + 3);
      return;
    }
    expect(b.source).toBe("lod1");
    expect(b.height + (b.roof ?? 0) / 2).toBeCloseTo(measured(b)!, 0);
  });

  it("shows Kowalska 7's four storeys from the street on the scarp (G-629)", () => {
    const b = game("w66309807");
    // Its eaves from LoD2 at 11.1 m over the foot (G-639): four storeys of 2.6 m and more.
    expect(b.source).toBe("lod2");
    expect(b.levels).toBe(4);
    expect(b.height - b.plinth).toBeGreaterThanOrEqual(4 * 2.6 - 1e-9);
  });

  it("stands Trybunał Koronny no lower than the Rynek's tenements round it (G-631)", () => {
    const t = game("w66264159");
    const round = tables.filter((b) => b.id !== t.id && b.soffit === undefined && Math.hypot(b.x - t.x, b.z - t.z) < 45);
    expect(round.length).toBeGreaterThanOrEqual(5);
    const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
    expect(t.y + t.height).toBeGreaterThanOrEqual(median(round.map((b) => b.y + b.height)));
    expect(t.y + t.height + (t.roof ?? 0)).toBeGreaterThanOrEqual(median(round.map((b) => b.y + b.height + (b.roof ?? 0))));
    // Its eaves at LoD2's 16.4 m over the foot, the middle of its roof within 3 m of LoD1.
    expect(t.height).toBeCloseTo(16.4, 1);
    expect(Math.abs(t.height + (t.roof ?? 0) / 2 - measured(t)!)).toBeLessThan(3);
  });

  it("leaves Teatr Osterwy at its corrected height and a measured church as the tags have them", () => {
    const teatr = game("w67508958");
    expect(teatr.source).toBe("height");
    expect(teatr.height).toBeCloseTo(measured(teatr)!, 0);
    expect(game("w66264082").source).toBe("height");
  });
});

describe("a building site LoD1 caught being built (G-1587)", () => {
  const around = (x: number, z: number) => [{ id: "test-0-0", district: DISTRICTS[0]!, rect: { minX: x - 30, minZ: z - 30, maxX: x + 30, maxZ: z + 30 } }];
  const built = (id: string, x: number, z: number) => generate(inputs.osm, inputs.src, around(x, z), undefined, inputs.lod1).chunks[0]!.buildings.find((b) => b.id === id)!;

  it("is a site, as tagged or finished, whose storeys of the map do not fit under LoD1", () => {
    const site = { building: "construction", "building:levels": "4" };
    expect(lod1CaughtSite(site, 7)).toBe(true);
    expect(lod1CaughtSite({ building: "yes", "building:levels": "4", [SITE_TAG]: "construction" }, 7)).toBe(true);
    // Four storeys of 2.6 m fit under 10.4 m: LoD1 shows the site finished.
    expect(lod1CaughtSite(site, 10.4)).toBe(false);
    expect(lod1CaughtSite({ building: "construction" }, 7)).toBe(false);
    expect(lod1CaughtSite({ building: "yes", "building:levels": "4" }, 7)).toBe(false);
  });

  it("Niecała w1248893204 keeps its four storeys, its top between the surface model's two steps (T-425); Niecała 20a takes LoD1", () => {
    expect(areas.find((a) => a.id === "w1248893204")?.tags.building).toBe("construction");
    const b = built("w1248893204", -152, 653);
    expect(b.source).toBe("levels");
    expect(b.levels).toBe(4);
    // The surface model's southern step at y -2.5, the northern one at y 5.5-6.4; LoD1 had it at y -9.0.
    expect(b.y + b.height + (b.roof ?? 0)).toBeGreaterThanOrEqual(-2.5);
    expect(b.y + b.height + (b.roof ?? 0)).toBeLessThanOrEqual(6.4);
    const done = built("w1017331331", 6, 716);
    expect(done.source).toBe("lod1");
    expect(done.height + (done.roof ?? 0) / 2).toBeCloseTo(measured(done)!, 0);
  });
});
