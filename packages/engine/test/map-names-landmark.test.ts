import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { RenderPort, Vec3 } from "@seki/core";
import { ScenerySync, WORLD_SCENERY_CATALOG, groundY } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { RawTexture, Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { MapCity, type MapView, isMapView } from "../src/renderer/mapcity/map-city";

/**
 * #1349, round 2: Nowy Ratusz writes its data name ("Urząd Miasta Lublin") on its portico's
 * nameplate, a landmark's plaque. A cell built while that name had no row has to build its signs
 * again once it has one, whichever way the player came: from the east or off the metro.
 */

const START = { x: 319.6, z: -64.9 };
/** By Podzamcze, a kilometre east: Nowy Ratusz's cell is in the rings, its name past `NAME_REACH`. */
const EAST = { x: 1450, z: 0 };
/** The metro's car, far from every district (`CAR_ORIGIN`): the camera's focus during a ride. */
const CAR: Vec3 = { x: 0, y: 0, z: -2600 };
const RATUSZ = "Urząd Miasta Lublin";
const RATUSZ_CELL = "3:-1";

const world = () => {
  const scene = new Scene(new NullEngine());
  const city = new MapCity({ scene, materials: new ToonMaterials(scene), shadow: null, quality: "high", signAtlas: RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene) });
  const port = {
    spawn: (id, view, t) => {
      if (isMapView(view)) city.spawn(id, view as MapView, t.position);
    },
    despawn: (id) => city.despawn(id),
  } as Partial<RenderPort> as RenderPort;
  const sync = new ScenerySync(port, WORLD_SCENERY_CATALOG);
  /** One renderer frame: the scenery round the player at `at`, the flush, the update with the camera's focus. */
  const frames = (n: number, at: { x: number; z: number }, focus: Vec3 = { ...at, y: groundY(at.x, at.z) + 1.7 }) => {
    for (let f = 0; f < n; f++) {
      sync.sync(at, []);
      city.flush();
      city.update(1 / 60, focus, false, null, focus);
    }
  };
  const ratusz = () => (city as unknown as { cells: Map<string, { names: string[] }> }).cells.get(RATUSZ_CELL)?.names.includes(RATUSZ) ?? false;
  return { scene, frames, ratusz };
};

describe("Nowy Ratusz's nameplate (#1349)", () => {
  it("is on the portico at the start, after the way from the east and off the metro", { timeout: 120_000 }, () => {
    const fresh = world();
    fresh.frames(6, START);
    expect(fresh.ratusz()).toBe(true);
    fresh.scene.dispose();

    // East first, where the name has no row, then over to Plac Łokietka.
    const fromEast = world();
    fromEast.frames(6, EAST);
    expect(fromEast.ratusz()).toBe(false);
    fromEast.frames(6, START);
    expect(fromEast.ratusz()).toBe(true);
    fromEast.scene.dispose();

    // The ride: the rider already on the platform, the camera in the car; then off the train.
    const metro = world();
    metro.frames(6, START, CAR);
    metro.frames(6, START);
    expect(metro.ratusz()).toBe(true);
    metro.scene.dispose();
  });
});
