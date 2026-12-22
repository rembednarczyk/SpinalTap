// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { pickVariant } from "../src/renderer/vehicle-variants";
import { type ChaseCamera, streetVehicles } from "../src/renderer/vehicle-views";

/**
 * The renderer's link from its camera to the street's fleets (`streetVehicles`, as `BabylonRenderer` makes
 * them): the car the camera chases, hers at the wheel, keeps its look's close-up when a car of another look
 * passes nearer the camera (PR #1347, the verifier's probe). The fleets' own tests hand them a `chase` of
 * their own, so a renderer whose `chase` answered null stayed green.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));
const props = mergeCityProps(mergeCityProps(parseCityProps(bytesOf("city-props.glb")), mergeCityProps(parseCityProps(bytesOf("vehicle-props.glb")), parseCityProps(bytesOf("vehicles/veh-koziol-hi.glb")))), parseCityProps(bytesOf("vehicles/veh-porsche.glb")));
const has = (k: string): boolean => kit.models.has(k) || props.models.has(k);
const porsche = [...Array(200).keys()].find((i) => pickVariant("sedan", i, has)?.key === "veh-porsche")!;
const at = (x: number, z: number) => ({ position: { x, y: 0, z }, yaw: 0, pitch: 0, speed: 0 });

/** Her Porsche 6.2 m ahead of the camera, a taxi (the sports car's look) passing 3.5 m off it; the look worn. */
const worn = async (target: Transform | null): Promise<string[]> => {
  const scene = new Scene(new NullEngine());
  const city = new CityKit(scene, new ToonMaterials(scene), null, kit, { labels: false });
  city.setProps(props);
  const camera: ChaseCamera = { cameraTargetTransform: target };
  const views = streetVehicles({ scene, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high", closeUps: { url: (n) => `vehicles/${n}.glb`, fetch: (u) => Promise.resolve(bytesOf(u)) } }, camera);
  views.spawn(1, { kind: "vehicle", model: "sedan", tint: porsche }, at(0, 6.2));
  views.update(1 / 60);
  await views.closeUpFiles!.settled();
  views.update(1 / 60);
  views.spawn(2, { kind: "vehicle", model: "taxi", tint: 0 }, at(3.5, 0));
  for (let i = 0; i < 3; i++) views.update(1 / 60);
  return ["veh-porsche", "veh-koziol"].filter((l) => scene.getMeshByName(`vehicles-hi-${l}`)?.isEnabled());
};

describe("the renderer's street vehicles chase the camera's car (4.12)", () => {
  it("keeps her car's close-up while she sits at its wheel, and the nearest look's once she is on foot", async () => {
    expect(await worn({ ...at(0, 6.2), seat: "driver" }), "at the wheel").toEqual(["veh-porsche"]);
    // On foot beside it (or with no figure followed): the taxi nearer the camera takes the places.
    expect(await worn(at(0, 6.2)), "on foot").toEqual(["veh-koziol"]);
    expect(await worn(null), "no figure").toEqual(["veh-koziol"]);
  });
});
