// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import type { PointLightDef } from "../src/npr/lighting";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { Decks, roadHeight } from "../src/renderer/mapcity/deck-plan";
import { BEAM_LENGTH, BEAM_PITCH, BEAM_RADIUS, type GroundAt, HEADLIGHT_CARS, POOL_AHEAD, POOL_LENGTH, VERTS_PER_CAR, gradeOf, headlightBuffers, writeHeadlights } from "../src/renderer/vehicle-headlight-plan";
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

  it("puts a beam at each lamp along the car's axis, a little down, and the pool ahead; a car gone folds", () => {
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
    // Its top line runs down by the pitch; its underside lies on the road, never under it (G-1683).
    const top = (ring: number) => p(ring * 12 + 3)[1]!;
    expect(top(5) - top(0)).toBeCloseTo(-BEAM_LENGTH * Math.sin(BEAM_PITCH) + BEAM_RADIUS * (1 - 0.08) * Math.cos(BEAM_PITCH));
    for (let v = 0; v < 2 * 72; v++) {
      expect(p(v)[1]).toBeGreaterThanOrEqual(0.02 - 1e-6);
      expect(out.uvs2[v * 2 + 1]).toBeGreaterThanOrEqual(0.02 - 1e-6);
    }
    // The pool's middle ahead of the lamps, on the road.
    const [px, py] = mean(2 * 72, 4);
    expect(px).toBeCloseTo(12 + POOL_AHEAD);
    expect(py).toBeLessThan(0.1);
    // Up a 10% grade read off the ground: the pool's far edge 1.2 m over its near one, the beam aimed up it, still over it.
    writeHeadlights([{ ...car, grade: gradeOf(car.transform, (x) => (x - 10) * 0.1) }], { x: 0, y: 2, z: 0 }, out, 2);
    const corner = (i: number) => p(2 * 72 + i);
    expect(corner(2)[1]! - corner(1)[1]!).toBeCloseTo(POOL_LENGTH * 0.1);
    expect(corner(1)[1]).toBeCloseTo((corner(1)[0]! - 10) * 0.1 + 0.04);
    for (let v = 0; v < 72; v++) expect(p(v)[1]! - (p(v)[0]! - 10) * 0.1).toBeGreaterThanOrEqual(0.02 - 1e-6);
    // On a bridge (the terrain far below): level.
    expect(gradeOf(car.transform, () => -20)).toBe(0);
    // One car the next frame: the second folds to a point.
    expect(writeHeadlights([car], { x: 0, y: 2, z: 0 }, out, 2)).toBe(1);
    expect(out.positions.subarray(VERTS_PER_CAR * 3).every((v) => v === 0)).toBe(true);
  });
});

/**
 * A car driving north (+z) on its lane at `x0` at 14 m/s in steps of 0.25 m, by night, past `road` (its height under the
 * car, `surface` where its lights must stay over it): its pool's corners and beams each step, the pool's rise along it
 * (its grade) and its corners' heights over the car from one step to the next.
 */
const drive = (road: (z: number) => number, groundAt: GroundAt, surface: (x: number, z: number) => number | null, from: number, to: number, slack = -0.02, x0 = 0) => {
  const lights = new VehicleHeadlights(new Scene(new NullEngine()), 1, null, null);
  lights.setDaylight(0);
  const out = lights.vertices;
  const p = (v: number) => [out.positions[v * 3]!, out.positions[v * 3 + 1]!, out.positions[v * 3 + 2]!] as const;
  const grades: number[] = [];
  let under = 0;
  let corners: number[] = [];
  let cornerJump = 0;
  for (let z = from; z <= to; z += 0.25) {
    const transform = { position: { x: x0, y: road(z), z }, yaw: 0, pitch: 0, speed: 14 };
    lights.update([{ id: 7, transform, lamps: [{ x: -0.6, y: 0.65, z: 2 }, { x: 0.6, y: 0.65, z: 2 }], width: 1.82 }], {
      eye: { x: 0, y: 3, z: z - 6 }, dt: z === from ? null : 0.25 / 14, max: 1, reach: 90, fog: 0, groundAt, chased: null, indoors: false,
    });
    // The pool's corners (2 × 72 on) and every vertex of both beams over the surface where it is known.
    for (let v = 0; v < 2 * 72 + 4; v++) {
      const [vx, y, vz] = p(v);
      const h = surface(vx, vz);
      if (h !== null && y < h - slack - 1e-6) under++;
    }
    grades.push((p(2 * 72 + 2)[1] - p(2 * 72 + 1)[1]) / POOL_LENGTH);
    const now = [0, 1, 2, 3].map((i) => p(2 * 72 + i)[1] - transform.position.y);
    if (z > from) cornerJump = Math.max(cornerJump, ...now.map((y, i) => Math.abs(y - corners[i]!)));
    corners = now;
  }
  const steps = grades.slice(1).map((g, i) => Math.abs(g - grades[i]!));
  return { under, jump: Math.max(...steps), cornerJump };
};

describe("the cars' headlights on a bridge's approach and at the map's edge (G-1684)", () => {
  it("keeps the pool and the beams over a level deck whose terrain falls away under it, without a jump", () => {
    // A level deck from its abutment at z 2 on; the valley under it falls 6 m over z 2..10.
    const decks = new Decks();
    decks.add(1, [{ x: -6, z: 2 }, { x: 6, z: 2 }, { x: 6, z: 60 }, { x: -6, z: 60 }], { a: { x: 0, y: 0, z: 2 }, b: { x: 0, y: 0, z: 60 } });
    const terrain = (_x: number, z: number) => (z < 2 ? 0 : -6 * Math.min(1, (z - 2) / 8));
    // The road the car drives (the simulation's: the deck where there is one) is level at 0 all the way.
    const { under, jump } = drive(() => 0, roadHeight(decks, terrain), () => 0, -10, 8);
    expect(under, "vertices under the deck").toBe(0);
    expect(jump).toBeLessThan(0.01);
  });

  it("follows the drawn ground's bumps under the beams, not the grade's plane alone (G-1683)", () => {
    // Waves of 0.3 m every 25 m along the road: off the 12 m grade's plane by up to some 0.4 m.
    const ground = (z: number) => 0.3 * Math.sin(0.25 * z);
    const { under } = drive(ground, (_x, z) => ground(z), (_x, z) => ground(z), -20, 20, 0.1);
    expect(under, "vertices more than 0.1 m under the ground").toBe(0);
  });

  it("eases the grade where the map's terrain ends (null) instead of jumping to level", () => {
    // Up a 10% grade; past z 5 the map knows no ground.
    const slope = (z: number) => 0.1 * z;
    const { jump } = drive(slope, (_x, z) => (z > 5 ? null : slope(z)), (_x, z) => (z > 5 ? null : slope(z)), -20, 10);
    expect(jump).toBeLessThan(0.01);
  });

  it("keeps a car's lights on a lane of a narrow bridge over the deck, its valley beside it too, without a jump", () => {
    // Road bridges in the data are 8.4-13.1 m wide: a car on a lane (x0 ±1.75) lights past the deck's edge, where the
    // valley under and beside it falls by 10-50% from the abutment at z 2 (the verifier's probe, round 3 of #1894).
    const worst = { under: 0, cornerJump: 0, at: "" };
    for (const half of [3.5, 4, 5, 6])
      for (const slope of [0.1, 0.2, 0.3, 0.5])
        for (const x0 of [-1.75, 0, 1.75]) {
          const decks = new Decks();
          decks.add(1, [{ x: -half, z: 2 }, { x: half, z: 2 }, { x: half, z: 80 }, { x: -half, z: 80 }], { a: { x: 0, y: 0, z: 2 }, b: { x: 0, y: 0, z: 80 } });
          const terrain = (_x: number, z: number) => (z < 2 ? 0 : -Math.min(8, slope * (z - 2)));
          const deck = (x: number, z: number) => (z >= 2 && Math.abs(x) <= half ? 0 : null);
          const r = drive(() => 0, roadHeight(decks, terrain), deck, -10, 30, -0.02, x0);
          if (r.under > worst.under || r.cornerJump > worst.cornerJump) Object.assign(worst, { under: Math.max(worst.under, r.under), cornerJump: Math.max(worst.cornerJump, r.cornerJump), at: `half ${half}, slope ${slope}, x0 ${x0}` });
        }
    expect(worst.under, `vertices under the deck (${worst.at})`).toBe(0);
    expect(worst.cornerJump, `the pool's corner from step to step (${worst.at})`).toBeLessThan(0.3);
  });
});
