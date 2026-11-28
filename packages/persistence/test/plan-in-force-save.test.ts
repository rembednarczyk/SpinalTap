import { describe, expect, it } from "vitest";
import { type EntitySnapshot, SAVE_SCHEMA_VERSION } from "@seki/core";
import { MIGRATIONS, checksum, decodeSave, encodeSave, findSchemaError } from "../src";
import { snapshot } from "./fixtures";

/** The daily plan in force in the save (ADR-0108 stage 1): schema v54 and the v53 -> v54 migration. */

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};

const KEEPER: EntitySnapshot = { key: "oyaji", position: { x: 429.8, y: 6.5, z: 35.7 }, yaw: 0, pitch: 0, hp: 60, cooldown: 0, alerted: false };
const errorOf = (plan: unknown): string | null => findSchemaError(snapshot({ entities: [{ ...KEEPER, plan } as never] }) as unknown as Record<string, unknown>);

describe("the daily plan in force in the save (v53 to v54, ADR-0108 stage 1)", () => {
  it("is schema v54 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(54);
  });

  it("a v53 save changes only the version: its characters have no plan saved and take the flags' one", () => {
    const old = { version: 53, tick: 5, entities: [KEEPER] };
    expect(MIGRATIONS[53]!(old)).toEqual({ ...old, version: 54 });
    const loaded = decodeSave("v53", wrap({ ...snapshot({ entities: [KEEPER] }), version: 53 }));
    expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
    expect(loaded.entities[0]?.plan).toBeUndefined();
  });

  it("keeps it through the codec: its own plan (-1) and a variant's index", () => {
    for (const plan of [-1, 0, 2]) expect(decodeSave("slot", encodeSave(snapshot({ entities: [{ ...KEEPER, plan }] }))).entities[0]?.plan).toBe(plan);
  });

  it("refuses a plan that cannot be: below -1, not whole, not a number", () => {
    expect(errorOf(-1)).toBeNull();
    expect(errorOf(3)).toBeNull();
    expect(errorOf(-2)).toBe("entity oyaji plan");
    expect(errorOf(0.5)).toBe("entity oyaji plan");
    expect(errorOf("base")).toBe("entity oyaji plan");
  });
});
