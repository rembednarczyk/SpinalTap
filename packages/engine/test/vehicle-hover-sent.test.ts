// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { Transform, VehicleModel } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Mesh, Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { Fleet, VEHICLE_LOD } from "../src/renderer/vehicle-fleet";
import { SPARE } from "../src/renderer/vehicle-fleet-buffers";
import { mirrorCard } from "./fixtures/card-mirror";

/**
 * The cars parked in the whole city share one mesh, some 650 of them and 100 MB of vertices: a car that turns near or far
 * as she walks, or bobs on its repulsors (Tessen's patrol car), sends its own to the card, not the city's (ADR-0079, plan
 * `odchudzanie-miasta` stage 4), and the card holds what the fleet wrote whatever comes, goes or changes its version.
 */

const file = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const data = parseCityKit(file("city-kit.glb"));
const props = ["vehicles/veh-tessen.glb", "vehicles/veh-tessen-hi.glb"].map((n) => parseCityProps(file(n))).reduce(mergeCityProps, parseCityProps(file("city-props.glb")));
const NEAR = props.models.get("veh-tessen")!.positions.length / 3;
const at = (x: number, z: number): Transform => ({ position: { x, y: 0, z }, yaw: x, pitch: 0, speed: 0 });

const setup = () => {
  const engine = new NullEngine();
  const card = mirrorCard(engine);
  const scene = new Scene(engine);
  const kit = new CityKit(scene, new ToonMaterials(scene), null, data, { labels: false });
  kit.setProps(props);
  const eye = { x: 0, z: 0 };
  const fleet = new Fleet({ scene, kit: () => kit, glow: null, eye: () => eye, quality: "high", closeUps: null }, "parked", "high");
  const spawn = (id: number, model: VehicleModel, x: number, z: number) => fleet.spawn(id, { kind: "vehicle", model, tint: id, parked: true }, at(x, z));
  /** A frame, and the vertices it sent (a position and a normal each); every mesh drawn is on the card as the fleet wrote it. */
  const frame = (): number => {
    card.floats = 0;
    fleet.update(kit, eye, 1 / 60);
    const sent = card.floats / 6;
    for (const mesh of scene.meshes as Mesh[]) {
      if (!mesh.isEnabled()) continue;
      for (const kind of ["position", "normal"]) {
        const wrote = mesh.getVerticesData(kind, false, false) as Float32Array;
        const held = card.of(mesh, kind);
        expect(held.length).toBe(wrote.length);
        const off = held.findIndex((x, i) => x !== wrote[i]);
        if (off >= 0) throw new Error(`${mesh.name}: ${kind} ${off} not sent`);
      }
    }
    return sent;
  };
  return { fleet, spawn, frame, eye, scene };
};

describe("a car written in a fleet's shared mesh (ADR-0079, stage 4)", () => {
  it("parked, sends its near and its far version alone when it turns from one to the other as she walks off", () => {
    const { spawn, frame, fleet, eye, scene } = setup();
    // Thirteen in a row, the first a metre within the near version's distance.
    for (let i = 0; i < 13; i++) spawn(i + 1, "sedan", i * -5, 0);
    eye.x = -VEHICLE_LOD.high.near + 1;
    frame();
    expect(fleet.stats).toMatchObject({ near: 13, far: 0 });
    expect(frame()).toBe(0);
    eye.x -= 2;
    const sent = frame();
    expect(fleet.stats).toMatchObject({ near: 12, far: 1 });
    // Both its versions, the one folded and the one written: its part of the buffer.
    expect(sent).toBe(scene.getMeshByName("parked")!.getTotalVertices() / (13 + SPARE.cars));
    expect(frame()).toBe(0);
  });

  it("bobbing, sends its own each frame, near and in its close-up's place, and the row that stands sends none", () => {
    const { spawn, frame, fleet, eye, scene } = setup();
    for (let i = 1; i <= 12; i++) spawn(i, "sedan", i * 4, 8);
    frame();
    expect(frame()).toBe(0);
    spawn(20, "tessen-hover", 60, 0);
    frame();
    expect(fleet.stats).toMatchObject({ parked: 13, high: 0 });
    expect([frame(), frame()]).toEqual([NEAR, NEAR]);
    eye.x = 58;
    frame();
    expect(fleet.stats.high).toBe(1);
    // One place of the pool's twelve.
    const place = scene.getMeshByName("parked-hi-veh-tessen")!.getTotalVertices() / VEHICLE_LOD.high.high;
    expect(place).toBeGreaterThan(NEAR);
    expect([frame(), frame()]).toEqual([place, place]);
  });

  it("the card holds what the fleet wrote as cars come, go, leave the range and wear their versions in turn", () => {
    const { spawn, frame, fleet, eye } = setup();
    for (let i = 1; i <= 8; i++) spawn(i, i % 4 === 0 ? "tessen-hover" : "sedan", i * 20, 0);
    const seen = new Set<string>();
    for (let f = 0; f < 160; f++) {
      eye.x = Math.sin(f / 25) * 420;
      if (f === 60) fleet.despawn(4);
      if (f === 90) spawn(9, "tessen-hover", 30, 5);
      frame();
      const { near, far, high, meshes } = fleet.stats;
      seen.add(`${near > 0}${far > 0}${high > 0}${meshes > 0}`);
    }
    // All near, all far, some of each, a close-up, and none at all.
    expect(seen.size).toBeGreaterThanOrEqual(4);
    expect(seen).toContain("falsefalsefalsefalse");
  });
});
