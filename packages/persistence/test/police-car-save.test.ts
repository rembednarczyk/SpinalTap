import { describe, expect, it } from "vitest";
import { type CarSnapshot, SAVE_SCHEMA_VERSION } from "@seki/core";
import { MIGRATIONS, checksum, decodeSave, encodeSave, findSchemaError } from "../src";
import { snapshot } from "./fixtures";

/** Tessen's patrol car among her cars (ADR-0116 stage 3): schema v55 and the v54 -> v55 migration. */

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};

const POLICE: CarSnapshot = {
  model: "tessen-hover",
  tint: 0,
  pos: { x: 2600.2, y: -24.5, z: 309.9 },
  q: { w: 0.74, x: 0, y: 0.6726, z: 0 },
  vel: { x: 14.1, y: 0.1, z: 1.4 },
  ang: { x: 0, y: 0.02, z: 0 },
  wheels: [],
  rpm: 0,
  gear: 0,
  shift: 0,
  controls: { throttle: 1, brake: 0, steer: 0.1, handbrake: false },
  asleep: false,
  still: 0,
  driving: true,
  repulsors: [0.011, 0.002, null, -0.012],
  airBrake: 0.25,
  locator: 12.5,
};
const errorOf = (cars: unknown): string | null => findSchemaError(snapshot({ cars } as never) as unknown as Record<string, unknown>);

describe("Tessen's patrol car in the save (v54 to v55, ADR-0116 stage 3)", () => {
  it("is schema v55 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(55);
  });

  it("a v54 save changes only the version: it has no patrol car, her cars load as they were", () => {
    const old = { version: 54, tick: 5, entities: [], cars: [{ model: "sedan" }] };
    expect(MIGRATIONS[54]!(old)).toEqual({ ...old, version: 55 });
    const loaded = decodeSave("v54", wrap({ ...snapshot({}), version: 54 }));
    expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
    expect(loaded.cars).toBeUndefined();
  });

  it("keeps it through the codec: its repulsors (one out of reach), its air brake and its locator", () => {
    const cars = [JSON.parse(JSON.stringify(POLICE)) as CarSnapshot];
    expect(decodeSave("slot", encodeSave(snapshot({ cars }))).cars).toEqual(cars);
    // Without the optional parts too: a car on repulsors loaded without them hovers from its first step.
    const bare = { ...POLICE, repulsors: undefined, airBrake: undefined, locator: undefined };
    expect(errorOf([bare])).toBeNull();
  });

  it("refuses a patrol car that cannot be: wheels, a pod too many, an air brake past its travel, a locator below 0; repulsors on wheels", () => {
    expect(errorOf([POLICE])).toBeNull();
    const wheel = { omega: 0, compression: 0, alpha: 0 };
    expect(errorOf([{ ...POLICE, wheels: [wheel, wheel, wheel, wheel] }])).toBe("car wheels");
    expect(errorOf([{ ...POLICE, repulsors: [0, 0, 0, 0, 0] }])).toBe("car repulsors");
    expect(errorOf([{ ...POLICE, repulsors: [0, "x", 0, 0] }])).toBe("car repulsors");
    expect(errorOf([{ ...POLICE, airBrake: 2 }])).toBe("car repulsors");
    expect(errorOf([{ ...POLICE, locator: -1 }])).toBe("car locator");
    const sedan = { ...POLICE, model: "sedan", wheels: [wheel, wheel, wheel, wheel], repulsors: undefined, airBrake: undefined };
    expect(errorOf([sedan])).toBeNull();
    expect(errorOf([{ ...sedan, repulsors: [0, 0, 0, 0] }])).toBe("car repulsors");
    expect(errorOf([{ ...sedan, model: "trolleybus" }])).toBe("car model");
  });
});
