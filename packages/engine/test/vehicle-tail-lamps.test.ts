// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import type { Transform } from "@seki/core";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, VertexBuffer } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { tailVertices } from "../src/renderer/tail-lamps";
import { POSITION_LEVEL } from "../src/renderer/tail-lights";
import { placeTemplate } from "../src/renderer/vehicle-closeups";
import { type VehicleTemplate, vehicleTemplates } from "../src/renderer/vehicle-models";
import type { ShaderMaterial } from "../src/babylon";
import { streetVehicles } from "../src/renderer/vehicle-views";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { CloseUpPools, type LookMember } from "../src/renderer/vehicle-closeup-pools";
import { closeUpTemplate } from "../src/renderer/vehicle-models";

/**
 * The street cars' rear lamps as drawn (ADR-0134 stage 2): the `taillight` glass's vertex alpha is its glow, out by day,
 * dim at night, full braking and standing in a queue; the reversing lamps folded away unless the car goes backwards.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));
const props = mergeCityProps(parseCityProps(bytesOf("vehicle-props.glb")), parseCityProps(bytesOf("vehicles/veh-porsche.glb")));
const along = (s: number, speed = 0): Transform => ({ position: { x: 0, y: 0, z: s }, yaw: 0, pitch: 0, speed: Math.abs(speed) }) as Transform;
const FRAME = 1 / 60;

/** One driving car (and a parked one beside it) at `daylight`, driven by `speedAt(t)` m/s for `seconds`. */
const drive = (daylight: number, seconds: number, speedAt: (t: number) => number, stepped = false) => {
  const scene = new Scene(new NullEngine());
  const city = new CityKit(scene, new ToonMaterials(scene), null, kit, { labels: false });
  city.setProps(props);
  const views = streetVehicles({ scene, kit: () => city, glow: null, eye: () => ({ x: 0, z: -60 }), quality: "high" }, { cameraTargetTransform: null });
  // Its look's near version (60 m off: no close-up), whose glass is on the `taillight` swatch.
  views.spawn(1, { kind: "vehicle", model: "sedan", tint: 0 }, along(0));
  views.spawn(2, { kind: "vehicle", model: "sedan", tint: 8, parked: true }, { ...along(0), position: { x: 4, y: 0, z: 0 } });
  views.setDaylight(daylight);
  let s = 0;
  for (let t = 0; t < seconds; t += FRAME) {
    s += speedAt(t) * FRAME;
    views.move(1, along(s, speedAt(t)));
    views.update(FRAME, false, stepped);
  }
  return scene;
};

/** The vertex alphas of the `taillight` glass of a fleet's mesh (`vehicles` driving, `parked`). */
const tailAlphas = (scene: Scene, fleet: string): number[] => {
  const mesh = scene.getMeshByName(fleet);
  const uvs = mesh?.getVerticesData(VertexBuffer.UVKind);
  const colors = mesh?.getVerticesData(VertexBuffer.ColorKind);
  if (!uvs || !colors) return [];
  return [...tailVertices(Float32Array.from(uvs), kit)].map((v) => colors[v * 4 + 3] ?? -1);
};
const only = (alphas: number[]): number => {
  expect(alphas.length).toBeGreaterThan(0);
  expect(Math.max(...alphas) - Math.min(...alphas)).toBeLessThan(1e-6);
  return alphas[0] ?? -1;
};

describe("the cars' rear lamps as drawn", () => {
  it("finds the taillight glass of the far boxes and of a look (the kit's own sedan has none)", () => {
    const t = vehicleTemplates(kit, "sedan", 0);
    // Two boxes of 24 vertices.
    expect(t?.far.tail?.length).toBe(48);
    expect(t?.near.tail?.length).toBe(0);
    expect(tailAlphas(drive(1, 0.1, () => 0), "vehicles").length).toBeGreaterThan(0);
  });

  it("puts the position lamps out by day, dims them at night; parked cars as built", () => {
    const day = drive(1, 3, () => 10);
    expect(only(tailAlphas(day, "vehicles"))).toBe(0);
    expect(only(tailAlphas(day, "parked"))).toBe(1);
    const night = drive(0, 3, () => 10);
    expect(only(tailAlphas(night, "vehicles"))).toBeCloseTo(POSITION_LEVEL);
  });

  it("lights the stops full braking, by day and at night, and holds them standing in a queue", () => {
    // 12 m/s for 2 s, then 3 m/s² down.
    const braking = (t: number) => (t < 2 ? 12 : Math.max(0, 12 - 3 * (t - 2)));
    expect(only(tailAlphas(drive(1, 2.6, braking), "vehicles"))).toBe(1);
    expect(only(tailAlphas(drive(0, 2.6, braking), "vehicles"))).toBe(1);
    // Stood still from 6 s on: held at 10 s.
    expect(only(tailAlphas(drive(1, 10, braking), "vehicles"))).toBe(1);
    // In a game stepped by hand no speed is read: braking shows the position lamps alone (out by day).
    expect(only(tailAlphas(drive(1, 2.6, braking, true), "vehicles"))).toBe(0);
    // Pulling away at 2 m/s² from 10 s: out by day.
    expect(only(tailAlphas(drive(1, 11.5, (t) => (t < 10 ? braking(t) : 2 * (t - 10))), "vehicles"))).toBe(0);
  });

  it("reads the baked reversing lamps: the last vertices of the looks' near versions and the hovercar's close-up, at the back", () => {
    const cyber = parseCityProps(bytesOf("vehicles/veh-cyber.glb"));
    const cyberHi = parseCityProps(bytesOf("vehicles/veh-cyber-hi.glb"));
    const files = [...["veh-dirty", "veh-suv", "veh-pickup", "veh-garbage"].map((k) => [props, k] as const), [cyber, "veh-cyber"] as const, [cyberHi, "veh-cyber-hi"] as const];
    for (const [file, key] of files) {
      const m = file.models.get(key);
      const [first, count] = m?.reverse ?? [0, 0];
      expect(count, key).toBe(8);
      if (!key.endsWith("-hi")) expect(first + count, key).toBe((m?.positions.length ?? 0) / 3);
      // At its back (parsed, a model's front is -z: the engine turns it round).
      for (let v = first; v < first + count; v++) expect(m?.positions[v * 3 + 2], key).toBeGreaterThan((m?.size.z ?? 0) * 0.4);
    }
    // Not on the phone's versions (each at its budget).
    expect(props.models.get("veh-suv-lite")?.reverse).toBeUndefined();
  });

  it("folds the reversing lamps away unless the car goes backwards", () => {
    // A box with its last four vertices a reversing lamp.
    const positions = Float32Array.from([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, -2, 0.2, 0, -2, 0.2, 0.2, -2, 0, 0.2, -2]);
    const t = { positions, normals: new Float32Array(positions.length), uvs: new Float32Array(16), colors: new Float32Array(32), indices: new Uint32Array(0), vertexCount: 8, reverse: [4, 4] } as VehicleTemplate;
    const out = new Float32Array(24);
    const spread = (): number => Math.hypot(...[0, 1, 2].map((k) => (out[4 * 3 + k] ?? 0) - (out[6 * 3 + k] ?? 0)));
    placeTemplate(t, out, new Float32Array(24), 0, along(5), null, false);
    expect(spread()).toBe(0);
    placeTemplate(t, out, new Float32Array(24), 0, along(5), null, true);
    expect(spread()).toBeGreaterThan(0.2);
  });

  it("dims the glass of the nearest car's close-up (the hovercar's, on the palette) and lights its reversing lamps backwards", () => {
    const scene = new Scene(new NullEngine());
    const high = closeUpTemplate(kit, parseCityProps(bytesOf("vehicles/veh-cyber-hi.glb")), "veh-cyber-hi", "cyber-hover", 0);
    expect(high?.tail?.length).toBeGreaterThan(0);
    if (!high?.tail || !high.reverse) throw new Error("the hovercar's close-up has no rear lamps");
    const pools = new CloseUpPools<LookMember>(scene, "t", null, () => true);
    pools.places = 1;
    const m: LookMember = { transform: along(5), slot: -1, pool: null };
    expect(pools.take(m, "veh-cyber", high, () => new StandardMaterial("m", scene) as unknown as ShaderMaterial)).toBe(true);
    const mesh = scene.getMeshByName("t-hi-veh-cyber");
    const show = (tail: number, backwards: boolean) => {
      pools.place(m, high, along(5), null, { tail, backwards });
      pools.upload(new Vector3(-10, -10, -10), new Vector3(10, 10, 10));
      const colors = mesh?.getVerticesData(VertexBuffer.ColorKind) ?? [];
      const p = mesh?.getVerticesData(VertexBuffer.PositionKind) ?? [];
      const [first, count] = high.reverse ?? [0, 0];
      const last = first + count - 1;
      return {
        alphas: [...(high.tail ?? [])].map((v) => colors[v * 4 + 3]),
        spread: Math.hypot(...[0, 1, 2].map((k) => (p[first * 3 + k] ?? 0) - (p[last * 3 + k] ?? 0))),
      };
    };
    const night = show(POSITION_LEVEL, false);
    expect(new Set(night.alphas)).toEqual(new Set([Math.fround(POSITION_LEVEL)]));
    expect(night.spread).toBe(0);
    const back = show(1, true);
    expect(new Set(back.alphas)).toEqual(new Set([1]));
    expect(back.spread).toBeGreaterThan(0.05);
  });

  it("lets the kit's shader glow a self-lit texel by its vertex alpha (the rear lamps' level)", () => {
    expect(TOON_FRAGMENT).toMatch(/glowLevel = vColor\.a;/);
    expect(TOON_FRAGMENT).toMatch(/color = mix\(color, glowColor \* selfLit, selfLitMask \* glowLevel\);/);
  });
});
