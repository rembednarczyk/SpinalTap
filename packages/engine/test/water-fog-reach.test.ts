import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { LUBLIN_CHUNKS, groundView, terrainView } from "@seki/sim/lublin";
import { describe, expect, it } from "vitest";
import { type Mesh, RawTexture, Scene } from "../src/babylon";
import { DAY_RIG } from "../src/npr/lighting";
import { ToonMaterials } from "../src/npr/toon-material";
import { streamCells } from "../src/renderer/mapcity/cell-stream";
import { MAP_LOD, MapCity, type MapView } from "../src/renderer/mapcity/map-city";
import { MapCells } from "../src/renderer/mapcity/map-cells";
import { MapEntries } from "../src/renderer/mapcity/map-entries";
import { waterReach } from "../src/renderer/mapcity/map-water";
import { cellBounds, cellKey } from "../src/renderer/mapcity/map-index";
import { boundsOf, centroid, distanceToBox } from "../src/renderer/mapcity/polygon";

/**
 * A cell's water is drawn only as far as it shows through the fog (G-1522): past `waterReach` its every pixel is the
 * fog's colour, as the terrain's under it is, and its mesh only cost a draw call. The brooks of Czechówka laid over the
 * lawns (G-1506) gave three cells 380 to 420 m north of the building site at Zielona 5A a water mesh each, and took its
 * frame two draw calls over its budget (`e2e/npr-perf.spec.ts`, 186 of 184).
 */

/** The building site's frame in `e2e/npr-perf.spec.ts`: the player on Zielona south-west of the gate. */
const ZIELONA = { x: 238.8, y: -18, z: -6.5 };

describe("the map city's water in the fog (G-1522)", () => {
  it("from the building site at Zielona 5A by day draws no water lying all in the fog: the brooks of Czechówka stay out", () => {
    const scene = new Scene(new NullEngine());
    const materials = new ToonMaterials(scene);
    materials.setRig(DAY_RIG);
    const city = new MapCity({ scene, materials, shadow: null, quality: "high", signAtlas: RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene) });
    // Only the water and the terrain under it: the other ground lays no water (`planGround`).
    let id = 1;
    for (const c of LUBLIN_CHUNKS.filter((c) => distanceToBox(ZIELONA.x, ZIELONA.z, c.bounds) < MAP_LOD.high.ground)) {
      city.spawn(id++, terrainView(c) as MapView, { x: 0, y: 0, z: 0 });
      for (const g of c.ground) if (g.surface === "water" || g.surface === "basin") city.spawn(id++, groundView(g) as MapView, { x: 0, y: 0, z: 0 });
    }
    city.flush();
    city.update(1 / 60, ZIELONA, false);
    const water = scene.meshes.filter((m) => m.name.startsWith("map-water-"));
    const drawn = water.filter((m) => m.isEnabled()).map((m) => m.name.slice("map-water-".length)).sort();
    const reach = waterReach(DAY_RIG.fogDensity);
    // Every water mesh drawn reaches into the fog's reach, every one left out lies all beyond it.
    for (const m of water) {
      const b = m.getBoundingInfo().boundingBox;
      const near = distanceToBox(ZIELONA.x, ZIELONA.z, { minX: b.minimumWorld.x, maxX: b.maximumWorld.x, minZ: b.minimumWorld.z, maxZ: b.maximumWorld.z });
      expect(m.isEnabled(), `${m.name} ${near.toFixed(0)} m off`).toBe(near < reach);
    }
    // Czechówka's brooks (cells 1:3, 3:2, 3:3) are out; the pool on Zielona and the fountains nearer are in.
    expect(water.length).toBeGreaterThanOrEqual(6);
    expect(drawn).toEqual(["-1:0", "2:-2", "2:0"]);
  });

  it("keeps a long river whose centre is filed in a far cell where it reaches the eye, and every water without fog", () => {
    const cells = new MapCells(new MapEntries());
    const meshFake = () => {
      let on = false;
      return { setEnabled: (v: boolean) => (on = v), isEnabled: () => on } as unknown as Mesh;
    };
    const far = cells.cellOf("3:0");
    far.dirty = false;
    far.water = meshFake();
    // Its river runs from 30 m off the eye to the cell's own far side, 500 m off.
    far.waterBox = { minX: 30, maxX: 520, minZ: 0, maxZ: 10 };
    const fogged = cells.cellOf("4:0");
    fogged.dirty = false;
    fogged.water = meshFake();
    fogged.waterBox = { minX: 520, maxX: 600, minZ: 0, maxZ: 10 };
    const eye = { x: 0, y: 2, z: 5 };
    streamCells(cells.all.values(), eye, MAP_LOD.high, () => {}, waterReach(DAY_RIG.fogDensity));
    expect(far.water.isEnabled()).toBe(true);
    expect(fogged.water.isEnabled()).toBe(false);
    streamCells(cells.all.values(), eye, MAP_LOD.high, () => {}, waterReach(0));
    expect(fogged.water.isEnabled()).toBe(true);
  });
  it("files no water so far out of its cell that it would go out with that cell's ground while it still shows through the fog (G-1526)", () => {
    // A water piece is filed in the cell of its centroid (`MapCity.spawn`) and goes out with that cell's ground at
    // `lod.ground` from the cell, so a piece reaching `out` metres past its cell goes out `out` metres nearer the eye.
    // The import cuts every ground piece to its chunk (`clipRingToRect`), so on 19.12 the most is 74 m (Czechówka)
    // and on low quality by day, the clearest fog outdoors, what still shows of the water there is 5.2 % of its colour
    // over the terrain's under it. A longer river filed whole in one cell would show it going out: keep it under 6 %.
    const SHOWS = 0.06;
    const lod = MAP_LOD.low.ground;
    let worst = { out: 0, at: "" };
    for (const c of LUBLIN_CHUNKS)
      for (const g of c.ground) {
        if (g.surface !== "water" && g.surface !== "basin") continue;
        const ring = (groundView(g) as MapView & { outline: { x: number; z: number }[] }).outline;
        if (ring.length < 3) continue;
        const cen = centroid(ring);
        const cell = cellBounds(cellKey(cen.x, cen.z));
        const b = boundsOf(ring);
        const out = Math.max(cell.minX - b.minX, b.maxX - cell.maxX, cell.minZ - b.minZ, b.maxZ - cell.maxZ, 0);
        if (out > worst.out) worst = { out, at: `${c.id} ${cellKey(cen.x, cen.z)}` };
      }
    const shows = Math.exp(-(((lod - worst.out) * DAY_RIG.fogDensity) ** 2));
    expect(shows, `${worst.at}: ${worst.out.toFixed(0)} m out of its cell, goes out ${(lod - worst.out).toFixed(0)} m off`).toBeLessThan(SHOWS);
  });
});
