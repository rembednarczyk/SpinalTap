// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import type { CarWheelPose, Transform } from "@seki/core";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, VertexBuffer } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { tailVertices } from "../src/renderer/tail-lamps";
import { streetVehicles } from "../src/renderer/vehicle-views";

/**
 * The car she drives as drawn (ADR-0134 stage 4): its stops off her brake, not off its motion (a street car standing
 * holds its stops, hers on no brake does not; hers braking at a steady speed lights them), its indicators off her stalk,
 * out once her car has turned toward their side and her front wheels have come back, and on a load.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));
const props = mergeCityProps(parseCityProps(bytesOf("vehicle-props.glb")), parseCityProps(bytesOf("vehicles/veh-porsche.glb")));
const wheel = (steer: number): CarWheelPose => ({ rolled: 0, steer, lift: 0 });
const at = (z: number, speed: number, steer = 0, yaw = 0): Transform =>
  ({ position: { x: 0, y: 0, z }, yaw, pitch: 0, speed, wheels: [wheel(steer), wheel(steer), wheel(0), wheel(0)] }) as Transform;
const FRAME = 1 / 60;

/** Her car (1) and a street car (2) beside it, by day; 60 m off, so the near version's glass carries the stops. */
const street = () => {
  const scene = new Scene(new NullEngine());
  const city = new CityKit(scene, new ToonMaterials(scene), null, kit, { labels: false });
  city.setProps(props);
  const views = streetVehicles({ scene, kit: () => city, glow: null, eye: () => ({ x: 0, z: -60 }), quality: "high" }, { cameraTargetTransform: null });
  views.spawn(1, { kind: "vehicle", model: "sedan", tint: 0 }, at(0, 0));
  views.setDaylight(1);
  return { scene, views };
};

/** The `taillight` glass's vertex alphas of the driving fleet's mesh. */
const tailAlphas = (scene: Scene): number[] => {
  const mesh = scene.getMeshByName("vehicles");
  const uvs = mesh?.getVerticesData(VertexBuffer.UVKind);
  const colors = mesh?.getVerticesData(VertexBuffer.ColorKind);
  if (!uvs || !colors) return [];
  return [...tailVertices(Float32Array.from(uvs), kit)].map((v) => colors[v * 4 + 3] ?? -1);
};
const level = (scene: Scene): number => {
  const a = tailAlphas(scene);
  expect(a.length).toBeGreaterThan(0);
  return Math.max(...a);
};

describe("the lamps of the car she drives, drawn (ADR-0134 stage 4)", () => {
  it("lights her stops on her brake, not on her car standing, and on her brake at a steady speed", () => {
    const { scene, views } = street();
    for (let i = 0; i < 30; i++) views.update(FRAME);
    // A street car standing holds its stops (`stopLit`): read off the motion, hers would too.
    expect(level(scene)).toBe(1);
    views.own.set({ id: 1, braking: false, reversing: false }, 0);
    views.update(FRAME);
    expect(level(scene)).toBe(0);
    let z = 0;
    for (let i = 0; i < 60; i++) {
      z += 10 * FRAME;
      views.move(1, at(z, 10));
      views.own.set({ id: 1, braking: i >= 30, reversing: false }, 0);
      views.update(FRAME);
      // At a steady 10 m/s the motion reads no braking: only her pedal lights them.
      expect(level(scene)).toBe(i >= 30 ? 1 : 0);
    }
  });

  it("puts her indicator out on a load, though the game loaded seats her in a car of the same id", () => {
    const { views } = street();
    views.own.set({ id: 1, braking: false, reversing: false }, -1);
    views.update(FRAME);
    expect(views.indicators.drawn).toBe(1);
    // A load: every view cleared (`RenderPort.clear`), her car back under the same entity id, no press since.
    views.clear();
    views.spawn(1, { kind: "vehicle", model: "sedan", tint: 0 }, at(0, 0));
    views.own.set({ id: 1, braking: false, reversing: false }, 0);
    views.update(FRAME);
    expect(views.own.hand.side).toBe(0);
    expect(views.indicators.drawn).toBe(0);
  });

  it("flashes her indicator off the stalk and puts it out after her wheels turned and came back", () => {
    const { views } = street();
    views.own.set({ id: 1, braking: false, reversing: false }, -1);
    views.update(FRAME);
    expect(views.indicators.drawn).toBe(1);
    // A turn to the left (her heading falls past 0.6 rad) and the wheels back over 3.1 m: out.
    views.move(1, at(0, 5, 0.3, -0.8));
    views.update(FRAME);
    views.move(1, at(3.1, 5, 0, -1.57));
    views.update(FRAME);
    expect(views.indicators.drawn).toBe(0);
    expect(views.own.hand.side).toBe(0);
    // Her stalk again, then the second press: out.
    views.own.set({ id: 1, braking: false, reversing: false }, 1);
    views.update(FRAME);
    expect(views.indicators.drawn).toBe(1);
    views.own.set({ id: 1, braking: false, reversing: false }, 1);
    views.update(FRAME);
    expect(views.indicators.drawn).toBe(0);
  });
});
