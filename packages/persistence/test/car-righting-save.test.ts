import { describe, expect, it } from "vitest";
import { type CarSnapshot, SAVE_SCHEMA_VERSION } from "@seki/core";
import { MIGRATIONS, checksum, decodeSave, encodeSave, findSchemaError } from "../src";
import { snapshot } from "./fixtures";

/** An overturned car in the save (G-1158): schema v57 and the v56 -> v57 migration. */

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};

const wheel = { omega: 0, compression: 0, alpha: 0 };
const TURNING: CarSnapshot = {
  model: "sedan",
  tint: 2,
  pos: { x: 120.5, y: 1.4, z: -33.2 },
  q: { w: 0.5, x: 0.5, y: 0.5, z: 0.5 },
  vel: { x: 0, y: 0, z: 0 },
  ang: { x: 0, y: 0, z: 0 },
  wheels: [wheel, wheel, wheel, wheel],
  rpm: 900,
  gear: 1,
  shift: 0,
  controls: { throttle: 0, brake: 0, steer: 0, handbrake: false },
  asleep: false,
  still: 0,
  driving: true,
  righting: { from: { w: 0, x: 0, y: 0, z: 1 }, to: { w: 1, x: 0, y: 0, z: 0 }, y0: 0.9, sunk: 0.02, ground: 0.2, n: { x: 0, y: 1, z: 0 }, shift: { x: 1.5, y: 0, z: -0.5 }, t: 0.42 },
  rightings: { n: 1, stood: 0 },
};
const LYING: CarSnapshot = { ...TURNING, righting: undefined, rightings: { n: 2, stood: 0.5 }, overturned: 1.45 };
const errorOf = (cars: unknown): string | null => findSchemaError(snapshot({ cars } as never) as unknown as Record<string, unknown>);

describe("an overturned car in the save (v56 to v57, G-1158)", () => {
  it("is schema v57 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(57);
  });

  it("a v56 save changes only the version: its cars have neither field, none lying, none turning", () => {
    const old = { version: 56, tick: 5, entities: [], cars: [{ model: "sedan" }] };
    expect(MIGRATIONS[56]!(old)).toEqual({ ...old, version: 57 });
    const loaded = decodeSave("v56", wrap({ ...snapshot({ cars: [{ ...TURNING, righting: undefined, rightings: undefined }] }), version: 56 }));
    expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
    expect(loaded.cars![0]!.overturned).toBeUndefined();
    expect(loaded.cars![0]!.righting).toBeUndefined();
    expect(loaded.cars![0]!.rightings).toBeUndefined();
  });

  it("keeps them through the codec: the seconds lying, the turns since it stood, and the turn under way", () => {
    for (const car of [LYING, TURNING]) {
      const cars = [JSON.parse(JSON.stringify(car)) as CarSnapshot];
      expect(decodeSave("slot", encodeSave(snapshot({ cars }))).cars).toEqual(cars);
    }
  });

  it("refuses what cannot be: seconds below 0, a part of a turn counted, a turn from no attitude, onto ground facing down, shifted up or before its start", () => {
    expect(errorOf([LYING])).toBeNull();
    expect(errorOf([TURNING])).toBeNull();
    expect(errorOf([{ ...LYING, overturned: -1 }])).toBe("car overturned");
    expect(errorOf([{ ...LYING, rightings: { n: 1.5, stood: 0 } }])).toBe("car rightings");
    expect(errorOf([{ ...LYING, rightings: { n: 1, stood: -1 } }])).toBe("car rightings");
    expect(errorOf([{ ...TURNING, righting: { ...TURNING.righting!, shift: { x: 0, y: 1, z: 0 } } }])).toBe("car righting");
    const turn = TURNING.righting!;
    expect(errorOf([{ ...TURNING, righting: { ...turn, from: { w: 2, x: 0, y: 0, z: 0 } } }])).toBe("car righting");
    expect(errorOf([{ ...TURNING, righting: { ...turn, n: { x: 0, y: -1, z: 0 } } }])).toBe("car righting");
    expect(errorOf([{ ...TURNING, righting: { ...turn, t: -0.1 } }])).toBe("car righting");
    expect(errorOf([{ ...TURNING, righting: { ...turn, sunk: "x" } }])).toBe("car righting");
    expect(errorOf([{ ...TURNING, righting: 3 }])).toBe("car righting");
  });
});
