import { describe, expect, it } from "vitest";
import { EMPTY_LOOT, type LootContainer, SAVE_SCHEMA_VERSION } from "@seki/core";
import { MIGRATIONS, checksum, decodeSave, encodeSave, findSchemaError } from "../src";
import { snapshot } from "./fixtures";

/** The takeaway bag of a body cleared away (ADR-0119 E3, part 4): schema v65 and the v64 -> v65 migration. */

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};

const TAKEAWAY: LootContainer = {
  key: "loot:guard",
  position: { x: 391.9, y: -0.2, z: -30.6 },
  chunk: "krakowskie-2-0",
  expiresAtTick: 18068,
  lines: [{ kind: "eddies", qty: 40 }],
  style: "takeaway",
};

const withLoot = (containers: readonly unknown[]) => {
  const s = snapshot();
  return { ...s, domain: { ...s.domain, loot: { ...EMPTY_LOOT, containers } } } as typeof s;
};

describe("a takeaway bag in the save (v64 to v65, ADR-0119 E3 part 4)", () => {
  it("is schema v65 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(65);
  });

  it("a v64 save changes only the version: its bags stay ordinary ones", () => {
    const old = { version: 64, tick: 5, entities: [] };
    expect(MIGRATIONS[64]!(old)).toEqual({ ...old, version: 65 });
    const loaded = decodeSave("v64", wrap({ ...snapshot(), version: 64 }));
    expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
  });

  it("keeps it through the codec, a takeaway bag still", () => {
    expect(decodeSave("slot", encodeSave(withLoot([TAKEAWAY]))).domain.loot.containers).toEqual([TAKEAWAY]);
  });

  it("refuses a style it does not know", () => {
    const errorOf = (containers: readonly unknown[]): string | null => findSchemaError(withLoot(containers) as unknown as Record<string, unknown>);
    expect(errorOf([{ ...TAKEAWAY, style: "box" }])).toBe("loot container");
    expect(errorOf([TAKEAWAY])).toBeNull();
  });
});
