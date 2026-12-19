// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { VehicleModel } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { type CityProps, kitUvs, mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { closeUpTemplate, vehicleTemplates } from "../src/renderer/vehicle-models";
import { VEHICLE_VARIANTS, pickVariant } from "../src/renderer/vehicle-variants";
import { VehicleViews } from "../src/renderer/vehicle-views";

/**
 * The close-ups of vehicle-props.glb in files of their own (ADR-0131, the user's decision of 18.12: after the
 * Kozioł GT's cabin the props file stood at 98.8% of its limit, which stays): `city/vehicles/<look>-hi.glb`, as
 * the looks' of 4.12, its near model naming it (`closeUp`). The game loads the Kozioł's with the props, in
 * parallel (`main.tsx`): the close-up at hand as before; without it the engine loads it when a Kozioł comes near.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));
const vehicles = parseCityProps(bytesOf("vehicle-props.glb"));
const LOOK_FILES = ["veh-porsche", "veh-datsun", "veh-tessen", "veh-cyber"].map((k) => parseCityProps(bytesOf(`vehicles/${k}.glb`)));
/** The props without the Kozioł's close-up, and with it (as `main.tsx` loads them). */
const lazy = LOOK_FILES.reduce(mergeCityProps, mergeCityProps(parseCityProps(bytesOf("city-props.glb")), vehicles));
const koziolHi = parseCityProps(bytesOf("vehicles/veh-koziol-hi.glb"));
let merged: CityProps | null = null;
/** Merged at the first ask (a close-up left in the props file too fails the test that asks, not the file's load). */
const game = (): CityProps => (merged ??= mergeCityProps(lazy, koziolHi));
/**
 * The close-ups out of vehicle-props.glb and those of ADR-0131 stage 2 (the trolleybus's and the civilian hovercar's,
 * each the near version and a cabin on the palette), together: the Kozioł's 693 308 B today; the trolleybus's some
 * 135 kB (its near 87 kB, up to 1000 triangles inside at 43 B each) and the hovercar's some 265 kB (its near 163 kB,
 * a cabin as the Kozioł's of some 1500 triangles at 65 B each); 1 093 kB with the room of some 135 kB over it.
 */
const CLOSE_UPS_BYTES = 1200 * 1024;

const at = (x: number, z: number) => ({ position: { x, y: 0, z }, yaw: 0, pitch: 0, speed: 0 });
const CASES: readonly { readonly look: string; readonly model: VehicleModel }[] = [
  { look: "veh-porsche", model: "sedan" },
  { look: "veh-datsun", model: "datsun" },
  { look: "veh-koziol", model: "hatchback" },
  { look: "veh-koziol", model: "taxi" },
  { look: "veh-tessen", model: "tessen-hover" },
];

/** The look a parked car near the eye wears close up, once its file is in. */
const wornClose = async (props: CityProps, look: string, model: VehicleModel) => {
  const scene = new Scene(new NullEngine());
  const city = new CityKit(scene, new ToonMaterials(scene), null, kit, { labels: false });
  city.setProps(props);
  const has = (k: string): boolean => kit.models.has(k) || props.models.has(k);
  const seed = [...Array(400).keys()].find((i) => pickVariant(model, i, has)?.key === look)!;
  const closeUps = { url: (name: string) => `vehicles/${name}.glb`, fetch: (url: string) => Promise.resolve(bytesOf(url)) };
  const views = new VehicleViews({ scene, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high", closeUps });
  views.spawn(1, { kind: "vehicle", model, tint: seed, parked: true }, at(0, 5));
  views.update();
  await views.closeUpFiles!.settled();
  views.update();
  const out = { looks: views.stats.closeUpLooks, high: views.stats.high, loaded: views.closeUpFiles!.loaded };
  scene.dispose();
  return out;
};

describe("the close-ups of vehicle-props.glb in files of their own (ADR-0131, 18.12)", () => {
  it("keeps no close-up in vehicle-props.glb: each in its own file with its skin, named by its near model, all within their budget", () => {
    expect([...vehicles.models.keys()].filter((k) => k.endsWith("-hi"))).toEqual([]);
    expect([...(vehicles.skins?.keys() ?? [])]).toEqual([]);
    const named = [vehicles, LOOK_FILES[3]!].flatMap((f) => [...f.models.values()].flatMap((m) => (m.closeUp ? [m.closeUp] : [])));
    expect(named).toEqual(["veh-koziol-hi"]);
    expect(koziolHi.models.get("veh-koziol-hi")!.skin).toBe("veh-koziol");
    expect(koziolHi.skins?.get("veh-koziol")?.glow).not.toBeNull();
    const total = named.reduce((n, k) => n + bytesOf(`vehicles/${k}.glb`).byteLength, 0);
    expect(total).toBeLessThan(CLOSE_UPS_BYTES);
  });

  it("fits the Kozioł's close-up the same on every body it wears, at hand with the props or out of its own file", () => {
    const look = { data: game(), uvs: kitUvs(game(), kit) };
    for (const model of ["sedan", "hatchback", "taxi", "van", "delivery"] as const) {
      const variant = VEHICLE_VARIANTS[model].find((v) => v.key === "veh-koziol")!;
      const paint = variant.paint ?? 2;
      const pair = vehicleTemplates(kit, model, paint, { props: look, variant })!;
      const own = closeUpTemplate(kit, koziolHi, "veh-koziol-hi", model, paint, variant.livery)!;
      expect(pair.high, model).toBeDefined();
      expect(own.skin, model).toBe(pair.high!.skin);
      for (const k of ["positions", "normals", "uvs", "colors", "indices", "wheels", "door"] as const) expect(own[k], `${model} ${k}`).toEqual(pair.high![k]);
      // Without the file at hand: its name, loaded when needed.
      expect(vehicleTemplates(kit, model, paint, { props: { data: lazy, uvs: kitUvs(lazy, kit) }, variant })!.closeUp, model).toBe("veh-koziol-hi");
    }
  });

  it.each(CASES)("wears the $look's close-up on the $model near the eye, as the game loads the files", async ({ look, model }) => {
    const worn = await wornClose(game(), look, model);
    expect(worn.looks).toEqual([look]);
    expect(worn.high).toBe(1);
    // The Kozioł's at hand: no file loaded for it.
    expect(worn.loaded).toEqual(look === "veh-koziol" ? [] : [`${look}-hi`]);
  });

  it("wears the Kozioł's close-up out of its own file when the game has not loaded it with the props", async () => {
    const worn = await wornClose(lazy, "veh-koziol", "hatchback");
    expect(worn).toEqual({ looks: ["veh-koziol"], high: 1, loaded: ["veh-koziol-hi"] });
  });
});
