import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { OFF_GRAPH } from "./off-graph.ts";
import { describe, expect, it } from "vitest";
import { ALL_CHUNKS, DISTRICTS, chunksOf } from "../src/config.ts";
import { generate } from "../src/generate.ts";
import { parseOsmXml } from "../src/osm.ts";
import { worldToGeo } from "../src/project.ts";
import { LUBLIN_ANCHOR } from "../../../packages/core/src/world/city-geo.ts";

/** A tiny map: one building, one street with sidewalks, a café inside the building, on a slope. */
const tinyMap = () => {
  const node = (id: number, x: number, z: number, tags = "") => {
    const g = worldToGeo({ x, z });
    return ` <node id="${id}" lat="${g.lat}" lon="${g.lon}">${tags}</node>`;
  };
  return parseOsmXml(
    [
      "<osm>",
      node(1, 10, 10),
      node(2, 30, 10),
      node(3, 30, 25),
      node(4, 10, 25),
      node(5, 20, 20, '<tag k="amenity" v="cafe"/><tag k="name" v="Kawiarnia"/>'),
      node(6, 0, 0),
      node(7, 100, 0),
      ' <way id="100"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/><tag k="building" v="apartments"/><tag k="building:levels" v="3"/></way>',
      ' <way id="101"><nd ref="6"/><nd ref="7"/><tag k="highway" v="residential"/><tag k="name" v="Testowa"/></way>',
      "</osm>",
    ].join("\n"),
  );
};

const tinyChunk = [{ id: "test-0-0", district: OFF_GRAPH, rect: { minX: -50, minZ: -50, maxX: 150, maxZ: 150 } }];
const slope = (p: { x: number; z: number }) => 190 + p.x * 0.05;

describe("generator", () => {
  it("splits districts into chunks of 150-250 m", () => {
    for (const d of DISTRICTS) {
      for (const c of chunksOf(d)) {
        expect(c.rect.maxX - c.rect.minX).toBeGreaterThanOrEqual(150);
        expect(c.rect.maxX - c.rect.minX).toBeLessThanOrEqual(250);
        expect(c.rect.maxZ - c.rect.minZ).toBeGreaterThanOrEqual(150);
        expect(c.rect.maxZ - c.rect.minZ).toBeLessThanOrEqual(250);
      }
    }
    // 6 chunks of the Czechówka valley (ADR-0114 E5), 4 of Podwale (ADR-0114, 17.12), 6 of Niecała and 4 of Chopina (18.12).
    expect(ALL_CHUNKS).toHaveLength(43);
  });

  it("builds a chunk from a small map", () => {
    // Without the city's added areas (corrections.ts): T-245's round the Collegium lie in the tiny chunk.
    const { chunks, stats } = generate(tinyMap(), slope, tinyChunk, []);
    const c = chunks[0]!;
    expect(c.buildings).toHaveLength(1);
    const b = c.buildings[0]!;
    expect(b).toMatchObject({ id: "w100", x: 20, z: 17.5, levels: 3, use: "residential", shopfront: true, source: "levels" });
    // On a 5 % slope across 20 m the plinth is 1 m and the foot is at the low corner.
    expect(b.plinth).toBeCloseTo(1, 1);
    expect(b.y).toBeCloseTo(190 + 10 * 0.05 - LUBLIN_ANCHOR.altitude, 1);
    expect(b.height).toBeCloseTo(4 + 2 * 3.2 + b.plinth, 1);
    expect(c.ground.map((g) => g.surface).sort()).toEqual(["road", "sidewalk", "sidewalk"]);
    expect(c.streets).toEqual([expect.objectContaining({ name: "Testowa", kind: "residential" })]);
    expect(c.pois).toEqual([expect.objectContaining({ name: "Kawiarnia", kind: "food" })]);
    // A plane is followed exactly by the coarsest grid.
    expect(c.terrain.cell).toBe(10);
    expect(stats[0]!.terrainError.max).toBeLessThan(0.1);
  });

  it("cuts a gateway the map tags as a tunnel at street level, but not a network of tunnels under the streets (G-076)", () => {
    const node = (id: number, x: number, z: number) => {
      const g = worldToGeo({ x, z });
      return ` <node id="${id}" lat="${g.lat}" lon="${g.lon}"/>`;
    };
    const way = (id: number, refs: number[], tags: Record<string, string>) =>
      ` <way id="${id}">${refs.map((r) => `<nd ref="${r}"/>`).join("")}${Object.entries(tags).map(([k, v]) => `<tag k="${k}" v="${v}"/>`).join("")}</way>`;
    const tunnel = { highway: "footway", tunnel: "yes", layer: "-1" };
    const map = parseOsmXml(
      [
        "<osm>",
        ...[node(1, 10, 10), node(2, 30, 10), node(3, 30, 25), node(4, 10, 25)],
        // The gateway from facade to facade, a street on beyond both.
        ...[node(10, 20, 0), node(11, 20, 10), node(12, 20, 25), node(13, 20, 40)],
        // Two tunnels joined under ground, the first through the house.
        ...[node(20, 5, 17), node(21, 35, 17), node(22, 45, 17)],
        way(100, [1, 2, 3, 4, 1], { building: "apartments", "building:levels": "3" }),
        way(101, [10, 11], { highway: "service" }),
        way(102, [11, 12], { highway: "service", tunnel: "yes", layer: "-1" }),
        way(103, [12, 13], { highway: "service" }),
        way(104, [20, 21], tunnel),
        way(105, [21, 22], tunnel),
        "</osm>",
      ].join("\n"),
    );
    const c = generate(map, slope, tinyChunk).chunks[0]!;
    // One passage only, along the gateway: the tunnel across the house makes none.
    expect(c.passages).toEqual([expect.objectContaining({ building: "w100", from: { x: 20, z: 9.4 }, width: 3.2, height: 4 })]);
    // Paved under the house, as the streets on either side.
    expect(c.ground.filter((g) => g.surface === "road")).toHaveLength(3);
  });

  it("builds nothing of a building the map puts under ground (G-077)", () => {
    const map = tinyMap();
    const house = map.ways.get(100)!;
    const cellar = { ...map, ways: new Map([...map.ways, [100, { ...house, tags: { ...house.tags, location: "underground", layer: "-1" } }]]) };
    expect(generate(cellar, slope, tinyChunk).chunks[0]!.buildings).toEqual([]);
  });

  it("builds nothing of a building on floors under the ground only, but one reaching up from them (G-600)", () => {
    const map = tinyMap();
    const house = map.ways.get(100)!;
    const on = (tags: Record<string, string>) => generate({ ...map, ways: new Map([...map.ways, [100, { ...house, tags }]]) }, slope, tinyChunk).chunks[0]!.buildings;
    // VIVO's garage w173070505: `level=-2` with `layer=2`, the layer the mall's own, and no storeys.
    expect(on({ building: "yes", level: "-2", layer: "2" })).toEqual([]);
    expect(on({ building: "yes", level: "-2;-1" })).toEqual([]);
    expect(on({ building: "yes", level: "-1-0" })).toHaveLength(1);
    expect(on({ building: "yes", level: "0" })).toHaveLength(1);
    // Storeys over the street keep a building on `level=-1` standing (G-651).
    expect(on({ ...house.tags, level: "-1" })).toHaveLength(1);
  });

  it("makes a plain building around a theatre, library, court or town hall a public building at the same address (G-097)", () => {
    const withPoint = (point: Record<string, string>, building: Record<string, string> = {}) => {
      const map = tinyMap();
      const house = map.ways.get(100)!;
      const cafe = map.nodes.get(5)!;
      const ways = new Map([...map.ways, [100, { ...house, tags: { building: "yes", ...building } }]]);
      const nodes = new Map([...map.nodes, [5, { ...cafe, tags: point }]]);
      return generate({ ...map, nodes, ways }, slope, tinyChunk).chunks[0]!.buildings[0]!;
    };
    const at = { "addr:street": "Testowa", "addr:housenumber": "2" };
    expect(withPoint({ amenity: "theatre", name: "Teatr" })).toMatchObject({ use: "civic", name: "Teatr", levels: 4 });
    expect(withPoint({ amenity: "library", name: "Biblioteka", ...at }, at)).toMatchObject({ use: "civic", name: "Biblioteka" });
    expect(withPoint({ amenity: "courthouse", name: "Sąd" })).toMatchObject({ use: "civic", name: "Sąd" });
    expect(withPoint({ amenity: "townhall", name: "Urząd" })).toMatchObject({ use: "civic" });
    // A point a few metres off its own building (G-051), an office in a tenement, a block of flats: houses still.
    expect(withPoint({ amenity: "theatre", name: "Teatr", "addr:street": "Testowa", "addr:housenumber": "4" }, at).use).toBe("residential");
    expect(withPoint({ office: "government", name: "Biuro" }).use).toBe("residential");
    expect(withPoint({ amenity: "theatre", name: "Teatr" }, { building: "apartments" }).use).toBe("residential");
  });

  it("gives the same result twice", () => {
    const a = generate(tinyMap(), slope, tinyChunk);
    const b = generate(tinyMap(), slope, tinyChunk);
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
  });

  it("narrows a street of default width to its mapped sidewalks instead of laying asphalt over them (G-082)", () => {
    const node = (id: number, x: number, z: number) => {
      const g = worldToGeo({ x, z });
      return ` <node id="${id}" lat="${g.lat}" lon="${g.lon}"/>`;
    };
    const way = (id: number, a: number, b: number, tags: Record<string, string>) =>
      ` <way id="${id}"><nd ref="${a}"/><nd ref="${b}"/>${Object.entries(tags).map(([k, v]) => `<tag k="${k}" v="${v}"/>`).join("")}</way>`;
    // Podwale: sidewalks 2.4 m off the axis of a residential street the map gives no width.
    const map = (street: Record<string, string>) =>
      parseOsmXml(
        ["<osm>", node(1, 0, 0), node(2, 100, 0), node(3, 0, 2.4), node(4, 100, 2.4), node(5, 0, -2.4), node(6, 100, -2.4),
          way(10, 1, 2, { highway: "residential", ...street }),
          way(11, 3, 4, { highway: "footway", footway: "sidewalk" }),
          way(12, 5, 6, { highway: "footway", footway: "sidewalk" }),
          "</osm>"].join("\n"),
      );
    const area = (flat: readonly number[]) => {
      let a = 0;
      for (let i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2) a += flat[j]! * flat[i + 1]! - flat[i]! * flat[j + 1]!;
      return Math.abs(a) / 2;
    };
    const ground = (street: Record<string, string>) => generate(map(street), slope, tinyChunk).chunks[0]!.ground;
    const surface = (g: ReturnType<typeof ground>, s: string) => g.filter((x) => x.surface === s).reduce((n, x) => n + area(x.outline), 0);
    const fitted = ground({ oneway: "yes" });
    // The asphalt ends half a metre short of the sidewalks' axes: 3.8 m, not 6.5 m. The ground is a
    // partition and the asphalt wins at its edge (ADR-0078 step 3): each sidewalk (2.5 m wide about its
    // axis, 1.15 to 3.65 m off the street's) keeps what lies past the asphalt, from 1.9 m out, 1.75 m of it.
    expect(surface(fitted, "sidewalk")).toBeCloseTo(2 * 100 * 1.75, -1);
    expect(surface(fitted, "road")).toBeCloseTo(380, -1);
    // Two ways: no narrower than two 2.25 m lanes, still short of the sidewalks' middle (G-113): 1.4 m of each left.
    const twoWay = ground({});
    expect(surface(twoWay, "sidewalk")).toBeCloseTo(2 * 100 * 1.4, -1);
    expect(surface(twoWay, "road")).toBeCloseTo(450, -1);
    // A width from the map stays as it is, whatever it covers.
    expect(surface(ground({ width: "6" }), "road")).toBeCloseTo(600, -1);
    // Mapped lanes are fitted too (G-655), no narrower than 2.25 m each: two 4.5 m, three one way 6.75 m (6.8 as the outlines round it).
    expect(surface(ground({ lanes: "2" }), "sidewalk")).toBeCloseTo(2 * 100 * 1.4, -1);
    expect(surface(ground({ lanes: "2" }), "road")).toBeCloseTo(450, -1);
    expect(surface(ground({ lanes: "3", oneway: "yes" }), "road")).toBeCloseTo(680, -1);
  });

  it("keeps a street's default width where a sidewalk runs on it only by a junction (G-112)", () => {
    const node = (id: number, x: number, z: number) => {
      const g = worldToGeo({ x, z });
      return ` <node id="${id}" lat="${g.lat}" lon="${g.lon}"/>`;
    };
    // 100 m of street; its sidewalk 5 m off, turning in to 2.4 m over the last 20 m before a crossing.
    const map = parseOsmXml(
      ["<osm>", node(1, 0, 0), node(2, 100, 0), node(3, 0, 5), node(4, 80, 5), node(5, 80, 2.4), node(6, 100, 2.4),
        ' <way id="10"><nd ref="1"/><nd ref="2"/><tag k="highway" v="residential"/></way>',
        ' <way id="11"><nd ref="3"/><nd ref="4"/><nd ref="5"/><nd ref="6"/><tag k="highway" v="footway"/><tag k="footway" v="sidewalk"/></way>',
        "</osm>"].join("\n"),
    );
    const road = generate(map, slope, tinyChunk).chunks[0]!.ground.find((g) => g.surface === "road")!;
    const zs = road.outline.filter((_, i) => i % 2 === 1);
    expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(6.5, 1);
  });

  it("keeps a street's default width where its mapped sidewalks lie beyond it (G-082)", () => {
    const node = (id: number, x: number, z: number) => {
      const g = worldToGeo({ x, z });
      return ` <node id="${id}" lat="${g.lat}" lon="${g.lon}"/>`;
    };
    const map = parseOsmXml(
      ["<osm>", node(1, 0, 0), node(2, 100, 0), node(3, 0, 5), node(4, 100, 5),
        ' <way id="10"><nd ref="1"/><nd ref="2"/><tag k="highway" v="residential"/></way>',
        ' <way id="11"><nd ref="3"/><nd ref="4"/><tag k="highway" v="footway"/><tag k="footway" v="sidewalk"/></way>',
        "</osm>"].join("\n"),
    );
    const road = generate(map, slope, tinyChunk).chunks[0]!.ground.find((g) => g.surface === "road")!;
    const zs = road.outline.filter((_, i) => i % 2 === 1);
    expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(6.5, 1);
  });

  // ADR-0114 E4 cz. 3: a chunk's ground is the same whichever other chunks are built. A river whose
  // bed is mapped far from the chunk is drawn by its bed: built alone, the chunk read the water areas
  // near it only and laid the river's band, which the whole build does not.
  it("lays a river's band the same whichever chunks are built", () => {
    const node = (id: number, x: number, z: number) => {
      const g = worldToGeo({ x, z });
      return ` <node id="${id}" lat="${g.lat}" lon="${g.lon}"/>`;
    };
    const along = Array.from({ length: 22 }, (_, k) => node(10 + k, -100 + 100 * k, 50));
    const map = parseOsmXml(
      ["<osm>", ...along, node(1, 300, 0), node(2, 2100, 0), node(3, 2100, 100), node(4, 300, 100),
        ` <way id="20">${along.map((_, k) => `<nd ref="${10 + k}"/>`).join("")}<tag k="waterway" v="river"/></way>`,
        ' <way id="21"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/><tag k="natural" v="water"/></way>',
        "</osm>"].join("\n"),
    );
    const far = { id: "test-1-0", district: OFF_GRAPH, rect: { minX: 1000, minZ: -50, maxX: 1200, maxZ: 150 } };
    const alone = generate(map, slope, tinyChunk, []).chunks[0]!.ground;
    const whole = generate(map, slope, [...tinyChunk, far], []).chunks[0]!.ground;
    expect(alone).toEqual(whole);
    expect(alone.filter((g) => g.surface === "water")).toEqual([]);
  });

  // Determinism over the committed data: two runs in one process on the very same inputs, so a
  // module's state or an input the first run changed shows too. One chunk of the Old Town, in a
  // process out of the coverage (`generate-twice.ts`): the whole district twice under coverage took
  // 8.5 s locally and 19.3-20 s of the 20 s limit on CI (run 43955164086). The whole city, in a
  // fresh process and on another machine, byte for byte against the committed tables: CI's Map
  // tables job and `pnpm tables:check` (ADR-0083).
  it("generates the same tables from the committed raw data twice", () => {
    const env = { ...process.env };
    delete env.NODE_V8_COVERAGE;
    const out = execFileSync(process.execPath, [fileURLToPath(new URL("./generate-twice.ts", import.meta.url)), "stare-miasto-1-1"], { env, encoding: "utf8", maxBuffer: 1 << 26 });
    const [first, second] = JSON.parse(out) as [string, string];
    expect(first).toContain("stare-miasto-1-1");
    expect(second).toBe(first);
  });
});
