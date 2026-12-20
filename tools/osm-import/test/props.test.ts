import { describe, expect, it } from "vitest";
import { terrainHeightAt } from "../../../packages/core/src/world/city-geo.ts";
import { CZECHOWKA_CHUNKS, KRAKOWSKIE_CHUNKS, NABRZEZE_CHUNKS, NIECALA_CHUNKS, PODWALE_CHUNKS, PODZAMCZE_CHUNKS, STARE_MIASTO_CHUNKS, CHOPINA_CHUNKS, NARUTOWICZA_CHUNKS } from "../src/tile-tables.ts";
import { GATE_PASSAGES } from "../../../packages/sim/src/content/lublin/gate-passages.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { type PropsPlan, generateProps } from "../src/props-gen.ts";
import { SHAPES, knownKind, propOf, withShape } from "../src/props-kinds.ts";
import { evenStations, offRoad, offWall, scatter, sideOffset, stations } from "../src/props-place.ts";
import { Site } from "../src/props-site.ts";
import { PropSolidIndex, clearSpot } from "../src/props-solid.ts";
import { cityProps } from "./city.ts";
import { loadPropsPlan } from "../src/props-osm.ts";
import { TRAFFIC_ROUTES, projectOn } from "../../../packages/sim/src/content/traffic.ts";
import { LUBLIN_STREET_PROPS } from "../../../packages/sim/src/content/lublin/index.ts";

const CHUNKS = [...KRAKOWSKIE_CHUNKS, ...STARE_MIASTO_CHUNKS, ...PODZAMCZE_CHUNKS, ...NABRZEZE_CHUNKS, ...CZECHOWKA_CHUNKS, ...PODWALE_CHUNKS, ...NIECALA_CHUNKS, ...CHOPINA_CHUNKS, ...NARUTOWICZA_CHUNKS];
/** The plan as `pnpm osm:props` places it: with the OSM extract's furniture it lacks (G-099). */
const PLAN = loadPropsPlan();

/** A 100 x 60 m chunk: an east-west road 8 m wide on z = 30, sidewalks 4 m on both sides, a row of houses north of it. */
const street = (): LublinChunkData => ({
  id: "test-0-0",
  district: "kanal",
  bounds: { minX: 0, maxX: 100, minZ: 0, maxZ: 60 },
  terrain: { originX: 0, originZ: 0, cell: 50, cols: 3, rows: 2, heights: [0, 1, 2, 0, 1, 2] },
  buildings: [{ id: "w1", x: 50, z: 45, y: 0, outline: [-50, -7, 50, -7, 50, 7, -50, 7], parts: [], height: 12, plinth: 0, levels: 3, use: "residential", look: 1, source: "default" }],
  ground: [
    { surface: "sidewalk", outline: [0, 22, 100, 22, 100, 38, 0, 38] },
    { surface: "road", outline: [0, 26, 100, 26, 100, 34, 0, 34] },
  ],
  streets: [{ name: "Testowa", kind: "residential", line: [0, 30, 100, 30] }],
  markings: [],
  pois: [],
});

/** The car routes at the street's level (Alchemia's ramps run their own way under T0's square). */
const carRoutes = TRAFFIC_ROUTES.filter((r) => r.use !== "deliveries" && !r.ownWay);
/** How near a car lane's axis a piece stands in it: half a car's width (0.9 m) and a lamp's post. */
const LANE_CLEAR = 1.1;
const inCarLane = (p: { readonly x: number; readonly z: number }): boolean => carRoutes.some((r) => projectOn(r.points, p.x, p.z).d < LANE_CLEAR);

/**
 * The pieces standing on a carriageway. A road lamp in front of a car park's cars, on its asphalt
 * strip with no kerb (T-172), is not where they drive, unless a car lane runs over it (G-388:
 * `byLot` takes 44 of the 62 lots, so the strip alone would excuse a lamp in the lane by any of them).
 */
const onCarRoad = <T extends { readonly prop: string; readonly x: number; readonly z: number }>(city: Site, items: readonly T[]): T[] =>
  items.filter((i) => city.surfaceAt(i) === "road" && !(i.prop === "lamp-road" && city.byLot(i, 2) && !inCarLane(i)));

describe("street furniture generator (ADR-0047)", () => {
  it("knows every kind of the plan: drawn, mapped to the nearest prop, or left out with a reason", () => {
    for (const item of PLAN.items) expect(knownKind(item.kind), item.kind).toBe(true);
    expect(propOf("trolley-wire")).toBe("trolley-pole");
    expect(propOf("crossing")).toBeNull();
  });

  it("is deterministic and places nothing outside its chunk, every piece on the chunk's terrain or a lamp on a bridge's deck", () => {
    const a = generateProps(PLAN, CHUNKS);
    const site = new Site(CHUNKS);
    const b = generateProps(PLAN, CHUNKS);
    expect([...a.byChunk.entries()]).toEqual([...b.byChunk.entries()]);
    let total = 0;
    for (const c of CHUNKS) {
      for (const i of a.byChunk.get(c.id) ?? []) {
        total++;
        // The chunk its stored point lies in, to the bit, by the import's half-open `Site.chunkAt` (the convention of the import, not of the game).
        expect(site.chunkAt(i)?.id, `${i.prop} at ${i.x}, ${i.z} in ${c.id}`).toBe(c.id);
        // A lamp of the plan over a bridge's span stands on its deck, its basket with it (G-503).
        const deck = i.prop.startsWith("lamp-") || i.prop === "hanging-basket" ? site.deckHeightAt(i) : null;
        expect(Math.min(Math.abs(i.y - terrainHeightAt(c.terrain, i.x, i.z)), Math.abs(i.y - (deck ?? Infinity))), `${i.prop} at ${i.x}, ${i.z}`).toBeLessThan(0.2);
        // A bollard's chains take 25 bits (G-032), the rest's variant 16.
        expect(Number.isInteger(i.variant) && i.variant >= 0 && i.variant <= (i.prop === "bollard" ? 0x1ffffff : 0xffff)).toBe(true);
      }
    }
    expect(total).toBeGreaterThan(3000);
    expect(a.stats.perKind["lamp-pastoral"]).toBeGreaterThan(50);
    expect(a.stats.perKind["lamp-wall-lantern"]).toBeGreaterThan(100);
  });

  it("keeps every piece of the committed tiles, the doors, decals and figures with them, in the chunk its stored point lies in", () => {
    // `pnpm osm:props` adds the kerbs' rows, the doors, the decals and the still crowd after the plan;
    // `pnpm tables:check` holds the tiles to what it writes. Chosen before the point was rounded, a
    // kerb post just short of z = -20 stayed krakowskie-2-0's though it is stored at -20, on krakowskie-2-1.
    const site = new Site(CHUNKS);
    const off: string[] = [];
    const kinds = new Map<string, number>();
    for (const [id, items] of Object.entries(LUBLIN_STREET_PROPS)) {
      for (const i of items) {
        kinds.set(i.prop, (kinds.get(i.prop) ?? 0) + 1);
        if (site.chunkAt(i)?.id !== id) off.push(`${i.prop} at ${i.x}, ${i.z} in ${id}, lies in ${site.chunkAt(i)?.id ?? "no chunk"}`);
      }
    }
    expect(off).toEqual([]);
    for (const prop of ["door", "figure", "sticker", "graffiti", "drain-grate", "bollard"]) expect(kinds.get(prop) ?? 0, prop).toBeGreaterThan(50);
  });

  it("stands lamps on the pavement beside the road on both sides, their arms towards it, and lanterns on the facades", () => {
    const plan: PropsPlan = {
      items: [
        { id: "lamps", kind: "lamp-pastoral", lines: [[0, 30, 100, 30]], spacing: 25, note: "stawiać po obu stronach" },
        { id: "wall", kind: "lamp-wall-lantern", lines: [[0, 30, 100, 30]], spacing: 20 },
      ],
    };
    const items = generateProps(plan, [street()]).byChunk.get("test-0-0")!;
    const lamps = items.filter((i) => i.prop === "lamp-pastoral");
    // Four stations a side, the far row half a spacing on; its last one sits on the chunk's east edge and belongs to the next chunk.
    expect(lamps).toHaveLength(7);
    for (const l of lamps) {
      const d = Math.abs(l.z - 30);
      expect(d).toBeGreaterThan(4);
      expect(d).toBeLessThan(6);
      // Facing the axis: north of it faces south (yaw ±π), south of it faces north (yaw 0).
      expect(Math.abs(Math.cos(l.yaw) - (l.z > 30 ? -1 : 1))).toBeLessThan(1e-4);
    }
    const lanterns = items.filter((i) => i.prop === "lamp-wall-lantern");
    expect(lanterns).toHaveLength(5);
    for (const l of lanterns) expect(l.z).toBeCloseTo(37.7, 1);
  });

  it("hangs no wall lantern in a gate's passage or in its mouth, on the facades beside it as before (G-173)", () => {
    // A gate house over the street, x 40..52, with the street's passage through it (Brama Grodzka, Ku Farze).
    const gate = { ...street().buildings[0]!, id: "w2", x: 46, z: 30, outline: [-6, -8, 6, -8, 6, 8, -6, 8] };
    const passage = { building: "w2", from: { x: 38.5, z: 30 }, to: { x: 53.5, z: 30 }, width: 3.4, height: 4, rise: 1.1 };
    const plan: PropsPlan = { items: [{ id: "wall", kind: "lamp-wall-lantern", lines: [[0, 30, 100, 30]], spacing: 5 }] };
    // Brama Krakowska's passage is the game's own, not the chunk's: the gate's solid alone keeps the lanterns out.
    for (const passages of [[passage], undefined]) {
      const chunk: LublinChunkData = { ...street(), buildings: [...street().buildings, gate], ...(passages ? { passages } : {}) };
      const site = new Site([chunk]);
      const lanterns = generateProps(plan, [chunk]).byChunk.get("test-0-0")!.filter((i) => i.prop === "lamp-wall-lantern");
      expect(lanterns.filter((l) => site.surfaceAt(l) === "building" || (passages && l.x > 36.5 && l.x < 55.5 && Math.abs(l.z - 30) < 2))).toEqual([]);
      // The houses' facade either side of the gate keeps its lanterns.
      expect(lanterns.filter((l) => Math.abs(l.z - 37.7) < 0.1 && (l.x < 38 || l.x > 54)).length).toBeGreaterThanOrEqual(7);
    }
  });

  it("hangs no wall lantern under a gate the game cuts by hand, with no passage in its chunk, and keeps the next house's past its front (G-183)", () => {
    // Brama Krakowska's own axis and a street along it, a row of houses beside it, the gate's house
    // over it from 6.45 to 26.55 m along (as the map's), open south of the axis between its two
    // blocks, and a house 1.7 m off the axis from 1 m past the gate's east front on.
    const { building, from, to } = GATE_PASSAGES[0]!;
    const len = Math.hypot(to.x - from.x, to.z - from.z);
    const [ux, uz] = [(to.x - from.x) / len, (to.z - from.z) / len];
    const at = (u: number, v: number) => [from.x + ux * u - uz * v, from.z + uz * u + ux * v] as const;
    const house = (id: string, uv: readonly (readonly [number, number])[]) => {
      const [x, z] = at(uv.reduce((m, [u]) => m + u, 0) / uv.length, uv.reduce((m, [, v]) => m + v, 0) / uv.length);
      return { ...street().buildings[0]!, id, x, z, outline: uv.flatMap(([u, v]) => at(u, v)).map((c, k) => c - (k % 2 === 0 ? x : z)) };
    };
    const box = (u0: number, u1: number, v0: number, v1: number) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] as const;
    const gate = house(building, [[6.45, -8], [12, -8], [12, 1.7], [20, 1.7], [20, -8], [26.55, -8], [26.55, 8], [6.45, 8]]);
    const chunk: LublinChunkData = {
      ...street(),
      bounds: { minX: 400, maxX: 550, minZ: -160, maxZ: -20 },
      terrain: { originX: 400, originZ: -160, cell: 50, cols: 4, rows: 4, heights: Array<number>(16).fill(0) },
      buildings: [house("w1", box(-40, len + 40, 8, 22)), gate, house("w3", box(27.55, len + 20, -12, -1.7))],
      ground: [{ surface: "sidewalk", outline: box(-40, len + 40, -8, 8).flatMap(([u, v]) => at(u, v)) }],
      streets: [{ name: "Bramowa", kind: "pedestrian", line: [...at(-40, 0), ...at(len + 40, 0)] }],
    };
    const plan: PropsPlan = { items: [{ id: "wall", kind: "lamp-wall-lantern", lines: [[...at(-40, 0), ...at(len + 40, 0)]], spacing: 5 }] };
    const lanterns = generateProps(plan, [chunk])
      .byChunk.get("test-0-0")!
      .filter((i) => i.prop === "lamp-wall-lantern")
      .map((l) => ({ s: (l.x - from.x) * ux + (l.z - from.z) * uz, v: (l.x - from.x) * -uz + (l.z - from.z) * ux }));
    const show = (l: { s: number; v: number }) => `${l.s.toFixed(1)},${l.v.toFixed(1)}`;
    expect(lanterns.filter((l) => l.s > 5.95 && l.s < 27.05 && Math.abs(l.v) < 2).map(show)).toEqual([]);
    // The house past the gate's mouth keeps its lanterns by the axis, and so does the row beside the street.
    expect(lanterns.filter((l) => l.s > 27.05 && l.s < len && Math.abs(l.v) < 2).length).toBeGreaterThan(0);
    expect(lanterns.filter((l) => l.v > 7).length).toBeGreaterThanOrEqual(7);
  });

  it("keeps a lamp of a paved square off the axis of the car street beside it (G-004)", () => {
    // Plac Zamkowy: a car street on the square's cobbles, no carriageway drawn, and a second one 4 m off for its first 20 m.
    const square: LublinChunkData = {
      ...street(),
      buildings: [],
      ground: [{ surface: "cobble", outline: [0, 10, 100, 10, 100, 50, 0, 50] }],
      streets: [
        { name: "Plac", kind: "residential", line: [0, 30, 100, 30] },
        { name: "Plac", kind: "residential", line: [0, 34, 20, 34] },
      ],
    };
    const plan: PropsPlan = { items: [{ id: "lamps", kind: "lamp-candelabra", lines: [[0, 30, 100, 30]], spacing: 25 }] };
    const lamps = generateProps(plan, [square]).byChunk.get("test-0-0")!;
    expect(lamps.map((l) => l.x)).toEqual([37.5, 62.5, 87.5]);
    for (const l of lamps) expect(Math.hypot(Math.max(l.x - 20, 0), l.z - 34), `lamp at ${l.x}, ${l.z}`).toBeGreaterThan(3);
  });

  it("leaves out a plain lamp within 8 m of a styled one, whichever group came first, and keeps it farther off (G-259)", () => {
    // The OSM road lamps come before the pastorals in the plan; the memorial lantern is drawn as a pastoral.
    const plan: PropsPlan = {
      items: [
        { id: "osm", kind: "street-lamp", points: [[27, 24], [40, 24], [61, 24], [82, 36]] },
        { id: "poles", kind: "lamp-modern-pole", points: [[21, 24], [60, 24]] },
        { id: "pastorals", kind: "lamp-pastoral", points: [[20, 24]] },
        { id: "memorial", kind: "lamp-memorial", position: { x: 80, z: 36 } },
      ],
    };
    const lamps = generateProps(plan, [street()]).byChunk.get("test-0-0")!.filter((i) => i.prop.startsWith("lamp-"));
    const at = (prop: string) => lamps.filter((i) => i.prop === prop).map((i) => [i.x, i.z]);
    expect(at("lamp-pastoral")).toEqual([[20, 24], [80, 36]]);
    expect(at("lamp-road")).toEqual([[40, 24], [61, 24]]);
    expect(at("lamp-modern-pole")).toEqual([[60, 24]]);
  });

  it("leaves out a lamp that rounds onto the map's edge, past its last chunk, not on a ground of 0 (G-810)", () => {
    // Mełgiewska's kerb moved 2.5 cm east set the rule's lamp at x = 2699.96: stored at 2700, past the half-open chunk.
    for (const x of [99.94, 99.96, 99.99]) {
      const lamps = generateProps({ items: [{ id: "osm", kind: "street-lamp", points: [[x, 24]] }] }, [street()]).byChunk.get("test-0-0")!;
      for (const l of lamps) expect(l.x < 100 && Math.abs(l.y - terrainHeightAt(street().terrain, l.x, l.z)) < 0.01, `lamp at ${l.x}, ${l.z}, y ${l.y}`).toBe(true);
      expect(lamps.length, `lamp from ${x}`).toBe(x < 99.95 ? 1 : 0);
    }
  });

  it("draws an OSM street lamp inside the Old Town's walls as a pastoral where OSM has it, and outside them as a road lamp (G-264)", () => {
    // The test street moved to Plac po Farze (inside the walls) and to Królewska (the district, past the walls).
    const moved = (id: string, dx: number, dz: number): LublinChunkData => {
      const c = street();
      const by = (pts: readonly number[]) => pts.map((v, k) => v + (k % 2 === 0 ? dx : dz));
      return {
        ...c,
        id,
        bounds: { minX: dx, maxX: 100 + dx, minZ: dz, maxZ: 60 + dz },
        terrain: { ...c.terrain, originX: dx, originZ: dz },
        buildings: c.buildings.map((b) => ({ ...b, x: b.x + dx, z: b.z + dz })),
        ground: c.ground.map((g) => ({ ...g, outline: by(g.outline) })),
        streets: c.streets.map((s) => ({ ...s, line: by(s.line) })),
      };
    };
    const plan: PropsPlan = { items: [{ id: "osm", kind: "street-lamp", points: [[640, 24], [670, 24], [640, -206], [40, 24]] }] };
    const out = generateProps(plan, [moved("fara-0-0", 600, 0), moved("krolewska-0-0", 600, -230), street()]).byChunk;
    const at = (chunk: string) => out.get(chunk)!.filter((i) => i.prop.startsWith("lamp-")).map((i) => [i.prop, i.x, i.z]);
    expect(at("fara-0-0")).toEqual([["lamp-pastoral", 640, 24], ["lamp-pastoral", 670, 24]]);
    expect(at("krolewska-0-0")).toEqual([["lamp-road", 640, -206]]);
    expect(at("test-0-0")).toEqual([["lamp-road", 40, 24]]);
  });

  it("keeps a line's lamp moved off the road 7 m from another of its kind, as one where it was placed (G-817)", () => {
    // The park lamps' line runs on the carriageway, so `offRoad` moves each station onto the pavement (12.5, 34.6) and on.
    const line = { id: "line", kind: "lamp-park", lines: [[0, 30, 100, 30]], spacing: 25 };
    const lamp = { id: "lamp", kind: "lamp-park", position: { x: 16, z: 36 } };
    const lamps = (plan: PropsPlan) => generateProps(plan, [street()]).byChunk.get("test-0-0")!.filter((i) => i.prop === "lamp-park");
    expect(lamps({ items: [line] }).map((i) => [i.x, i.z])).toContainEqual([12.5, 34.6]);
    const both = lamps({ items: [lamp, line] });
    expect(both.map((i) => [i.x, i.z])).toContainEqual([16, 36]);
    for (const l of both) if (l.x !== 16) expect(Math.hypot(l.x - 16, l.z - 36), `lamp at ${l.x}, ${l.z}`).toBeGreaterThanOrEqual(7);
    expect(both).toHaveLength(4);
  });

  it("hangs a basket only on a lamp that stays, where it stands (G-004)", () => {
    // The second row runs 3 m behind the first, so its lamps are merged away; the baskets were picked from both.
    const plan: PropsPlan = {
      items: [
        { id: "a", kind: "lamp-pastoral", lines: [[0, 30, 100, 30]], spacing: 25 },
        { id: "b", kind: "lamp-pastoral", lines: [[3, 30, 100, 30]], spacing: 25 },
        { id: "baskets", kind: "hanging-basket", lines: [[0, 30, 100, 30]], count: 8 },
      ],
    };
    const items = generateProps(plan, [street()]).byChunk.get("test-0-0")!;
    const lamps = items.filter((i) => i.prop === "lamp-pastoral");
    const baskets = items.filter((i) => i.prop === "hanging-basket");
    expect(lamps).toHaveLength(4);
    expect(baskets.length).toBeGreaterThan(0);
    for (const b of baskets) expect(lamps.some((l) => l.x === b.x && l.z === b.z), `basket at ${b.x}, ${b.z}`).toBe(true);
  });

  it("hangs no basket on the lamps of a group without them, and leaves the other lamps' baskets where they were (ADR-0074 stage 7)", () => {
    const row = { id: "a", kind: "lamp-pastoral", lines: [[0, 30, 100, 30]], spacing: 25 };
    const baskets = { id: "baskets", kind: "hanging-basket", lines: [[0, 30, 100, 30]], count: 8 };
    // Keyed before the row's lamps and by its line, so with baskets they would take the row's turns.
    const square = { id: "_plac.lamp-pastoral", kind: "lamp-pastoral", points: [[25, 36.5] as const, [75, 36.5] as const], baskets: false as const };
    const hung = (plan: PropsPlan) =>
      generateProps(plan, [street()])
        .byChunk.get("test-0-0")!
        .filter((i) => i.prop === "hanging-basket")
        .map((i) => [i.x, i.z]);
    const before = hung({ items: [row, baskets] });
    expect(before.length).toBeGreaterThan(0);
    expect(hung({ items: [row, square, baskets] })).toEqual(before);
    // With baskets, the square's lamps take their turn among the others.
    expect(hung({ items: [row, { ...square, baskets: undefined }, baskets] })).not.toEqual(before);
  });

  it("faces a group of points the way its yaw says, and one without a yaw towards open pavement (ADR-0074 stage 7)", () => {
    const benches = (yaw?: number) =>
      generateProps({ items: [{ id: "plac.bench", kind: "bench", points: [[30, 36.5], [70, 36.5]], ...(yaw === undefined ? {} : { yaw }) }] }, [street()])
        .byChunk.get("test-0-0")!
        .filter((i) => i.prop === "bench")
        .map((i) => i.yaw);
    expect(benches(-90)).toEqual([-1.57, -1.57]);
    expect(benches(180)).toEqual([3.14, 3.14]);
    // Without a yaw, the generator's own facing, the same for both on this straight sidewalk.
    const open = benches();
    expect(open).toHaveLength(2);
    expect(open[0]).toBe(open[1]);
  });

  it("spreads lines and areas deterministically, inside the area and off the buildings", () => {
    const line = [
      { x: 0, z: 0 },
      { x: 10, z: 0 },
      { x: 10, z: 10 },
    ];
    expect(stations(line, 5).map((s) => s.s)).toEqual([2.5, 7.5, 12.5, 17.5]);
    expect(evenStations([line, line], 4)).toHaveLength(4);
    const site = new Site([street()]);
    const ring = [
      { x: 5, z: 2 },
      { x: 95, z: 2 },
      { x: 95, z: 50 },
      { x: 5, z: 50 },
    ];
    const a = scatter(site, ring, 20, "stalls", 3);
    expect(a).toEqual(scatter(site, ring, 20, "stalls", 3));
    expect(a).toHaveLength(20);
    for (const p of a) expect(site.surfaceAt(p)).not.toBe("building");
  });

  it("stands a lamp beside a flight wider than its offset just past the flight's edge, not on a landing (G-203)", () => {
    // A flight 16 m long and 10 m wide along x on z = 30, a landing past its east end.
    const chunk: LublinChunkData = {
      ...street(),
      buildings: [],
      ground: [
        { surface: "steps", outline: [0, 25, 16, 25, 16, 35, 0, 35] },
        { surface: "footway", outline: [16, 25, 20, 25, 20, 35, 16, 35] },
      ],
    };
    const site = new Site([chunk]);
    const d = sideOffset(site, { x: 8, z: 30 }, { x: 0, z: 1 }, "path", 4)!;
    expect(d).toBeGreaterThanOrEqual(5);
    expect(d).toBeLessThanOrEqual(5.5);
    expect(sideOffset(site, { x: 8, z: 30 }, { x: 0, z: -1 }, "path", 4)).toBeGreaterThanOrEqual(5);
    // Beside the landing as before; along the flight towards the landing, no place.
    expect(sideOffset(site, { x: 18, z: 30 }, { x: 0, z: 1 }, "path", 4)).toBe(4);
    expect(sideOffset(site, { x: 8, z: 30 }, { x: 1, z: 0 }, "path", 4)).toBeNull();
    // The same flight laid over a paved square, which ranks over it: still off the treads (G-203, Zamkowa's top flight).
    const paved = new Site([{ ...chunk, ground: [{ surface: "square", outline: [-10, 15, 30, 15, 30, 45, -10, 45] }, ...chunk.ground] }]);
    expect(paved.surfaceAt({ x: 8, z: 34 })).toBe("walk");
    expect(sideOffset(paved, { x: 8, z: 30 }, { x: 0, z: 1 }, "path", 4)).toBeGreaterThanOrEqual(5);
  });

  it("moves a traffic light from its node in the road's axis onto the pavement; covers and bollards stay", { timeout: 60_000 }, () => {
    const site = new Site([street()]);
    const at = offRoad(site, { x: 40, z: 30.5 })!;
    expect(site.surfaceAt(at)).toBe("walk");
    expect(at.x).toBeCloseTo(40, 5);
    expect(at.z).toBeCloseTo(34.6, 1);
    expect(offRoad(site, { x: 40, z: 24 })).toEqual({ x: 40, z: 24 });
    expect(offRoad(site, { x: 40, z: 30 }, 2)).toBeNull();
    // Over the whole city: only covers and bollards stand where the cars drive.
    const { byChunk } = cityProps();
    const city = new Site(CHUNKS);
    expect(onCarRoad(city, [...byChunk.values()].flat()).filter((i) => i.prop !== "manhole" && i.prop !== "bollard").length).toBeLessThanOrEqual(1);
  });

  it("counts a road lamp in a car lane by a car park as on the road (G-388)", { timeout: 60_000 }, () => {
    // A point of a car route on asphalt within 2 m of a lot: a lamp there stands where the cars drive.
    const city = new Site(CHUNKS);
    const samples = carRoutes.flatMap((r) =>
      r.points.slice(1).flatMap(([bx, bz], k) => {
        const [ax, az] = r.points[k]!;
        const n = Math.ceil(Math.hypot(bx - ax, bz - az));
        return Array.from({ length: n }, (_, j) => ({ x: ax + ((bx - ax) * j) / n, z: az + ((bz - az) * j) / n }));
      }),
    );
    const lane = samples.find((p) => city.surfaceAt(p) === "road" && city.byLot(p, 2));
    expect(lane).toBeDefined();
    const lamp = { prop: "lamp-road" as const, x: lane!.x, y: 0, z: lane!.z, yaw: 0, variant: 0 };
    expect(onCarRoad(city, [lamp])).toEqual([lamp]);
  });

  it("moves a sculpture from a node on a facade out of the wall by its footprint", () => {
    const site = new Site([street()]);
    // The houses' south wall is on z = 38.
    const at = offWall(site, { x: 50, z: 37.8 }, 1.5)!;
    expect(at.z).toBeLessThanOrEqual(36.5);
    expect(offWall(site, { x: 50, z: 30 }, 1.5)).toEqual({ x: 50, z: 30 });
  });

  it("forces the shapes the plan names into the variant's low bits", () => {
    for (const h of [0, 1, 777, 0xffff]) {
      for (let s = 0; s < (SHAPES.monument ?? 1); s++) {
        const v = withShape(h, "monument", s);
        expect(v % (SHAPES.monument ?? 1)).toBe(s);
        expect(v).toBeLessThanOrEqual(0xffff);
      }
    }
    const out = cityProps();
    const unia = [...out.byChunk.values()].flat().find((i) => i.prop === "monument" && Math.abs(i.x - 47.8) < 0.2 && Math.abs(i.z + 25.7) < 0.2);
    expect(unia && unia.variant % (SHAPES.monument ?? 1)).toBe(0);
  });

  it("steps a piece placed later out of the solids placed before it, or drops it with no room (G-012)", () => {
    const solids = new PropSolidIndex();
    solids.add({ prop: "tree", x: 0, y: 0, z: 0, yaw: 0, variant: 0 });
    const bin = { prop: "waste-bin" as const, x: 0.1, y: 0, z: 0.1, yaw: 0, variant: 0 };
    expect(solids.clashes(bin)).toBe(true);
    const moved = clearSpot(solids, bin, () => true)!;
    expect(solids.clashes(moved)).toBe(false);
    expect(Math.hypot(moved.x - bin.x, moved.z - bin.z)).toBeLessThanOrEqual(1.6);
    expect(clearSpot(solids, bin, () => false)).toBeNull();
    // Bollards keep to their own rows; nothing else is held to them.
    expect(solids.clashes({ ...bin, prop: "bollard" })).toBe(false);
  });
});
