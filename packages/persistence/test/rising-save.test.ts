import { describe, expect, it } from "vitest";
import { SAVE_SCHEMA_VERSION, type EntitySnapshot, type SaveSnapshot } from "@seki/core";
import { MIGRATIONS, checksum, decodeSave, encodeSave, findSchemaError } from "../src";
import { snapshot } from "./fixtures";

/** A woken body getting up off its chest (ADR-0125 etap 3c): schema v67 and the v66 -> v67 migration. */

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};

const GUARD: EntitySnapshot = {
  key: "c3-g1",
  position: { x: 484, y: -28.6, z: -18 },
  yaw: 1.57,
  pitch: 0,
  hp: 120,
  cooldown: 0,
  alerted: true,
  lastKnown: { x: 60, y: 0, z: 40 },
  search: 0,
  lost: 12.5,
};

describe("a woken body's getting up in the save (v66 to v67, ADR-0125 etap 3c)", () => {
  it("is schema v67 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(67);
  });

  it("a v65 or v66 save loads as it was: its woken are on their feet", () => {
    expect(MIGRATIONS[66]!({ version: 66, entities: [GUARD] })).toEqual({ version: 67, entities: [GUARD] });
    for (const version of [65, 66]) {
      const loaded = decodeSave(`v${version}`, wrap({ ...snapshot({ entities: [GUARD] }), version }));
      expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
      expect(loaded.entities[0]).toEqual(GUARD);
      expect(findSchemaError(loaded as unknown as Record<string, unknown>)).toBeNull();
    }
  });

  it("keeps the seconds left through the codec", () => {
    const s: SaveSnapshot = snapshot({ entities: [{ ...GUARD, rising: 1.25 }] });
    expect(decodeSave("slot", encodeSave(s)).entities[0]?.rising).toBe(1.25);
  });

  it("refuses seconds left that are not a positive number", () => {
    const bad = (rising: unknown) => findSchemaError({ ...snapshot({ entities: [{ ...GUARD, rising } as EntitySnapshot] }) } as unknown as Record<string, unknown>);
    expect(bad(undefined)).toBeNull();
    expect(bad(2.5)).toBeNull();
    for (const v of [0, -0.5, Number.NaN, null, "3"]) expect(bad(v)).toBe("entity c3-g1 rising");
  });
});
