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
 * parallel (`city-prop-files.ts`): the close-up at hand as before; without it the engine loads it when a Kozioł comes near.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));
const vehicles = parseCityProps(bytesOf("vehicle-props.glb"));
const LOOK_FILES = ["veh-porsche", "veh-datsun", "veh-tessen", "veh-cyber"].map((k) => parseCityProps(bytesOf(`vehicles/${k}.glb`)));
/** The props without the Kozioł's close-up, and with it (as `city-prop-files.ts` lists them). */
const lazy = LOOK_FILES.reduce(mergeCityProps, mergeCityProps(parseCityProps(bytesOf("city-props.glb")), vehicles));
const koziolHi = parseCityProps(bytesOf("vehicles/veh-koziol-hi.glb"));
let merged: CityProps | null = null;
/** Merged at the first ask (a close-up left in the props file too fails the test that asks, not the file's load). */
const game = (): CityProps => (merged ??= mergeCityProps(lazy, koziolHi));
/**
 * The close-ups out of vehicle-props.glb and those of ADR-0131 stage 2 (the trolleybus's and the civilian hovercar's,
 * each the near version and an inside on the palette), together: the Kozioł's 693 308 B, the trolleybus's 132 696 B
 * (903 triangles inside) and the hovercar's 281 512 B (1901, its roof and the shell behind its bulkhead lined, G-1624,
 * its canopy's frame and the shell behind it to 2 m and ahead of its firewall too, G-1627, its canopy's flanks glass
 * and its hood's top lined, G-1636, its windscreen glass, G-1643, its near version's windows glass, G-1639; 223 600 B
 * before): 1 107 516 B, 90.1% (the estimate of 18.12: 1 093 kB).
 */
const CLOSE_UPS_BYTES = 1200 * 1024;

const at = (x: number, z: number) => ({ position: { x, y: 0, z }, yaw: 0, pitch: 0, speed: 0 });
const CASES: readonly { readonly look: string; readonly model: VehicleModel }[] = [
  { look: "veh-porsche", model: "sedan" },
  { look: "veh-datsun", model: "datsun" },
  { look: "veh-koziol", model: "hatchback" },
  { look: "veh-koziol", model: "taxi" },
  { look: "veh-tessen", model: "tessen-hover" },
  // ADR-0131 stage 2: on the palette, the near version with an inside (they never park: driving below too).
  { look: "veh-trolleybus", model: "trolleybus" },
  { look: "veh-cyber", model: "cyber-hover" },
];
/** The close-ups of stage 2 on the palette, out of their own files. */
const PALETTE: readonly { readonly look: string; readonly model: VehicleModel }[] = CASES.slice(-2);

/** The look a car near the eye (parked, or driving) wears close up, once its file is in. */
const wornClose = async (props: CityProps, look: string, model: VehicleModel, parked = true) => {
  const scene = new Scene(new NullEngine());
  const city = new CityKit(scene, new ToonMaterials(scene), null, kit, { labels: false });
  city.setProps(props);
  const has = (k: string): boolean => kit.models.has(k) || props.models.has(k);
  const seed = [...Array(400).keys()].find((i) => pickVariant(model, i, has)?.key === look)!;
  const closeUps = { url: (name: string) => `vehicles/${name}.glb`, fetch: (url: string) => Promise.resolve(bytesOf(url)) };
  const views = new VehicleViews({ scene, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high", closeUps });
  views.spawn(1, { kind: "vehicle", model, tint: seed, ...(parked ? { parked: true as const } : {}) }, at(0, 5));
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
    expect(named).toEqual(["veh-koziol-hi", "veh-trolleybus-hi", "veh-cyber-hi"]);
    expect(koziolHi.models.get("veh-koziol-hi")!.skin).toBe("veh-koziol");
    expect(koziolHi.skins?.get("veh-koziol")?.glow).not.toBeNull();
    // The trolleybus's and the hovercar's on the kit's palette: no skin of their own.
    for (const { look } of PALETTE) {
      const file = parseCityProps(bytesOf(`vehicles/${look}-hi.glb`));
      expect(file.models.get(`${look}-hi`)!.skin, look).toBeUndefined();
      expect(file.skins, look).toBeUndefined();
    }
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

  it.each(PALETTE)("wears the $look's close-up on the $model driving near the eye, as the other looks", async ({ look, model }) => {
    const worn = await wornClose(game(), look, model, false);
    expect(worn).toEqual({ looks: [look], high: 1, loaded: [`${look}-hi`] });
  });

  // Out of its own file, the close-up is drawn as the near version is: the trolleybus's livery on its swatches and its
  // roof's gear and booms, the street's paint on the hovercar's.
  it.each(PALETTE)("fits the $look's close-up out of its own file as it would out of the props", ({ look, model }) => {
    const hi = parseCityProps(bytesOf(`vehicles/${look}-hi.glb`));
    const props = mergeCityProps(game(), hi);
    const variant = VEHICLE_VARIANTS[model].find((v) => v.key === look)!;
    for (const paint of [0, 3]) {
      const pair = vehicleTemplates(kit, model, paint, { props: { data: props, uvs: kitUvs(props, kit) }, variant })!;
      const own = closeUpTemplate(kit, hi, `${look}-hi`, model, paint, variant.livery)!;
      for (const k of ["positions", "normals", "uvs", "colors", "indices"] as const) expect(own[k], `${look} ${paint} ${k}`).toEqual(pair.high![k]);
    }
  });

  it("wears the Kozioł's close-up out of its own file when the game has not loaded it with the props", async () => {
    const worn = await wornClose(lazy, "veh-koziol", "hatchback");
    expect(worn).toEqual({ looks: ["veh-koziol"], high: 1, loaded: ["veh-koziol-hi"] });
  });
});
