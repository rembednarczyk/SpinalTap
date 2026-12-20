// @ts-expect-error The engine is typed for the browser; the test reads the kit off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { smokeOf } from "../src/renderer/car-smoke";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { VEHICLE_LOD, VehicleViews } from "../src/renderer/vehicle-views";

/*
 * The smoke of a damaged parked car (ADR-0130 stage 7): a crash into a parked car sends its damage in its transform
 * again, and it smokes as a driving car of the same damage does (the same `smokeOf`, from half its damage, thickest
 * at a wreck), within the near models' reach; a whole one or one past the reach does not. The driving and the parked
 * share the `MAX_CARS` places, the nearest first.
 */

const file = (readFileSync as (url: URL) => Uint8Array)(new URL("../../app/public/city/city-kit.glb", import.meta.url));
const data = parseCityKit(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);

const setup = (quality: "high" | "low" = "high") => {
  const scene = new Scene(new NullEngine());
  const kit = new CityKit(scene, new ToonMaterials(scene), null, data, { labels: false });
  return new VehicleViews({ scene, kit: () => kit, glow: null, eye: () => ({ x: 0, z: 0 }), quality });
};
/** As the driving cars (ADR-0097 §5): smoke from half the damage, four cars smoking at once. */
const SMOKE_FROM = 0.5;
const MAX_CARS = 4;
const PARKED = { kind: "vehicle", model: "sedan", tint: 3, parked: true } as const;
const DRIVING = { kind: "vehicle", model: "sedan", tint: 5 } as const;
const at = (x: number, damage?: number): Transform => ({ position: { x, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0, ...(damage !== undefined ? { damage } : {}) });
/** The damage of the cars smoking after a frame, nearest first, with their smoke's thickness. */
const smoke = (views: VehicleViews) => {
  views.update(1 / 60);
  return views.smokingCars.map((t) => ({ x: t.position.x, k: smokeOf(t.damage ?? 0) }));
};

describe("a damaged parked car's smoke (ADR-0130 stage 7)", () => {
  it("smokes once its damage comes, as a driving car of the same damage: a wreck's thickest", () => {
    const views = setup();
    views.spawn(1, PARKED, at(8));
    views.spawn(2, DRIVING, at(-10, 1));
    expect(smoke(views)).toEqual([{ x: -10, k: 1 }]);
    // The crash: its transform again, where it stands, with its damage.
    expect(views.move(1, at(8, 1))).toBe(true);
    expect(smoke(views)).toEqual([
      { x: 8, k: 1 },
      { x: -10, k: 1 },
    ]);
    expect(views.smoking).toBe(true);
    // Back in after its chunk went out: spawned with its damage.
    views.despawn(1);
    views.spawn(3, PARKED, at(5, 0.75));
    expect(smoke(views)).toEqual([
      { x: 5, k: 0.5 },
      { x: -10, k: 1 },
    ]);
  });

  it("smokes from half its damage, as a driving car: just under half none, just past it a little", () => {
    const views = setup();
    views.spawn(1, PARKED, at(10, SMOKE_FROM - 0.01));
    expect(smoke(views)).toEqual([]);
    expect(views.smoking).toBe(false);
    views.move(1, at(10, SMOKE_FROM + 0.01));
    const [k] = smoke(views).map((s) => s.k);
    expect(k).toBeCloseTo(0.02, 9);
  });

  it("smokes within the near models' reach only: a metre in it does, a metre past it does not", () => {
    for (const quality of ["high", "low"] as const) {
      const views = setup(quality);
      // As far as a car of the street is drawn whole: 90 m at the high quality, 45 m at the low.
      const reach = VEHICLE_LOD[quality].near;
      views.spawn(1, PARKED, at(reach - 1, 1));
      views.spawn(2, PARKED, at(-(reach + 1), 1));
      expect(smoke(views).map((s) => s.x)).toEqual([reach - 1]);
      // A driving car smokes past it, as it always did.
      views.spawn(3, DRIVING, at(reach + 1, 1));
      expect(smoke(views).map((s) => s.x)).toEqual([reach - 1, reach + 1]);
    }
  });

  it("leaves a whole parked car among the damaged ones, and a taken one goes", () => {
    const views = setup();
    views.spawn(1, PARKED, at(4));
    views.spawn(2, PARKED, at(8, 0.9));
    views.spawn(3, PARKED, at(12, 0));
    expect(smoke(views).map((s) => s.x)).toEqual([8]);
    views.despawn(2);
    expect(smoke(views)).toEqual([]);
  });

  it("offers the smoke's picking the damaged cars only, each frame without looking at the whole ones", () => {
    const views = setup();
    views.spawn(1, PARKED, at(4));
    views.spawn(2, PARKED, at(6, 0));
    views.spawn(3, PARKED, at(8, 0.3));
    views.spawn(4, PARKED, at(10, 0.2));
    // A whole one again, as a car taken and given back would be.
    views.move(4, at(10, 0));
    const parked = (views as unknown as { parked: { offerDamaged(offer: (t: Transform) => void): void } }).parked;
    const offered: number[] = [];
    parked.offerDamaged((t) => offered.push(t.position.x));
    expect(offered).toEqual([8]);
  });

  it("shares the smoking places with the driving cars, the nearest first: one more than they hold stays clear", () => {
    const views = setup();
    for (let i = 0; i < MAX_CARS; i++) views.spawn(10 + i, PARKED, at(5 + 10 * i, 1));
    views.spawn(1, DRIVING, at(5 + 10 * MAX_CARS, 1));
    const near = Array.from({ length: MAX_CARS }, (_, i) => 5 + 10 * i);
    expect(smoke(views).map((s) => s.x)).toEqual(near);
    // A driving one nearer takes the farthest parked one's place.
    views.move(1, at(1, 1));
    expect(smoke(views).map((s) => s.x)).toEqual([1, ...near.slice(0, MAX_CARS - 1)]);
  });
});
