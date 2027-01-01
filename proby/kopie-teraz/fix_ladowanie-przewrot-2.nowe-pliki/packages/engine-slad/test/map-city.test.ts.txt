import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { ViewDescriptor } from "@seki/core";
import { LUBLIN_CHUNKS, type LublinChunkData, buildingView, groundView, terrainView } from "@seki/sim/lublin";
import { describe, expect, it } from "vitest";
import { RawTexture, Scene } from "../src/babylon";
import { type CityLook, TODAY_LOOK } from "../src/npr/city-look";
import { ToonMaterials } from "../src/npr/toon-material";
import { MeshSink } from "../src/renderer/mesh-sink";
import { type MapBuilding, facadeFrame, hiddenWall, seedBin, wallMeta } from "../src/renderer/mapcity/facade-frame";
import { planFarBuilding, planNearBuilding } from "../src/renderer/mapcity/facade-plan";
import { SHOPFRONT_BIT, WINDOW_STYLE, facadeStyle } from "../src/renderer/mapcity/facade-style";
import { MAP_LOD, MapCity, type MapView } from "../src/renderer/mapcity/map-city";
import { FaraHoloState } from "../src/renderer/mapcity/fara-holo-signs";
import { FARA_HOLO } from "@seki/sim";
import { cleanRing } from "../src/renderer/mapcity/polygon";
import { MAP_SIGN_KIND, planBuildingSigns } from "../src/renderer/mapcity/sign-plan";
import { stackTiers } from "../src/renderer/mapcity/vertical-plan";

const rect = (x0: number, z0: number, x1: number, z1: number) => cleanRing([{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }]);

const tenement = (id: number, ring = rect(0, 0, 18, 12), extra: Partial<MapBuilding> = {}): MapBuilding => ({ id, ring, base: 0, foot: 0, height: 16, levels: 4, use: "residential", look: 1234 + id, roof: 4, ...extra });

const none = () => null;

describe("facades of map buildings (ADR-0044)", () => {
  it("are a pure function of the descriptor: same look, same geometry; another look, another facade", () => {
    const a = new MeshSink();
    const b = new MeshSink();
    planNearBuilding(a, facadeFrame(tenement(1), none));
    planNearBuilding(b, facadeFrame(tenement(1), none));
    expect(a.positions).toEqual(b.positions);
    expect(a.colors).toEqual(b.colors);
    expect(a.uvs2).toEqual(b.uvs2);
    const looks = new Set(Array.from({ length: 24 }, (_, i) => JSON.stringify(facadeStyle({ use: "residential", levels: 4, height: 16, roof: 4, look: i * 7919, area: 216, width: 12 }))));
    expect(looks.size).toBeGreaterThan(12);
  });

  it("gives a slender old-town tower tall windows in tiers and no shops, and leaves a tenement as it was", () => {
    // Wieża Trynitarska: 42 m on a plan 14 m across, mapped as historic.
    for (let look = 0; look < 20; look++) {
      const tower = facadeStyle({ use: "historic", levels: 13, height: 42, roof: 6, look, area: 220, width: 13.9 });
      expect(tower.window).toBe(WINDOW_STYLE.civic);
      expect(tower.freeTower).toBe(true);
      expect(tower.shopfront).toBe(false);
      expect(tower.signs).toBe(0);
      const tenement = facadeStyle({ use: "historic", levels: 4, height: 16, roof: 4, look, area: 220, width: 13.9 });
      expect(tenement.window).toBe(WINDOW_STYLE.tenement);
    }
  });

  it("encodes storeys, bays, style and seed so the shader reads them back", () => {
    const [x, y] = wallMeta(3.6, 2.87, WINDOW_STYLE.tenement + SHOPFRONT_BIT, 0.4);
    expect(Math.floor(x + 0.0005) / 10).toBeCloseTo(3.6, 9);
    expect(Math.floor((x % 1) * 1000 + 0.5) / 100).toBeCloseTo(2.87, 9);
    expect(Math.floor(y)).toBe(WINDOW_STYLE.tenement + SHOPFRONT_BIT);
    expect(y % 1).toBe(seedBin(0.4));
  });

  it("follows the map's shop fronts and fits whole bays to every wall", () => {
    const shop = facadeFrame(tenement(2, rect(0, 0, 18, 12), { shopfront: true }), none);
    const plain = facadeFrame(tenement(2, rect(0, 0, 18, 12), { shopfront: false }), none);
    expect(shop.style.shopfront).toBe(true);
    expect(plain.style.shopfront).toBe(false);
    for (const w of shop.walls) expect(Math.abs(w.length / w.bay - Math.round(w.length / w.bay))).toBeLessThan(1e-9);
    const signs = new MeshSink();
    planBuildingSigns(signs, shop, () => null);
    const kinds = new Set(Array.from({ length: signs.vertexCount }, (_, i) => signs.uvs2[i * 2 + 1]));
    expect(kinds.has(MAP_SIGN_KIND.board)).toBe(true);
    // A room the game cut into it hangs the game's own sign: no shop boards of the map's (ADR-0045).
    const cut = facadeFrame(tenement(2, rect(0, 0, 18, 12), { shopfront: true, doorways: [{ x: 9, z: 0, width: 1.6, bottom: 0, top: 2.6 }] }), none);
    const cutSigns = new MeshSink();
    planBuildingSigns(cutSigns, cut, () => null);
    const cutKinds = new Set(Array.from({ length: cutSigns.vertexCount }, (_, i) => cutSigns.uvs2[i * 2 + 1]));
    expect(cutKinds.has(MAP_SIGN_KIND.board)).toBe(false);
  });

  it("leaves the walls against a neighbour blank, skips those it hides and hangs holo on the firewall above it", () => {
    const low = tenement(10, rect(18, 0, 30, 12), { height: 8, levels: 2 });
    const tall = tenement(11, rect(0, 0, 18, 12), { height: 24, levels: 6, use: "commercial" });
    const neighbour = (others: MapBuilding[]) => (x: number, z: number, self: number) => {
      for (const o of others) if (o.id !== self && x > o.ring[0]!.x && x < o.ring[2]!.x && z > o.ring[0]!.z && z < o.ring[2]!.z) return o.base + o.height;
      return null;
    };
    const fTall = facadeFrame(tall, neighbour([low]));
    const fLow = facadeFrame(low, neighbour([tall]));
    expect(fTall.walls.filter((w) => w.blind)).toHaveLength(1);
    expect(fTall.walls.filter((w) => hiddenWall(fTall, w))).toHaveLength(0);
    expect(fLow.walls.filter((w) => hiddenWall(fLow, w))).toHaveLength(1);
    const near = new MeshSink();
    const nearAlone = new MeshSink();
    planNearBuilding(near, fLow);
    planNearBuilding(nearAlone, facadeFrame(low, none));
    expect(near.vertexCount).toBeLessThan(nearAlone.vertexCount);
  });

  it("draws a church with a tower above its roof, and the far block much lighter than the near one", () => {
    const church = facadeFrame(tenement(20, rect(0, 0, 40, 16), { use: "church", height: 18, roof: 8, towers: [{ x: 4, z: 8, half: 3, top: 28, tip: 40 }] }), none);
    const near = new MeshSink();
    const far = new MeshSink();
    planNearBuilding(near, church);
    planFarBuilding(far, church);
    const top = (s: MeshSink) => Math.max(...s.positions.filter((_, i) => i % 3 === 1));
    expect(top(near)).toBeGreaterThan(18 + 8);
    expect(top(far)).toBeGreaterThan(18 + 8);
    expect(far.vertexCount * 4).toBeLessThan(near.vertexCount);
  });

  it("gives a tenement under a superstructure a flat terrace instead of the pitched roof the tiers would cut through", () => {
    let checked = 0;
    for (let id = 0; id < 40; id++) {
      const f = facadeFrame(tenement(id, rect(0, 0, 18, 12), { rise: 9 }), none);
      if (f.style.roof !== "hip" || stackTiers(f).length === 0) continue;
      checked += 1;
      const top = (s: MeshSink) => Math.max(...s.positions.filter((_, i) => i % 3 === 1));
      const near = new MeshSink();
      const far = new MeshSink();
      planNearBuilding(near, f);
      planFarBuilding(far, f);
      expect(top(near)).toBeLessThanOrEqual(f.top + 0.15);
      expect(top(far)).toBeLessThanOrEqual(f.top + 0.01);
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("keeps a tenement's pitched roof in the far block, up to the same ridge as near", () => {
    let checked = 0;
    for (let id = 0; id < 40; id++) {
      const f = facadeFrame(tenement(id), none);
      if (f.style.roof !== "hip") continue;
      checked += 1;
      const near = new MeshSink();
      const far = new MeshSink();
      planNearBuilding(near, f);
      planFarBuilding(far, f);
      const top = (s: MeshSink) => Math.max(...s.positions.filter((_, i) => i % 3 === 1));
      expect(top(far)).toBeCloseTo(top(near), 1);
      expect(top(far)).toBeGreaterThan(f.top + 3);
    }
    expect(checked).toBeGreaterThan(0);
  });
});

const makeCity = (quality: "high" | "low" = "high", look: CityLook = TODAY_LOOK) => {
  const scene = new Scene(new NullEngine());
  const atlas = RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene);
  return new MapCity({ scene, materials: new ToonMaterials(scene, undefined, null, look), shadow: null, quality, signAtlas: atlas });
};

const building = (outline: { x: number; z: number }[], look: number): MapView => ({ kind: "building", outline, height: 14, levels: 4, use: "commercial", look, shopfront: true });

describe("map city batches (ADR-0044)", () => {
  it("merges the buildings of a cell into one far mesh, builds the near mesh on demand and lets go of it", () => {
    const city = makeCity();
    const square = [
      { x: -5, z: -5 },
      { x: 5, z: -5 },
      { x: 5, z: 5 },
      { x: -5, z: 5 },
    ];
    for (let i = 0; i < 6; i++) city.spawn(i + 1, building(square, i), { x: 10 + i * 14, y: 0, z: 10 });
    city.flush();
    expect(city.stats.cells).toBe(1);
    city.update(0.016, { x: 2000, y: 2, z: 0 }, false);
    expect(city.lodAt(10, 10)).toBe("off");
    city.update(0.016, { x: 600, y: 2, z: 10 }, false);
    expect(city.lodAt(10, 10)).toBe("far");
    const farOnly = city.meshes.length;
    city.update(0.016, { x: 40, y: 2, z: 10 }, false);
    expect(city.lodAt(10, 10)).toBe("near");
    expect(city.meshes.length).toBe(farOnly + 1);
    city.update(0.016, { x: 40 + MAP_LOD.high.near * 2 + 200, y: 2, z: 10 }, false);
    expect(city.meshes.length).toBe(farOnly);
    for (let i = 0; i < 6; i++) city.despawn(i + 1);
    city.flush();
    expect(city.stats.cells).toBe(0);
    expect(city.meshes).toHaveLength(0);
  });

  it("stands buildings on the terrain and keeps the ground floor above the plinth", () => {
    const city = makeCity();
    const grid = { originX: 0, originZ: 0, cell: 5, cols: 9, rows: 9, heights: Array.from({ length: 81 }, (_, i) => (i % 9) * 0.5) };
    city.spawn(1, { kind: "terrain", grid }, { x: 0, y: 0, z: 0 });
    city.spawn(2, { ...building([{ x: -6, z: -4 }, { x: 6, z: -4 }, { x: 6, z: 4 }, { x: -6, z: 4 }], 3), plinth: 2.4 } as ViewDescriptor as MapView, { x: 20, y: 1.4, z: 20 });
    city.spawn(3, { kind: "ground", surface: "grass", outline: [{ x: 1, z: 1 }, { x: 39, z: 1 }, { x: 39, z: 39 }, { x: 1, z: 39 }] }, { x: 0, y: 0, z: 0 });
    city.flush();
    expect(city.heightAt(20, 20)).toBeCloseTo(2, 9);
    city.update(0.016, { x: 20, y: 2, z: -30 }, false);
    const near = city.meshes.find((m) => m.name.startsWith("map-near"))!;
    const ys = near.getVerticesData("position")!.filter((_, i) => i % 3 === 1);
    expect(Math.min(...ys)).toBeLessThan(1.4);
    expect(city.stats.terrains).toBe(1);
    expect(city.meshes.some((m) => m.name.startsWith("map-ground"))).toBe(true);
  });

  it("lays a lamp's pool of light along the street's slope (G-2101)", () => {
    const city = makeCity();
    const grid = { originX: 0, originZ: 0, cell: 5, cols: 9, rows: 9, heights: Array.from({ length: 81 }, (_, i) => (i % 9) * 0.5) };
    city.spawn(1, { kind: "terrain", grid }, { x: 0, y: 0, z: 0 });
    city.spawn(2, { kind: "street-props", items: [{ prop: "lamp-park", x: 20, y: 2, z: 20, yaw: 0, variant: 0 }] } as ViewDescriptor as MapView, { x: 0, y: 0, z: 0 });
    city.flush();
    // The pool's square after the glow's: a rise of 0.1 m a metre over its width.
    const p = city.meshes.find((m) => m.name === "props-halo")!.getVerticesData("position")!;
    const size = city.meshes.find((m) => m.name === "props-halo")!.getVerticesData("uv2")![4 * 2]!;
    expect([4, 5, 6, 7].map((v) => p[v * 3 + 1]! - 2.24)).toEqual([-1, 1, -1, 1].map((d) => expect.closeTo(0.1 * size * d, 5)));
  });

  it("draws the terrain one mesh per map tile, its chunks' grids in it, and builds a tile again as a chunk leaves (17.12)", () => {
    const city = makeCity();
    const grid = (originX: number) => ({ originX, originZ: 0, cell: 5, cols: 9, rows: 9, heights: Array.from({ length: 81 }, (_, i) => (i % 9) * 0.5) });
    const terrains = () => city.meshes.filter((m) => m.name.startsWith("map-terrain")).map((m) => [m.name, m.getTotalVertices()] as const);
    // Two grids in tile 0_0 (256 m), one in tile 1_0.
    city.spawn(1, { kind: "terrain", grid: grid(0) }, { x: 0, y: 0, z: 0 });
    city.spawn(2, { kind: "terrain", grid: grid(100) }, { x: 0, y: 0, z: 0 });
    city.spawn(3, { kind: "terrain", grid: grid(300) }, { x: 0, y: 0, z: 0 });
    city.flush();
    const both = terrains();
    expect(both.map(([n]) => n)).toEqual(["map-terrain-0_0", "map-terrain-1_0"]);
    expect(city.stats.terrains).toBe(3);
    city.despawn(1);
    city.flush();
    const one = terrains();
    expect(one.map(([n]) => n).sort()).toEqual(["map-terrain-0_0", "map-terrain-1_0"]);
    // The tile kept the other chunk's grid: as many vertices as the tile of one grid.
    expect(one.find(([n]) => n === "map-terrain-0_0")![1]).toBe(one.find(([n]) => n === "map-terrain-1_0")![1]);
    expect(both[0]![1]).toBeGreaterThan(one[0]![1]);
    city.despawn(2);
    city.flush();
    expect(terrains().map(([n]) => n)).toEqual(["map-terrain-1_0"]);
  });

  // The generated Lublin in three parts, each a test of its own: the whole city in one test took
  // 15-16 s of the 20 s limit on slow CI runners (ADR-0083), 95% of it the ground of every cell.
  // One part is Krakowskie Przedmieście round Plac Litewski with Nabrzeże (1.7 km east, touching no
  // other district), one Stare Miasto with Podzamcze, one Czechówka with Podwale. In two parts the
  // second took 19.6 s on main and 20.4 s with Podwale (CI #1809, 17.12); locally (17.12) the parts
  // take 2.8, 3.2 and 2.2 s of the whole city's 9.6 s.
  // In four parts since 27.12 (the third took up to 15.0 s in CI): Czechówka on its own.
  const inParts = (...districts: LublinChunkData["district"][]) => LUBLIN_CHUNKS.filter((c) => districts.includes(c.district));
  const PARTS = 4;
  // Where the most is resident at once of the six places measured on 30.12, with the fronts of 2077: Krakowskie near
  // Brama Krakowska, near detail of both sides of the gate. Plac Litewski (0, 0) had 187 thousand vertices fewer.
  // Only Krakowskie is built with those fronts, as they all stand there and their look paints its textures anew for
  // each scene (2 s); of the other parts only Stare Miasto differs with them, by 3 600 vertices (30.12).
  const HEAVIEST = { x: 400, y: 2, z: -40 };
  const resident = new Map<string, number>();
  const buildPart = (part: string, chunks: readonly LublinChunkData[], look = TODAY_LOOK) => {
    const city = makeCity("high", look);
    let id = 1;
    for (const c of chunks) {
      city.spawn(id++, terrainView(c) as MapView, { x: 0, y: 0, z: 0 });
      for (const b of c.buildings) city.spawn(id++, buildingView(b) as MapView, { x: b.x, y: b.y, z: b.z });
      for (const g of c.ground) city.spawn(id++, groundView(g) as MapView, { x: 0, y: 0, z: 0 });
    }
    city.flush();
    for (let k = 0; k < 20; k++) city.update(1 / 60, HEAVIEST, false);
    const s = city.stats;
    expect(s.buildings).toBe(chunks.reduce((n, c) => n + c.buildings.length, 0));
    expect(s.far).toBeGreaterThan(0);
    // Everything resident at once stays under the target device's budget (ADR-0079: 3 million, the user 30.12),
    // checked by whichever part is built last. The parts' sum is an upper bound of the whole city's
    // (17.11: 1 107 751 against 1 107 367, compared cell by cell; 17.12 in three parts with Czechówka
    // and Podwale: 1 995 112 against 1 984 952): built apart, each part has the 32
    // rows of the names atlas to itself and draws plaques the whole city has no room for (+360), and
    // keeps the walls a building of the other part hides along their seam at x 460 (+24); the ground
    // on both sides of that seam comes out the same. Cut between Stare Miasto and Podzamcze, the
    // ground there drew less (-47: its pieces read the other part's roads and surfaces), so that
    // seam stays inside one part. 27.12, Czechówka a part of its own: 2 467 158, and 2 467 170 in the three parts before.
    // Those were seen from Plac Litewski without the fronts of 2077; 30.12 from the heaviest place with them: 2 685 754 (2 689 354 with the look on in every part).
    resident.set(part, s.vertices);
    if (resident.size === PARTS) expect([...resident.values()].reduce((a, b) => a + b, 0)).toBeLessThan(3_000_000);
    return city;
  };

  it("builds the fara's cell again without the hologram's panes once it goes dark, with Kagami's ad once the scan is sold, and with the panes once it is back (ADR-0108)", () => {
    const scene = new Scene(new NullEngine());
    const faraHolo = new FaraHoloState();
    const city = new MapCity({ scene, materials: new ToonMaterials(scene), shadow: null, quality: "high", signAtlas: RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene), faraHolo });
    const square = [
      { x: -3, z: -3 },
      { x: 3, z: -3 },
      { x: 3, z: 3 },
      { x: -3, z: 3 },
    ];
    city.spawn(1, building(square, 1), { x: FARA_HOLO.x + 20, y: 0, z: FARA_HOLO.z + 20 });
    city.flush();
    const signs = () => city.meshes.filter((m) => m.name.startsWith("map-signs-")).reduce((n, m) => n + m.getTotalVertices(), 0);
    const lit = signs();
    expect(lit).toBeGreaterThan(0);
    faraHolo.set(false);
    city.flush();
    expect(signs()).toBeLessThan(lit);
    const dark = signs();
    faraHolo.set(false, true);
    city.flush();
    // Kagami's ad in its place once the scan is sold: a pane, its beam and the brand's letters, far fewer than the church's.
    expect(signs()).toBeGreaterThan(dark);
    expect(signs()).toBeLessThan(lit);
    faraHolo.set(true);
    city.flush();
    expect(signs()).toBe(lit);
    // Kept: the vigil's candles burn before the chancel, by the lit hologram.
    faraHolo.set(true, false, true);
    city.flush();
    expect(signs()).toBeGreaterThan(lit);
  });

  it("builds Krakowskie Przedmieście and Nabrzeże of the generated Lublin with near detail around the player and far blocks beyond", () => {
    const city = buildPart("first", inParts("shinsekai-7", "doki"), { ...TODAY_LOOK, facades: true });
    expect(city.lodAt(HEAVIEST.x, HEAVIEST.z)).toBe("near");
    expect(city.lodAt(0, 0)).toBe("far");
    expect(city.stats.near).toBeGreaterThan(0);
  });

  it("builds Stare Miasto and Podzamcze of the generated Lublin, near detail by the gate and far blocks beyond", () => {
    const oldTown = inParts("kanal", "targ");
    expect(oldTown.length).toBeGreaterThan(0);
    buildPart("old town", oldTown);
  });

  it("builds Czechówka of the generated Lublin as far blocks", () => {
    const czechowka = inParts("czechowka");
    expect(czechowka.length).toBeGreaterThan(0);
    buildPart("czechowka", czechowka);
  });

  it("builds the rest of the generated Lublin (Podwale and the chunks round it) as far blocks", () => {
    const rest = LUBLIN_CHUNKS.filter((c) => !["shinsekai-7", "doki", "kanal", "targ", "czechowka"].includes(c.district));
    expect(rest.length).toBeGreaterThan(0);
    buildPart("rest", rest);
  });

  it("takes a church's towers away while a part from the map stands on it, in whatever cell (G-057)", () => {
    const city = makeCity();
    // A long church standing where the Holy Spirit's data does, with as many corners, so it takes
    // that church's tower of the renderer's table at its west end (G-215). Its cell (by its centre,
    // x 521) lies beyond the cells the part at its west end touches.
    const at = { x: 383.1, y: 0, z: -78.5 };
    const along = Array.from({ length: 6 }, (_, i) => -12 + (i + 1) * 300 / 7);
    const outline = [{ x: -12, z: -8 }, ...along.map((x) => ({ x, z: -8 })), { x: 288, z: -8 }, { x: 288, z: 8 }, ...along.reverse().map((x) => ({ x, z: 8 })), { x: -12, z: 8 }];
    expect(outline).toHaveLength(LUBLIN_CHUNKS.flatMap((c) => c.buildings).find((b) => b.id === "w66264126")!.outline.length / 2);
    const church: MapView = { kind: "building", outline, height: 14, levels: 3, use: "church", look: 77, roof: 4 };
    const turret: MapView = { kind: "building", outline: [{ x: -10, z: -2 }, { x: -6, z: -2 }, { x: -6, z: 2 }, { x: -10, z: 2 }], height: 20, levels: 5, use: "church", look: 78, roof: 2, soffit: 14 };
    const farTop = (): number => {
      city.flush();
      city.update(0.016, { x: 521, y: 2, z: 500 }, false);
      expect(city.lodAt(521, -78)).toBe("far");
      const far = city.meshes.find((m) => m.name === "map-far-4:-1")!;
      return Math.max(...far.getVerticesData("position")!.filter((_, i) => i % 3 === 1));
    };
    city.spawn(1, church, at);
    expect(farTop()).toBeGreaterThan(14 + 4 + 5);
    city.spawn(2, turret, at);
    expect(farTop()).toBeLessThanOrEqual(14 + 4 + 0.5);
    city.despawn(2);
    expect(farTop()).toBeGreaterThan(14 + 4 + 5);
  });
});

describe("roofs over the street (rain stops under them)", () => {
  it("knows a point under a building's roof from one in the open or above it", () => {
    const city = makeCity();
    const square = [
      { x: -5, z: -5 },
      { x: 5, z: -5 },
      { x: 5, z: 5 },
      { x: -5, z: 5 },
    ];
    city.spawn(1, building(square, 1), { x: 100, y: 2, z: 50 });
    expect(city.roofOver(100, 3, 50)).toBe(true);
    expect(city.roofOver(104, 15.9, 46)).toBe(true);
    expect(city.roofOver(100, 16.5, 50)).toBe(false);
    expect(city.roofOver(106, 3, 50)).toBe(false);
    city.despawn(1);
    expect(city.roofOver(100, 3, 50)).toBe(false);
  });
});
