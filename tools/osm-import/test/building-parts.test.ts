import { describe, expect, it } from "vitest";
import { STOREY } from "../src/building-tags.ts";
import { ALL_CHUNKS } from "../src/config.ts";
import { TAG_CORRECTIONS } from "../src/corrections.ts";
import { generate } from "../src/generate.ts";
import { type Pt, inRect, pointInRing } from "../src/geometry.ts";
import { loadInputs } from "../src/load.ts";
import { type BuildingOut } from "../src/model.ts";
import { filterOsm, parseOsmXml } from "../src/osm.ts";
import { worldToGeo } from "../src/project.ts";
import { generatedCity } from "./city.ts";

/**
 * Landmarks mapped with `building:part` (Simple 3D Buildings, G-049): their towers, helmets and
 * naves come from the parts, not from the one outline round them.
 */

const ring = (b: BuildingOut): Pt[] => {
  const pts: Pt[] = [];
  for (let i = 0; i + 1 < b.outline.length; i += 2) pts.push({ x: b.outline[i]! + b.x, z: b.outline[i + 1]! + b.z });
  return pts;
};

/** Highest point (world y, roofs included) of the buildings standing over (x, z). */
const peakAt = (all: readonly BuildingOut[], p: Pt): number => Math.max(...all.filter((b) => pointInRing(p, ring(b))).map((b) => b.y + b.height + (b.roof ?? 0)));

describe("building parts (G-049)", () => {
  const inputs = loadInputs();
  const at = (p: Pt) => ALL_CHUNKS.filter((c) => inRect(p, c.rect));
  const specs = [...new Set([...at({ x: 586.4, z: -147.3 }), ...at({ x: 472.6, z: -91.2 }), ...at({ x: 634.2, z: -183.8 }), ...at({ x: 416.1, z: -69.6 }), ...at({ x: 731.1, z: -55.5 })])];
  const all = generate(inputs.osm, inputs.src, specs).chunks.flatMap((c) => c.buildings);
  const byId = (id: string) => all.find((b) => b.id === id);

  it("raises Wieża Trynitarska to its spire at y 58.6 where LoD2 and NMPT have it (T-353)", () => {
    const tower = byId("w66286371")!;
    // OSM's octagonal body to 50 m and its 10 m green top give way to the recipe's spire over LoD2's eaves.
    for (const id of ["w617763431", "w618268118", "w617763432"]) expect(byId(id), id).toBeUndefined();
    expect(tower.y + tower.height + tower.roof!).toBeCloseTo(58.6, 1);
    expect(tower.roofShape).toBe("pyramidal");
    // 4.9 m west of OSM's outline: its middle on LoD2's and NMPT's (x 586.3-586.4), Gruella's passage on its axis.
    expect(tower.x).toBeCloseTo(586.4, 1);
    expect(peakAt(all, { x: 586.4, z: -147.3 }) - tower.y).toBeGreaterThanOrEqual(58);
  });

  it("gives Brama Krakowska a two-storey annex, the tower and the octagon with its helmet on top", () => {
    const gate = byId("r7224409")!;
    expect(gate.levels).toBeLessThanOrEqual(2);
    // The annex's part, not the five storeys of the whole gate: 10 m by the correction of T-033.
    expect(gate.height).toBeCloseTo(10, 6);
    expect(gate.source).toBe("height");
    const tower = byId("w617597407");
    expect(tower!.soffit).toBeCloseTo(gate.height, 6);
    const octagon = byId("w617878341");
    expect(tower).toBeDefined();
    expect(octagon).toBeDefined();
    // The octagon (6 storeys, an onion helmet) stands on the tower (5 storeys), not inside it.
    expect(octagon!.soffit).toBeCloseTo(tower!.height, 1);
    expect(octagon!.height + octagon!.roof!).toBeGreaterThan(tower!.height + (tower!.roof ?? 0) + 2 * STOREY);
    expect(peakAt(all, { x: 477.7, z: -89.2 }) - gate.y - gate.plinth).toBeGreaterThan(6 * STOREY);
  });

  it("gives the Archikatedra its higher nave and the turrets of its facade, the Town Hall its tower, the Dominicans their chapels", () => {
    const cathedral = byId("w66286341")!;
    const nave = byId("w617763433");
    // From NMPT (T-349, `corrections-katedra.ts`): the nave's eaves at y 25, the turrets' cornices at 33.5 with helmets to 43.
    expect(cathedral.y + nave!.height).toBeCloseTo(25, 1);
    expect(cathedral.y + nave!.height + nave!.roof!).toBeCloseTo(31.5, 1);
    for (const turret of ["w617763434", "w617763435"]) expect(cathedral.y + byId(turret)!.height + byId(turret)!.roof!).toBeCloseTo(43, 1);
    expect(peakAt(all, { x: 415.0, z: -79.3 }) - byId("w66264120")!.y).toBeGreaterThan(8 * STOREY);
    for (const chapel of ["w617763428", "w617763429"]) expect(byId(chapel)?.levels).toBe(6);
  });

  it("builds the Town Hall's 4.5 storeys as mapped, not rounded up (G-116), and its tower to GUGiK's heights (T-067)", () => {
    const townHall = byId("w66264120")!;
    expect(townHall.height - townHall.plinth).toBeCloseTo(4.5 * STOREY, 1);
    expect(townHall.levels).toBe(4);
    // The tower's `building:levels=7.5` gave 24 m walls; NMPT and LoD2 set its body to 30.5 m and its spire to 38 m.
    const tower = byId("w619138854")!;
    expect(tower.source).toBe("height");
    expect(tower.height - tower.plinth).toBeCloseTo(37 - 7.5, 1);
    expect(tower.roof).toBe(7.5);
    expect(tower.levels).toBe(7);
  });

  it("starts every part on what stands under it, never under the ground", () => {
    const parts = all.filter((b) => b.soffit !== undefined);
    expect(parts.length).toBeGreaterThanOrEqual(10);
    for (const p of parts) expect(p.soffit!).toBeGreaterThan(p.plinth);
    for (const p of parts) expect(p.height - p.soffit!).toBeGreaterThanOrEqual(1);
  });

  it("leaves the museum in Brama Krakowska off Jezuicka 3, whose outline its point falls in (G-051)", () => {
    // n993790419 (Plac Łokietka 3) lies 6 m off the gate (Bramowa 1), inside Jezuicka 3.
    expect(byId("w66286384")?.name).toBeUndefined();
    expect(byId("r7224409")?.name).toBe("Brama Krakowska");
  });
});

describe("the extract keeps building parts", () => {
  const node = (id: number, x: number, z: number) => {
    const g = worldToGeo({ x, z });
    return ` <node id="${id}" lat="${g.lat}" lon="${g.lon}"/>`;
  };
  it("keeps a way tagged building:part and its nodes", () => {
    const xml = [
      "<osm>",
      node(1, 0, 0),
      node(2, 10, 0),
      node(3, 10, 10),
      node(4, 0, 10),
      ' <way id="7"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/><tag k="building:part" v="yes"/><tag k="height" v="60"/><tag k="min_height" v="55"/></way>',
      "</osm>",
    ].join("\n");
    const d = filterOsm(parseOsmXml(xml));
    expect(d.ways.get(7)?.tags).toMatchObject({ "building:part": "yes", min_height: "55" });
    expect(d.nodes.size).toBe(4);
  });
});

describe("roof shapes of the landmarks' parts (ADR-0064, G-056)", () => {
  const inputs = loadInputs();
  const at = (p: Pt) => ALL_CHUNKS.filter((c) => inRect(p, c.rect));
  const specs = [...new Set([...at({ x: 472.6, z: -91.2 }), ...at({ x: 634.2, z: -183.8 }), ...at({ x: 731.1, z: -55.5 })])];
  const all = generate(inputs.osm, inputs.src, specs).chunks.flatMap((c) => c.buildings);
  const byId = (id: string) => all.find((b) => b.id === id);

  it("gives the octagon of Brama Krakowska and the Archikatedra's turrets their onions, the chapels their domes, the naves their gables", () => {
    expect(byId("w617878341")?.roofShape).toBe("onion");
    for (const id of ["w617763428", "w617763429"]) expect(byId(id)?.roofShape, id).toBe("dome");
    // The Archikatedra's turrets: copper onions with a lantern on the photograph (T-349), OSM's `dome` corrected.
    for (const id of ["w617763434", "w617763435"]) expect(byId(id)?.roofShape, id).toBe("onion");
    expect(byId("w617763433")?.roofShape).toBe("gabled");
    expect(byId("w618270604")).toMatchObject({ roofShape: "gabled", roofAcross: true });
  });

  it("keeps the shape off buildings without the tag", () => {
    // The map's tag or a correction's (Wieża Trynitarska's spire, T-353).
    const corrected = new Set(TAG_CORRECTIONS.filter((c) => c.tags["roof:shape"]).map((c) => c.id));
    const untagged = all.filter((b) => b.id.startsWith("w") && !corrected.has(b.id) && !inputs.osm.ways.get(Number(b.id.slice(1)))?.tags?.["roof:shape"]);
    expect(untagged.length).toBeGreaterThan(20);
    for (const b of untagged) expect(b.roofShape, b.id).toBeUndefined();
  });
});

describe("a part on no outline (G-061)", () => {
  it("builds the Bona pavilion, mapped only as building:part, as a building of its own", () => {
    // From the whole city of the cache (`city.ts`, made once before the tests), not its chunk made
    // again here: the pavilion is the same in both (30.11), and the chunk took 16 s on a slow runner.
    const all = generatedCity().chunks.flatMap((c) => c.buildings);
    const bona = all.find((b) => b.id === "w1236054202");
    expect(bona).toBeDefined();
    expect(bona!.soffit).toBeUndefined();
    expect(pointInRing({ x: 708.4, z: 166.8 }, ring(bona!))).toBe(true);
    // A one-storey glass pavilion of a restaurant, not a block of flats taller than its neighbour (T-020).
    expect(bona!.levels).toBe(1);
    expect(bona!.height - bona!.plinth).toBeLessThan(6);
    expect(bona!.use).toBe("commercial");
  });
});

describe("a tower mapped without building (G-098)", () => {
  const inputs = loadInputs();
  const specs = [...new Set([{ x: 161.2, z: -228.4 }, { x: 83.5, z: 99.3 }, { x: 57.9, z: 74.3 }].flatMap((p) => ALL_CHUNKS.filter((c) => inRect(p, c.rect))))];
  const all = generate(inputs.osm, inputs.src, specs).chunks.flatMap((c) => c.buildings);
  const byId = (id: string) => all.find((b) => b.id === id);

  it("raises the Brigittines' bell tower out of its church to the helmet's y 32.4 of the surface model", () => {
    const tower = byId("w1090997970");
    expect(tower).toBeDefined();
    expect(tower!.soffit).toBeDefined();
    expect(tower!.source).toBe("height");
    expect(Math.abs(tower!.y + tower!.height + (tower!.roof ?? 0) - 32.4)).toBeLessThanOrEqual(0.5);
    expect(peakAt(all, { x: 161.2, z: -228.4 })).toBeGreaterThan(32);
    const church = byId("w66264082")!;
    expect(church.mappedTower).toBe(true);
    expect(pointInRing({ x: 161.2, z: -228.4 }, ring(church))).toBe(true);
  });

  it("raises the Lubomirski Palace's towers out of its roof to their flat tops at y 17.9 of the surface model (G-249)", () => {
    const palace = byId("w67508859")!;
    const roofTop = palace.y + palace.height + (palace.roof ?? 0);
    for (const [id, at] of [["w1002739983", { x: 83.5, z: 99.3 }], ["w1002739984", { x: 40.3, z: 102.7 }]] as const) {
      const tower = byId(id);
      expect(tower, id).toBeDefined();
      expect(tower!.soffit, id).toBeDefined();
      expect(tower!.roof ?? 0, id).toBe(0);
      expect(Math.abs(tower!.y + tower!.height - 17.9), id).toBeLessThanOrEqual(1);
      expect(peakAt(all, at) - roofTop, id).toBeGreaterThan(3);
    }
    // NMPT: the roof's median y 11.9 over the outline, eaves at y 11, the inner roof at y 13.1.
    expect(Math.abs(roofTop - 11.9)).toBeLessThanOrEqual(1.5);
    expect(Math.abs(palace.y + palace.height - 11)).toBeLessThanOrEqual(0.5);
  });

  it("keeps the palace's annex w232805924 at its flat roof at y 4.6 of the surface model, under the palace's eaves (G-251)", () => {
    const annex = byId("w232805924")!;
    const palace = byId("w67508859")!;
    const top = annex.y + annex.height + (annex.roof ?? 0);
    // NMPT GUGiK 0.5 m: the flat roof at y 4.6 off the palace's wall (the outline's p50 5.1 takes the wall in).
    expect(Math.abs(top - 4.6)).toBeLessThanOrEqual(1);
    expect(palace.y + palace.height - top).toBeGreaterThanOrEqual(4);
    expect(annex.levels).toBeLessThanOrEqual(2);
  });
});
