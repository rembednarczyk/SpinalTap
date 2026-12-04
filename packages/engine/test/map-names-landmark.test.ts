import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { RenderPort, Vec3 } from "@seki/core";
import { ScenerySync, WORLD_SCENERY_CATALOG, groundY } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { RawTexture, Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { MapCity, type MapView } from "../src/renderer/mapcity/map-city";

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

/**
 * One city streamed by the scenery's rings, its buildings only: the plaques' names come from them,
 * and the ground (nearly 9 in 10 of a cell's build) and the furniture would only make it slow.
 */
const world = () => {
  const scene = new Scene(new NullEngine());
  const city = new MapCity({ scene, materials: new ToonMaterials(scene), shadow: null, quality: "high", signAtlas: RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene) });
  const port = {
    spawn: (id, view, t) => {
      if (view.kind === "building") city.spawn(id, view as MapView, t.position);
    },
    despawn: (id) => city.despawn(id),
  } as Partial<RenderPort> as RenderPort;
  const sync = new ScenerySync(port, WORLD_SCENERY_CATALOG);
  /** Renderer frames: the scenery round the player at `at`, the flush, the update with the camera's focus. */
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
  it("is on the portico at the start, after the way from the east and off the metro", () => {
    const w = world();
    w.frames(6, START);
    expect(w.ratusz()).toBe(true);
    // East, where the name has no row (its cell stays in the rings), then back to Plac Łokietka.
    w.frames(6, EAST);
    expect(w.ratusz()).toBe(false);
    w.frames(6, START);
    expect(w.ratusz()).toBe(true);
    // The ride: the rider already on the platform, the camera in the car; then off the train.
    w.frames(6, START, CAR);
    expect(w.ratusz()).toBe(false);
    w.frames(6, START);
    expect(w.ratusz()).toBe(true);
    w.scene.dispose();
  });
});
