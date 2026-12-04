// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { CloseUpFiles } from "../src/renderer/vehicle-closeup-files";
import { CLOSE_UP_IDLE } from "../src/renderer/vehicle-closeup-pools";
import { VehicleViews } from "../src/renderer/vehicle-views";

/**
 * The looks with files of their own (ADR-0058, user's decision of 4.12 "option 3"): a look's close-up
 * `<look>-hi.glb` loaded when a car of the look comes near and let go with the last; a pool of
 * close-ups per look, the places shared.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));
const vehicleBytes = bytesOf("vehicle-props.glb");
const props = mergeCityProps(parseCityProps(bytesOf("city-props.glb")), parseCityProps(vehicleBytes));
const at = (x: number, z: number) => ({ position: { x, y: 0, z }, yaw: 0, pitch: 0, speed: 0 });

describe("the looks' close-ups in files of their own (4.12)", () => {
  it("loads a file at its first ask, lets it go with its last user, and does not ask again for one that failed", async () => {
    const asked: string[] = [];
    let fail = false;
    const gone: string[] = [];
    const files = new CloseUpFiles(
      (n) => n,
      (n) => gone.push(n),
      (url) => {
        asked.push(url);
        return fail ? Promise.reject(new Error("404")) : Promise.resolve(vehicleBytes);
      },
    );
    const [a, b] = [{}, {}];
    expect(files.get("veh-cyber-hi", a)).toBeNull();
    expect(files.get("veh-cyber-hi", b)).toBeNull();
    await files.settled();
    expect(asked).toEqual(["veh-cyber-hi"]);
    expect(files.get("veh-cyber-hi", a)?.models.has("veh-cyber-hi")).toBe(true);
    files.release("veh-cyber-hi", a);
    expect(files.loaded).toEqual(["veh-cyber-hi"]);
    files.release("veh-cyber-hi", b);
    expect(files.loaded).toEqual([]);
    expect(gone).toEqual(["veh-cyber-hi"]);
    fail = true;
    expect(files.get("veh-cyber-hi", a)).toBeNull();
    await files.settled();
    expect(files.get("veh-cyber-hi", a)).toBeNull();
    files.release("veh-cyber-hi", a);
    expect(files.get("veh-cyber-hi", a)).toBeNull();
    expect(asked).toEqual(["veh-cyber-hi", "veh-cyber-hi"]);
  });

  it("lays a look's pool out at its first car near, keeps a taken car in it at the wheel, and lets the parked pool go after a while", () => {
    const scene = new Scene(new NullEngine());
    const city = new CityKit(scene, new ToonMaterials(scene), null, kit, { labels: false });
    city.setProps(props);
    const views = new VehicleViews({ scene, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high" });
    views.spawn(1, { kind: "vehicle", model: "hatchback", tint: 7, parked: true }, at(0, 5));
    views.update(1 / 60);
    expect(views.stats.closeUpLooks).toEqual(["veh-cyber"]);
    const skin = views.closeUpMaterial("veh-cyber", false)!;
    expect(skin).toBe(city.skinMaterial("veh-cyber"));
    // Broken into: the parked car goes, hers comes in its place; the same look's pool and skin in the driving fleet.
    views.despawn(1);
    views.spawn(2, { kind: "vehicle", model: "hatchback", tint: 7 }, at(0, 5));
    views.update(1 / 60);
    expect(views.closeUpMaterial("veh-cyber", true)).toBe(skin);
    expect(scene.getMeshByName("vehicles-hi-veh-cyber")!.material).toBe(skin);
    for (let i = 0; i < CLOSE_UP_IDLE + 2; i++) views.update(1);
    expect(views.closeUpMaterial("veh-cyber", false)).toBeNull();
    expect(scene.getMeshByName("parked-hi-veh-cyber")).toBeNull();
    expect(views.closeUpMaterial("veh-cyber", true)).toBe(skin);
    expect(views.stats.closeUpBytes).toBeGreaterThan(0);
  });
});
