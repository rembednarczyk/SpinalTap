// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { VEHICLE_SIZE, type VehicleModel } from "@seki/core";
import { describe, expect, it } from "vitest";
import { parseCityProps } from "../src/renderer/city-props";
import { defaultHeadlamps, headlampsOf } from "../src/renderer/vehicle-lamps";
import { VEHICLE_VARIANTS } from "../src/renderer/vehicle-variants";

/**
 * Where the street's vehicles' headlights are (ADR-0134 stage 1): read off the `headlight` triangles of each look's near
 * model in `vehicle-props.glb`, fitted to its body, so the beams start at the lamps the player sees glow.
 */

/** The props file and the looks' own files (`city/vehicles/<key>.glb`, 4.12), as the game loads them. */
const files = ["vehicle-props", "vehicles/veh-porsche", "vehicles/veh-datsun", "vehicles/veh-tessen", "vehicles/veh-cyber"].map((name) => {
  const bytes = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}.glb`, import.meta.url));
  return parseCityProps(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
});

/** The lamps of a look on a body, fitted as `propsVehicle` fits it. */
const lampsOn = (key: string, model: VehicleModel) => {
  const props = files.find((f) => f.models.has(key));
  const m = props?.models.get(key);
  if (!props || !m) return undefined;
  const size = VEHICLE_SIZE[model];
  const sy = Math.min(Math.max(1, size.length / m.size.z), size.height / m.size.y);
  return headlampsOf(props, m, size.width / m.size.x, sy, size.length / m.size.z);
};

const looks = Object.entries(VEHICLE_VARIANTS).flatMap(([model, vs]) => vs.map((v) => [model as VehicleModel, v.key] as const));

describe("vehicle headlamps", () => {
  it("finds two lamps at the front of every look that has the role, one each side", () => {
    const found: string[] = [];
    for (const [model, key] of looks) {
      const lamps = lampsOn(key, model);
      if (!lamps) continue;
      found.push(`${model}:${key}`);
      const s = VEHICLE_SIZE[model];
      expect(lamps).toHaveLength(2);
      const [l, r] = lamps;
      expect(l!.x).toBeLessThan(0);
      expect(r!.x).toBeGreaterThan(0);
      for (const p of lamps) {
        expect(Math.abs(p.x)).toBeLessThan(s.width / 2 + 0.05);
        expect(p.y).toBeGreaterThan(0.2);
        expect(p.y).toBeLessThan(s.height);
        // On the front: past 0.4 of the half-length, no farther than the bumper.
        expect(p.z).toBeGreaterThan(0.4 * (s.length / 2));
        expect(p.z).toBeLessThan(s.length / 2 + 0.1);
      }
    }
    // The cars of the street and the trolleybus have the role (`veh-porsche`, `veh-datsun`, `veh-trolleybus`, ...).
    expect(found.length).toBeGreaterThanOrEqual(4);
  });

  it("puts default lamps at the front corners of a body without the role", () => {
    for (const model of Object.keys(VEHICLE_SIZE) as VehicleModel[]) {
      const s = VEHICLE_SIZE[model];
      const [l, r] = defaultHeadlamps(model);
      expect(l!.x).toBeCloseTo(-r!.x);
      expect(r!.z).toBeCloseTo(s.length / 2 - 0.05);
    }
  });
});
