// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import type { Transform } from "@seki/core";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import type { PointLightDef } from "../src/npr/lighting";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { BEAM_LENGTH, BEAM_PITCH, BEAM_RADIUS, HEADLIGHT_CARS, POOL_LENGTH, VERTS_PER_CAR, headlightBuffers, poolAlpha, writeHeadlights } from "../src/renderer/vehicle-headlight-plan";
import { HEADLIGHT_LIGHT_KEY, VehicleHeadlights } from "../src/renderer/vehicle-headlights";
import { streetVehicles } from "../src/renderer/vehicle-views";

/**
 * The street's cars' headlights (ADR-0134 stage 1, after PodRcr's): no beams by day, beams, pools and one point light at
 * night for the nearest few, a roof's dark lighting them by day, parked cars dark.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));
const props = mergeCityProps(parseCityProps(bytesOf("vehicle-props.glb")), parseCityProps(bytesOf("vehicles/veh-porsche.glb")));
const at = (x: number, z: number, yaw = 0) => ({ position: { x, y: 0, z }, yaw, pitch: 0, speed: 0 });

/** A street of `n` driving cars 8 m apart ahead of the camera and two parked beside it, `roof` over some. */
const street = (n: number, roof: (x: number, z: number) => boolean = () => false) => {
  const scene = new Scene(new NullEngine());
  const city = new CityKit(scene, new ToonMaterials(scene), null, kit, { labels: false });
  city.setProps(props);
  const lights = new Map<string, PointLightDef>();
  const views = streetVehicles(
    {
      scene, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high",
      roofOver: (x, _y, z) => roof(x, z),
      light: (key, l) => (l ? lights.set(key, l) : lights.delete(key)),
    },
    { cameraTargetTransform: null },
  );
  for (let i = 0; i < n; i++) views.spawn(i + 1, { kind: "vehicle", model: "sedan", tint: i }, at(0, 5 + i * 8));
  views.spawn(100, { kind: "vehicle", model: "sedan", tint: 3, parked: true }, at(4, 3));
  views.spawn(101, { kind: "vehicle", model: "sedan", tint: 5, parked: true }, at(-4, 3));
  return { views, lights };
};

describe("the cars' headlights", () => {
  it("draws no beam, pool or point light by day", () => {
    const { views, lights } = street(6);
    views.setDaylight(1);
    views.update(1 / 60, true);
    expect(views.headlights.drawn).toBe(0);
    expect(lights.size).toBe(0);
  });

  it("lights the nearest few at night, two beams and a pool each, and one point light ahead of the nearest", () => {
    const { views, lights } = street(20);
    views.setDaylight(0.1);
    views.update(1 / 60, true);
    const max = HEADLIGHT_CARS.high;
    // 20 cars out to 157 m: the nearest `max` within the near level of detail (90 m: 11 of them) get beams.
    expect(views.headlights.drawn).toBe(Math.min(max, 11));
    // Parked cars stay dark.
    expect(views.headlights.isOn(100)).toBe(false);
    expect(views.headlights.isOn(1)).toBe(true);
    const l = lights.get(HEADLIGHT_LIGHT_KEY);
    expect(l).toBeDefined();
    // Ahead of the nearest car (at z 5, facing +z), low over the road.
    expect(l!.position.z).toBeGreaterThan(5 + 2);
    expect(l!.position.z).toBeLessThan(5 + 2.5 + 8);
    expect(l!.intensity).toBeGreaterThan(1);
  });

  it("comes in lit at night (a save loaded: no street flashing at once), flashes at dusk and goes out at dawn", () => {
    const { views, lights } = street(2);
    views.setDaylight(0.1);
    views.update(1 / 60);
    expect(views.headlights.drawn).toBe(2);
    expect(lights.get(HEADLIGHT_LIGHT_KEY)?.intensity).toBeCloseTo(1.3);
    views.setDaylight(1);
    for (let i = 0; i < 4 * 60; i++) views.update(1 / 60);
    expect(views.headlights.drawn).toBe(0);
    // Dusk over cars already in view: each one's start, the flash (0.8 of the light) first.
    views.setDaylight(0.1);
    views.update(1 / 60);
    expect(lights.get(HEADLIGHT_LIGHT_KEY)?.intensity).toBeCloseTo(0.8 * 1.3);
    views.setDaylight(1);
    for (let i = 0; i < 4 * 60; i++) views.update(1 / 60);
    expect(views.headlights.drawn).toBe(0);
    expect(lights.size).toBe(0);
  });

  it("lights a car under a roof by day", () => {
    const { views } = street(4, (_x, z) => z > 10 && z < 16);
    views.setDaylight(1);
    views.update(1 / 60, true);
    expect([1, 2, 3, 4].map((id) => views.headlights.isOn(id))).toEqual([false, true, false, false]);
    expect(views.headlights.drawn).toBe(1);
  });

  it("gives no point light with the eye under a roof (the shader's lights shine through walls, G-263)", () => {
    const { views, lights } = street(3, () => true);
    views.setDaylight(0);
    views.update(1 / 60, true);
    expect(views.headlights.drawn).toBe(3);
    expect(lights.size).toBe(0);
  });

  it("puts a beam at each lamp along the car's axis, a little down, and a short pool from the bumper; a car gone folds", () => {
    const out = headlightBuffers(2);
    const car = { transform: at(10, 20, Math.PI / 2), lamps: [{ x: -0.6, y: 0.6, z: 2 }, { x: 0.6, y: 0.6, z: 2 }], width: 1.82, level: 1 };
    expect(writeHeadlights([car, car], { x: 0, y: 2, z: 0 }, out)).toBe(2);
    const p = (v: number) => [out.positions[v * 3]!, out.positions[v * 3 + 1]!, out.positions[v * 3 + 2]!];
    const mean = (from: number, n: number) => [0, 1, 2].map((k) => Array.from({ length: n }, (_, i) => p(from + i)[k]!).reduce((a, b) => a + b, 0) / n);
    // Facing +x (yaw π/2): the first cone's glass ring round the lamp at x 12, its end ring 18 m along +x and down by its pitch.
    const [gx, gy, gz] = mean(0, 12);
    expect(gx).toBeCloseTo(12);
    expect(gy).toBeCloseTo(0.6);
    expect(Math.abs(gz! - 20)).toBeCloseTo(0.6);
    const [ex] = mean(5 * 12, 12);
    expect(ex! - gx!).toBeCloseTo(BEAM_LENGTH * Math.cos(BEAM_PITCH));
    // Its top line runs down by the pitch; its underside lies on the wheels' plane a little over it (G-1683).
    const top = (ring: number) => p(ring * 12 + 3)[1]!;
    expect(top(5) - top(0)).toBeCloseTo(-BEAM_LENGTH * Math.sin(BEAM_PITCH) + BEAM_RADIUS * (1 - 0.08) * Math.cos(BEAM_PITCH));
    for (let v = 0; v < 2 * 72; v++) {
      expect(p(v)[1]).toBeGreaterThanOrEqual(0.02 - 1e-6);
      expect(out.uvs2[v * 2 + 1]).toBeGreaterThanOrEqual(0.02 - 1e-6);
    }
    // The pool from the bumper (the lamps' line, x 12) on, 6 m long (no more than 6.5), 0.04 over the wheels' plane.
    const corner = (i: number) => p(2 * 72 + i);
    expect(corner(0)[0]).toBeCloseTo(12);
    expect(corner(3)[0]! - corner(0)[0]!).toBeCloseTo(POOL_LENGTH);
    expect(POOL_LENGTH).toBeLessThanOrEqual(6.5);
    for (let i = 0; i < 4; i++) expect(corner(i)[1]).toBeCloseTo(0.04);
    // One car the next frame: the second folds to a point.
    expect(writeHeadlights([car], { x: 0, y: 2, z: 0 }, out, 2)).toBe(1);
    expect(out.positions.subarray(VERTS_PER_CAR * 3).every((v) => v === 0)).toBe(true);
  });

  it("fades the pool out to its far edge and its sides, brightest near the bumper", () => {
    expect(poolAlpha(0, 0.5)).toBe(0);
    expect(poolAlpha(0.5, -0.3)).toBe(0);
    expect(poolAlpha(0, -0.35)).toBeGreaterThan(0.9);
    const along = [-0.35, -0.2, 0, 0.2, 0.4, 0.5].map((w) => poolAlpha(0, w));
    for (let i = 1; i < along.length; i++) expect(along[i]).toBeLessThan(along[i - 1]!);
  });
});

/** Every beam's and the pool's vertex of a car's light (its glares turn to the eye), from `out`. */
const lightOf = (out: ReturnType<typeof headlightBuffers>) => Array.from({ length: 2 * 72 + 4 }, (_, v) => [out.positions[v * 3]!, out.positions[v * 3 + 1]!, out.positions[v * 3 + 2]!] as const);

describe("the cars' headlights rigid with the car (decision of 19.12)", () => {
  it("moves and turns the beams and the pool with the car, its tilt on its springs too, without changing their shape", () => {
    const lamps = [{ x: -0.6, y: 0.65, z: 2 }, { x: 0.6, y: 0.65, z: 2 }];
    const shape = (transform: Transform) => {
      const out = headlightBuffers(1);
      writeHeadlights([{ transform, lamps, width: 1.82, level: 1 }], { x: 0, y: 2, z: 0 }, out);
      return lightOf(out);
    };
    const a = shape(at(0, 0));
    const b = shape({ position: { x: 31, y: -4.5, z: -12 }, yaw: 2.2, pitch: 0, speed: 9, tilt: { pitch: -0.08, roll: 0.05 } });
    // Every distance between two of its vertices kept: no vertex moves on its own.
    let worst = 0;
    for (let i = 0; i < a.length; i += 3)
      for (let j = i + 1; j < a.length; j += 5) worst = Math.max(worst, Math.abs(Math.hypot(a[i]![0] - a[j]![0], a[i]![1] - a[j]![1], a[i]![2] - a[j]![2]) - Math.hypot(b[i]![0] - b[j]![0], b[i]![1] - b[j]![1], b[i]![2] - b[j]![2])));
    expect(worst).toBeLessThan(1e-4);
    // The pool's middle: 2 + 3 m ahead along the heading, nose up by 0.08 (its pitch's negative), 0.04 over the wheels.
    const mid = (l: typeof a) => [0, 1, 2].map((k) => (l[144]![k]! + l[146]![k]!) / 2);
    const [mx, my, mz] = mid(b);
    expect(mx).toBeCloseTo(31 + Math.sin(2.2) * 5 * Math.cos(0.08) - 0.04 * Math.sin(0.08) * Math.sin(2.2), 1);
    expect(mz).toBeCloseTo(-12 + Math.cos(2.2) * 5 * Math.cos(0.08), 1);
    expect(my).toBeCloseTo(-4.5 + 5 * Math.sin(0.08) + 0.04, 2);
  });

  it("goes with the car without a jump over a bridge's end, a humpbacked deck and backing up a ramp", () => {
    // The roads of the verifier's probes (round 5 of #1894), the car's height on them each 0.25 m: what jumps is only
    // what the car does, as no road is read.
    const roads: [string, (z: number) => number, number][] = [
      ["a deck's end, the road on down 15%", (z) => (z < 60 ? 0 : -0.15 * (z - 60)), 0],
      ["a humpbacked deck, 12%", (z) => Math.max(0, Math.min(3.6, 0.12 * z, 0.12 * (80 - z))), 0],
      ["backing up a ramp, 8%", (z) => 0.08 * Math.max(0, Math.min(60, z)), Math.PI],
    ];
    for (const [name, road, yaw] of roads) {
      const lights = new VehicleHeadlights(new Scene(new NullEngine()), 1, null, null);
      lights.setDaylight(0);
      let prev: (readonly [number, number, number])[] | null = null;
      let prevY = 0;
      let jump = 0;
      for (let z = -10; z <= 100; z += 0.25) {
        const transform = { position: { x: 1.75, y: road(z), z }, yaw, pitch: 0, speed: 14 };
        lights.update([{ id: 7, transform, lamps: [{ x: -0.6, y: 0.65, z: 2 }, { x: 0.6, y: 0.65, z: 2 }], width: 1.82 }], {
          eye: { x: 1.75, y: road(z) + 3, z: z - 6 }, dt: z === -10 ? null : 0.25 / 14, max: 1, reach: 90, fog: 0, chased: null, indoors: false,
        });
        const now = lightOf(lights.vertices);
        if (prev) for (let v = 0; v < now.length; v++) jump = Math.max(jump, Math.abs(now[v]![1] - prev[v]![1] - (road(z) - prevY)));
        prev = now;
        prevY = road(z);
      }
      expect(jump, name).toBeLessThanOrEqual(0.05);
    }
  });
});
