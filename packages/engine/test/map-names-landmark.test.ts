import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { RenderPort, Vec3 } from "@seki/core";
import { ScenerySync, WORLD_SCENERY_CATALOG, groundY, metroStation } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { RawTexture, Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { MapCity, type MapView } from "../src/renderer/mapcity/map-city";
import { namesFocus } from "../src/renderer/metro-ride";

/**
 * #1349, round 2: Nowy Ratusz writes its data name ("Urząd Miasta Lublin") on its portico's
 * nameplate, a landmark's plaque. A cell built while that name had no row has to build its signs
 * again once it has one, whichever way the player came: from the east or off the metro. On the
 * metro the plaques' names are chosen round the destination's platform while the ride lasts, so
 * the arrival builds nothing again.
 */

const START = { x: 319.6, z: -64.9 };
/** By Podzamcze, a kilometre east: Nowy Ratusz's cell is in the rings, its name past `NAME_REACH`. */
const EAST = { x: 1450, z: 0 };
/** The metro's car, far from every district (`CAR_ORIGIN`): the camera's focus during a ride. */
const CAR: Vec3 = { x: 0, y: 0, z: -2600 };
/** Off the train at Brama Krakowska, on Plac Łokietka by Nowy Ratusz: the Old Town's densest names. */
const KANAL = metroStation("kanal").arrival;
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
  /**
   * Renderer frames as `BabylonRenderer.frame` makes them: the scenery round the player (or the
   * rider) at `at`, the flush, the update with the camera's focus and, on a ride, the names' focus
   * on the destination's platform.
   */
  const frames = (n: number, at: { x: number; z: number }, ride: Parameters<typeof namesFocus>[0] = null) => {
    const focus = ride ? CAR : { ...at, y: groundY(at.x, at.z) + 1.7 };
    for (let f = 0; f < n; f++) {
      sync.sync(at, []);
      city.flush();
      city.update(1 / 60, focus, false, null, focus, namesFocus(ride, focus));
    }
  };
  const cells = () => (city as unknown as { cells: Map<string, { names: string[]; dirty: boolean; signsDirty: boolean }> }).cells;
  const ratusz = () => cells().get(RATUSZ_CELL)?.names.includes(RATUSZ) ?? false;
  /** Cells to build again, whole or their signs. */
  const rebuilding = () => [...cells().values()].filter((c) => c.dirty || c.signsDirty).length;
  return { scene, frames, ratusz, rebuilding };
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
    // East again, then the metro to Brama Krakowska: the rider already on its platform, the camera in the car.
    w.frames(6, EAST);
    expect(w.ratusz()).toBe(false);
    w.frames(20, KANAL, { from: "targ", to: "kanal", seconds: 7 });
    expect(w.ratusz()).toBe(true);
    // Off the train: nothing to build again, the plaque stays.
    w.frames(1, KANAL);
    expect(w.rebuilding()).toBe(0);
    w.frames(3, KANAL);
    expect(w.ratusz()).toBe(true);
    w.scene.dispose();
  });
});
