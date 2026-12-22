import { describe, expect, it } from "vitest";
import { type PoliceSnapshot, SAVE_SCHEMA_VERSION } from "@seki/core";
import { MIGRATIONS, checksum, decodeSave, encodeSave, findSchemaError } from "../src";
import { snapshot } from "./fixtures";

/** Who sits in Tessen's cars on calls in the save (G-1391): schema v70 and the v69 -> v70 migration. */

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};
const [DRIVER, OTHER] = ["security:3@51210", "security:4@51210"];
const police = (over: object): PoliceSnapshot =>
  ({
    calls: [],
    units: [
      {
        unit: 5,
        call: { at: { x: 2590.5, y: -24.1, z: 301.25 }, kind: "secure", seconds: 60 },
        stage: "remount",
        path: { points: [[2510.1, 280.3], [2588.2, 300.9]], speeds: [12.98, 4], cost: 7.35 },
        ...{ along: 76.2, left: 0, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0 },
        input: { throttle: 0, brake: 1, steer: 0, handbrake: true },
        ...over,
      },
    ],
  }) as PoliceSnapshot;
const errorOf = (over: object): string | null => findSchemaError(snapshot({ police: police(over) } as never) as unknown as Record<string, unknown>);

describe("the seats of Tessen's cars on calls in the save (v69 to v70, G-1391)", () => {
  it("is schema v70 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(70);
  });

  it("a v69 save changes only the version: its units load with no seats, told by who of the crew is out", () => {
    const old = { version: 69, tick: 5, entities: [], police: police({ crew: [DRIVER, OTHER] }) };
    expect(MIGRATIONS[69]!(old)).toEqual({ ...old, version: 70 });
    for (const crew of [undefined, [DRIVER], [DRIVER, OTHER]]) {
      const loaded = decodeSave("v69", wrap({ ...snapshot({ police: police({ crew }) }), version: 69 }));
      expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
      expect(loaded.police?.units[0]?.crew).toEqual(crew);
      expect(loaded.police?.units[0]?.seats).toBeUndefined();
    }
  });

  it("keeps them through the codec: one in and one out, one of them gone, nobody left", () => {
    for (const over of [{ seats: ["in", "out"], crew: [OTHER] }, { seats: ["gone", "in"] }, { seats: ["gone", "gone"] }]) {
      const saved = police(over);
      expect(decodeSave("slot", encodeSave(snapshot({ police: saved }))).police).toEqual(saved);
    }
  });

  it("refuses what cannot be: not two seats, a seat unknown, more or fewer out than the crew's keys", () => {
    expect(errorOf({ seats: ["in", "in"] })).toBeNull();
    for (const over of [{ seats: "in" }, { seats: ["in"] }, { seats: ["in", "in", "in"] }, { seats: ["in", "asleep"] }, { seats: ["in", "out"] }, { seats: ["in", "gone"], crew: [DRIVER] }, { seats: ["out", "out"], crew: [DRIVER] }])
      expect(errorOf(over), JSON.stringify(over)).toBe("police unit seats");
  });

  it("keeps how far up the car's doors are (G-1295), and refuses two that cannot be", () => {
    for (const doors of [[0, 1], [0.25, 0]]) {
      const saved = police({ doors });
      expect(decodeSave("slot", encodeSave(snapshot({ police: saved }))).police).toEqual(saved);
    }
    for (const doors of [0.5, [0.5], [0, 0, 0], [0, 1.01], [-0.01, 0], [0, null], [Number.NaN, 0]]) expect(errorOf({ doors }), JSON.stringify(doors)).toBe("police unit doors");
  });
});
